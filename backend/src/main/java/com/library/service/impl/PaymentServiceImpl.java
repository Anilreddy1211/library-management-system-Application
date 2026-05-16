package com.library.service.impl;

import com.library.dto.request.CreatePaymentOrderRequest;
import com.library.dto.request.RecordCashPaymentRequest;
import com.library.dto.request.VerifyPaymentRequest;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.PaymentResponse;
import com.library.dto.response.PaymentStatsResponse;
import com.library.dto.response.RazorpayOrderResponse;
import com.library.entity.IssuedBook;
import com.library.entity.Payment;
import com.library.entity.User;
import com.library.entity.enums.PaymentMethod;
import com.library.entity.enums.PaymentStatus;
import com.library.exception.BadRequestException;
import com.library.service.impl.EmailNotificationService;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.IssuedBookRepository;
import com.library.repository.PaymentRepository;
import com.library.service.PaymentService;
import com.library.service.UserService;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.stream.Collectors;

/**
 * PaymentServiceImpl — orchestrates the complete Razorpay payment lifecycle.
 *
 * Flow:
 *  createOrder()       → calls Razorpay API, saves PENDING Payment
 *  verifyAndCapture()  → validates HMAC signature, marks SUCCESS, marks fine paid
 *  recordCashPayment() → admin records offline cash — no Razorpay call
 *  waiveFine()         → admin forgives — zero amount, status = SUCCESS/WAIVED
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository     paymentRepository;
    private final IssuedBookRepository  issuedBookRepository;
    private final UserService           userService;
    private final EmailNotificationService emailService;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret}")
    private String razorpayKeySecret;

    @Value("${razorpay.currency:INR}")
    private String currency;

    // ── CREATE ORDER ──────────────────────────────────────────

    @Override
    public RazorpayOrderResponse createOrder(Long userId, CreatePaymentOrderRequest request) {
        log.info("Creating payment order for user {} on issue {}", userId, request.getIssuedBookId());

        IssuedBook issuedBook = getIssuedBookOrThrow(request.getIssuedBookId());
        User user = userService.getUserEntityById(userId);

        // Validate fine exists and is unpaid
        if (issuedBook.getTotalFine() == null || issuedBook.getTotalFine() <= 0) {
            throw new BadRequestException(
                "No outstanding fine for this book. Fine is ₹" +
                (issuedBook.getTotalFine() != null ? issuedBook.getTotalFine() : 0));
        }
        if (Boolean.TRUE.equals(issuedBook.getFinePaid())) {
            throw new BadRequestException("Fine for this book has already been paid (cannot pay twice).");
        }
        if (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.ISSUED ||
            issuedBook.getStatus() == com.library.entity.enums.IssueStatus.RETURNED &&
            (issuedBook.getTotalFine() == null || issuedBook.getTotalFine() == 0)) {
            throw new BadRequestException(
                "This book has no fine to pay. Return it first or it must be overdue/lost.");
        }
        // Block duplicate pending orders
        if (paymentRepository.existsByIssuedBookIdAndStatus(
                request.getIssuedBookId(), PaymentStatus.PENDING)) {
            throw new BadRequestException(
                "A pending payment order already exists. Please complete or cancel it first.");
        }

        double fineAmount = issuedBook.getTotalFine();

        // Call Razorpay API
        String razorpayOrderId;
        try {
            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", (long) (fineAmount * 100)); // paise
            orderRequest.put("currency", currency);
            orderRequest.put("receipt", "fine_" + issuedBook.getId());
            orderRequest.put("payment_capture", 1);

            JSONObject notes = new JSONObject();
            notes.put("book_title", issuedBook.getBook().getTitle());
            notes.put("user_email", user.getEmail());
            orderRequest.put("notes", notes);

            Order order = client.orders.create(orderRequest);
            razorpayOrderId = order.get("id");
            log.info("Razorpay order created: {}", razorpayOrderId);

        } catch (RazorpayException e) {
            log.error("Razorpay order creation failed: {}", e.getMessage());
            throw new BadRequestException("Payment gateway error: " + e.getMessage());
        }

        // Save PENDING payment record
        Payment payment = Payment.builder()
            .user(user)
            .issuedBook(issuedBook)
            .amount(fineAmount)
            .status(PaymentStatus.PENDING)
            .method(PaymentMethod.RAZORPAY)
            .razorpayOrderId(razorpayOrderId)
            .build();
        paymentRepository.save(payment);

        return RazorpayOrderResponse.builder()
            .razorpayOrderId(razorpayOrderId)
            .amount(fineAmount)
            .currency(currency)
            .keyId(razorpayKeyId)
            .bookTitle(issuedBook.getBook().getTitle())
            .userName(user.getName())
            .userEmail(user.getEmail())
            .paymentId(payment.getId())
            .build();
    }

    // ── VERIFY & CAPTURE ──────────────────────────────────────

    @Override
    public PaymentResponse verifyAndCapture(VerifyPaymentRequest request) {
        log.info("Verifying Razorpay payment: orderId={}", request.getRazorpayOrderId());

        // Find our payment record
        Payment payment = paymentRepository
            .findByRazorpayOrderId(request.getRazorpayOrderId())
            .orElseThrow(() -> new ResourceNotFoundException("Payment", "orderId",
                request.getRazorpayOrderId()));

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            throw new BadRequestException("This payment has already been verified.");
        }

        // Verify Razorpay HMAC-SHA256 signature
        boolean valid = verifySignature(
            request.getRazorpayOrderId(),
            request.getRazorpayPaymentId(),
            request.getRazorpaySignature()
        );

        if (!valid) {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
            log.warn("Invalid Razorpay signature for order {}", request.getRazorpayOrderId());
            throw new BadRequestException("Payment verification failed: invalid signature.");
        }

        // Mark payment as successful
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setRazorpayPaymentId(request.getRazorpayPaymentId());
        payment.setRazorpaySignature(request.getRazorpaySignature());
        payment.setPaidAt(LocalDateTime.now());
        paymentRepository.save(payment);

        // Mark fine as paid and update status to PAID
        IssuedBook issuedBook = payment.getIssuedBook();
        issuedBook.setFinePaid(true);
        // Transition LOST/OVERDUE/RETURNED-with-fine → PAID
        if (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.LOST ||
            issuedBook.getStatus() == com.library.entity.enums.IssueStatus.OVERDUE ||
            (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.RETURNED
                && issuedBook.getTotalFine() != null && issuedBook.getTotalFine() > 0)) {
            issuedBook.setStatus(com.library.entity.enums.IssueStatus.PAID);
        }
        issuedBookRepository.save(issuedBook);

        log.info("Payment {} verified and captured for order {}", payment.getId(), request.getRazorpayOrderId());
        emailService.sendPaymentConfirmationEmail(payment);
        return mapToResponse(payment);
    }

    // ── CASH PAYMENT (Admin) ──────────────────────────────────

    @Override
    public PaymentResponse recordCashPayment(RecordCashPaymentRequest request) {
        log.info("Admin recording cash payment for issue {}", request.getIssuedBookId());

        IssuedBook issuedBook = getIssuedBookOrThrow(request.getIssuedBookId());
        if (Boolean.TRUE.equals(issuedBook.getFinePaid())) {
            throw new BadRequestException("Fine has already been paid for this book.");
        }

        double amount = issuedBook.getTotalFine() != null ? issuedBook.getTotalFine() : 0.0;

        Payment payment = Payment.builder()
            .user(issuedBook.getUser())
            .issuedBook(issuedBook)
            .amount(amount)
            .status(PaymentStatus.SUCCESS)
            .method(PaymentMethod.CASH)
            .notes(request.getNotes())
            .paidAt(LocalDateTime.now())
            .build();
        paymentRepository.save(payment);

        issuedBook.setFinePaid(true);
        if (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.LOST ||
            issuedBook.getStatus() == com.library.entity.enums.IssueStatus.OVERDUE ||
            (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.RETURNED
                && issuedBook.getTotalFine() != null && issuedBook.getTotalFine() > 0)) {
            issuedBook.setStatus(com.library.entity.enums.IssueStatus.PAID);
        }
        issuedBookRepository.save(issuedBook);

        return mapToResponse(payment);
    }

    // ── WAIVE FINE (Admin) ────────────────────────────────────

    @Override
    public PaymentResponse waiveFine(Long issuedBookId, String notes) {
        log.info("Admin waiving fine for issue {}", issuedBookId);

        IssuedBook issuedBook = getIssuedBookOrThrow(issuedBookId);
        if (Boolean.TRUE.equals(issuedBook.getFinePaid())) {
            throw new BadRequestException("Fine has already been settled for this book.");
        }

        double amount = issuedBook.getTotalFine() != null ? issuedBook.getTotalFine() : 0.0;

        Payment payment = Payment.builder()
            .user(issuedBook.getUser())
            .issuedBook(issuedBook)
            .amount(amount)
            .status(PaymentStatus.SUCCESS)
            .method(PaymentMethod.WAIVED)
            .notes(StringUtils.hasText(notes) ? notes : "Fine waived by admin")
            .paidAt(LocalDateTime.now())
            .build();
        paymentRepository.save(payment);

        issuedBook.setFinePaid(true);
        issuedBook.setTotalFine(0.0);
        issuedBook.setOverdueFine(0.0);
        issuedBook.setLostFine(0.0);
        if (issuedBook.getStatus() == com.library.entity.enums.IssueStatus.LOST ||
            issuedBook.getStatus() == com.library.entity.enums.IssueStatus.OVERDUE ||
            issuedBook.getStatus() == com.library.entity.enums.IssueStatus.RETURNED) {
            issuedBook.setStatus(com.library.entity.enums.IssueStatus.PAID);
        }
        issuedBookRepository.save(issuedBook);

        return mapToResponse(payment);
    }

    // ── QUERIES ───────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<PaymentResponse> getUserPayments(Long userId, int page, int size) {
        Page<Payment> result = paymentRepository.findByUserIdOrderByCreatedAtDesc(
            userId, PageRequest.of(page, size));
        return toPagedResponse(result);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<PaymentResponse> getAllPayments(String status, int page, int size) {
        Page<Payment> result;
        if (StringUtils.hasText(status)) {
            result = paymentRepository.findByStatusOrderByCreatedAtDesc(
                PaymentStatus.valueOf(status.toUpperCase()),
                PageRequest.of(page, size, Sort.by("createdAt").descending()));
        } else {
            result = paymentRepository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(page, size));
        }
        return toPagedResponse(result);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentStatsResponse getPaymentStats() {
        return PaymentStatsResponse.builder()
            .totalRevenue(paymentRepository.getTotalRevenue() != null
                ? paymentRepository.getTotalRevenue() : 0.0)
            .successfulPayments(paymentRepository.countSuccessful())
            .pendingPayments(paymentRepository.countPending())
            .totalPayments(paymentRepository.count())
            .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(Long id) {
        return mapToResponse(paymentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Payment", "id", id)));
    }

    // ── Helpers ───────────────────────────────────────────────

    private IssuedBook getIssuedBookOrThrow(Long id) {
        return issuedBookRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", id));
    }

    /**
     * Verify Razorpay webhook/payment signature using HMAC-SHA256.
     * Expected signature = HMAC_SHA256(orderId + "|" + paymentId, keySecret)
     */
    private boolean verifySignature(String orderId, String paymentId, String signature) {
        try {
            String message = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(razorpayKeySecret.getBytes(), "HmacSHA256"));
            byte[] hash = mac.doFinal(message.getBytes());
            String generatedSignature = HexFormat.of().formatHex(hash);
            return generatedSignature.equals(signature);
        } catch (Exception e) {
            log.error("Signature verification error: {}", e.getMessage());
            return false;
        }
    }

    private PagedResponse<PaymentResponse> toPagedResponse(Page<Payment> page) {
        List<PaymentResponse> content = page.getContent().stream()
            .map(this::mapToResponse).collect(Collectors.toList());
        return PagedResponse.<PaymentResponse>builder()
            .content(content).page(page.getNumber()).size(page.getSize())
            .totalElements(page.getTotalElements()).totalPages(page.getTotalPages())
            .last(page.isLast()).build();
    }

    private PaymentResponse mapToResponse(Payment p) {
        return PaymentResponse.builder()
            .id(p.getId())
            .userId(p.getUser().getId())
            .userName(p.getUser().getName())
            .userEmail(p.getUser().getEmail())
            .issuedBookId(p.getIssuedBook().getId())
            .bookTitle(p.getIssuedBook().getBook().getTitle())
            .bookAuthor(p.getIssuedBook().getBook().getAuthor())
            .amount(p.getAmount())
            .status(p.getStatus())
            .method(p.getMethod())
            .razorpayOrderId(p.getRazorpayOrderId())
            .razorpayPaymentId(p.getRazorpayPaymentId())
            .notes(p.getNotes())
            .createdAt(p.getCreatedAt())
            .paidAt(p.getPaidAt())
            .build();
    }
}
