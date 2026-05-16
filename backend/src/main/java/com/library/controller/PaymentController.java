package com.library.controller;

import com.library.dto.request.CreatePaymentOrderRequest;
import com.library.dto.request.RecordCashPaymentRequest;
import com.library.dto.request.VerifyPaymentRequest;
import com.library.dto.response.ApiResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.PaymentResponse;
import com.library.dto.response.PaymentStatsResponse;
import com.library.dto.response.RazorpayOrderResponse;
import com.library.security.UserPrincipal;
import com.library.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * PaymentController — manages fine payments.
 *
 * User endpoints:
 *   POST /payments/create-order   → initiate Razorpay checkout
 *   POST /payments/verify         → confirm payment after Razorpay callback
 *   GET  /payments/my             → user's own payment history
 *
 * Admin endpoints:
 *   GET  /payments                → all payments (paginated, filterable)
 *   GET  /payments/stats          → revenue and count stats
 *   POST /payments/cash           → record offline cash payment
 *   PUT  /payments/{id}/refund    → mark payment as refunded
 *   PUT  /payments/waive/{issueId}→ waive fine without collecting payment
 */
@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;

    // ── User: Initiate Razorpay Checkout ─────────────────────

    @PostMapping("/create-order")
    public ResponseEntity<ApiResponse<RazorpayOrderResponse>> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreatePaymentOrderRequest request) {

        RazorpayOrderResponse order = paymentService.createOrder(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Payment order created", order));
    }

    // ── User: Verify After Razorpay Redirect ─────────────────

    @PostMapping("/verify")
    public ResponseEntity<ApiResponse<PaymentResponse>> verifyPayment(
            @Valid @RequestBody VerifyPaymentRequest request) {

        PaymentResponse payment = paymentService.verifyAndCapture(request);
        return ResponseEntity.ok(ApiResponse.success("Payment verified successfully!", payment));
    }

    // ── User: Payment History ─────────────────────────────────

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<PagedResponse<PaymentResponse>>> getMyPayments(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(ApiResponse.success(
            paymentService.getUserPayments(principal.getId(), page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getPayment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getPaymentById(id)));
    }

    // ── Admin: All Payments ───────────────────────────────────

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PagedResponse<PaymentResponse>>> getAllPayments(
            @RequestParam(required = false)    String status,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "15") int size) {

        return ResponseEntity.ok(ApiResponse.success(
            paymentService.getAllPayments(status, page, size)));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentStatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getPaymentStats()));
    }

    // ── Admin: Record Cash Payment ────────────────────────────

    @PostMapping("/cash")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentResponse>> recordCashPayment(
            @Valid @RequestBody RecordCashPaymentRequest request) {

        PaymentResponse payment = paymentService.recordCashPayment(request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Cash payment recorded", payment));
    }

    // ── Admin: Waive Fine ─────────────────────────────────────

    @PutMapping("/waive/{issuedBookId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentResponse>> waiveFine(
            @PathVariable Long issuedBookId,
            @RequestParam(defaultValue = "") String notes) {

        PaymentResponse payment = paymentService.waiveFine(issuedBookId, notes);
        return ResponseEntity.ok(ApiResponse.success("Fine waived successfully", payment));
    }
}
