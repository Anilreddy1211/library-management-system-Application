package com.library.service.impl;

import com.library.dto.request.IssueBookRequest;
import com.library.dto.request.ReturnBookRequest;
import com.library.dto.response.FineBreakdownResponse;
import com.library.dto.response.IssuedBookResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.UserUnpaidFinesResponse;
import com.library.entity.Book;
import com.library.entity.IssuedBook;
import com.library.entity.User;
import com.library.entity.enums.IssueStatus;
import com.library.entity.enums.ReservationStatus;
import com.library.exception.BadRequestException;
import com.library.exception.BookNotAvailableException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.BookRepository;
import com.library.repository.IssuedBookRepository;
import com.library.repository.ReservationRepository;
import com.library.service.IssuedBookService;
import com.library.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class IssuedBookServiceImpl implements IssuedBookService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final IssuedBookRepository     issuedBookRepository;
    private final BookRepository           bookRepository;
    private final UserService              userService;
    private final EmailNotificationService emailService;
    private final ReservationRepository    reservationRepository;

    // ── ISSUE ──────────────────────────────────────────────────────────────

    @Override
    public IssuedBookResponse issueBook(Long userId, IssueBookRequest request) {
        log.info("Issuing book {} to user {}", request.getBookId(), userId);

        User user = userService.getUserEntityById(userId);
        Book book = bookRepository.findById(request.getBookId())
            .orElseThrow(() -> new ResourceNotFoundException("Book", "id", request.getBookId()));

        if (!book.isAvailable())
            throw new BookNotAvailableException("Book '" + book.getTitle() + "' is not available.");

        if (issuedBookRepository.existsByUserIdAndBookIdAndStatus(
                userId, request.getBookId(), IssueStatus.ISSUED))
            throw new BadRequestException("You already have this book issued.");

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);

        Double priceSnapshot = book.getPrice() != null ? book.getPrice().doubleValue() : 0.0;

        IssuedBook issuedBook = IssuedBook.builder()
            .user(user).book(book)
            .issueDate(LocalDate.now())
            .dueDate(request.getDueDate())
            .status(IssueStatus.ISSUED)
            .finePerDay(1.0)
            .bookPriceAtIssue(priceSnapshot)
            .overdueFine(0.0).lostFine(0.0).totalFine(0.0)
            .remarks(request.getRemarks())
            .build();

        IssuedBook saved = issuedBookRepository.save(issuedBook);
        log.info("Book issued — transaction #{}", saved.getId());
        emailService.sendBookIssuedEmail(saved);
        return mapToResponse(saved);
    }

    // ── RETURN or REPORT LOST ──────────────────────────────────────────────

    @Override
    public IssuedBookResponse returnBook(Long issueId, ReturnBookRequest request) {
        IssuedBook ib = issuedBookRepository.findById(issueId)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", issueId));

        // Validations per requirement
        if (ib.getStatus() == IssueStatus.RETURNED)
            throw new BadRequestException("This book has already been returned.");
        if (ib.getStatus() == IssueStatus.LOST)
            throw new BadRequestException("This book has already been reported as lost.");
        if (ib.getStatus() == IssueStatus.PAID)
            throw new BadRequestException("This transaction is already closed (PAID).");

        boolean isLost = "LOST".equalsIgnoreCase(request.getAction());
        ib.setReturnDate(LocalDate.now());
        if (StringUtils.hasText(request.getRemarks())) ib.setRemarks(request.getRemarks());

        if (isLost) {
            // LOST: fine = bookPrice + (daysLate × finePerDay)
            ib.setStatus(IssueStatus.LOST);
            ib.recalculateFines();
            log.info("Book #{} LOST. Fine breakdown — bookPrice=₹{} + overdue=₹{} = total=₹{}",
                issueId, ib.getLostFine(), ib.getOverdueFine(), ib.getTotalFine());
            issuedBookRepository.save(ib);
            emailService.sendBookLostEmail(ib);
        } else {
            // RETURN: fine = daysLate × finePerDay (0 if on time)
            ib.setStatus(IssueStatus.RETURNED);
            ib.recalculateFines();
            Book book = ib.getBook();
            book.setAvailableCopies(book.getAvailableCopies() + 1);
            bookRepository.save(book);
            log.info("Book #{} RETURNED. Fine=₹{}", issueId, ib.getTotalFine());
            issuedBookRepository.save(ib);
            emailService.sendBookReturnedEmail(ib);
            notifyReservationQueue(book.getId());
        }

        return mapToResponse(ib);
    }

    // ── CALCULATE FINE (read-only preview) ────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public FineBreakdownResponse calculateFine(Long issueId) {
        IssuedBook ib = issuedBookRepository.findById(issueId)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", issueId));

        long   daysLate = ib.daysLate();
        double fpd      = ib.getFinePerDay() != null ? ib.getFinePerDay() : 1.0;
        double overdueF = daysLate * fpd;
        double lostF    = (ib.getStatus() == IssueStatus.LOST && ib.getBookPriceAtIssue() != null)
            ? ib.getBookPriceAtIssue() : 0.0;

        // For live calculation (not yet LOST but might become), use stored values if already calculated
        if (ib.getOverdueFine() != null) overdueF = ib.getOverdueFine();
        if (ib.getLostFine()    != null) lostF    = ib.getLostFine();
        double total = overdueF + lostF;

        return FineBreakdownResponse.builder()
            .issueId(ib.getId())
            .bookTitle(ib.getBook().getTitle())
            .bookAuthor(ib.getBook().getAuthor())
            .bookIsbn(ib.getBook().getIsbn())
            .bookPrice(ib.getBookPriceAtIssue())
            .status(ib.getStatus())
            .issueDate(ib.getIssueDate().format(DATE_FMT))
            .dueDate(ib.getDueDate().format(DATE_FMT))
            .returnDate(ib.getReturnDate() != null ? ib.getReturnDate().format(DATE_FMT) : null)
            .daysLate(daysLate)
            .finePerDay(fpd)
            .overdueFine(overdueF)
            .lostFine(lostF)
            .totalFine(total)
            .finePaid(ib.getFinePaid())
            .fineDescription(buildFineDescription(ib.getStatus(), daysLate, fpd, overdueF, lostF, total))
            .build();
    }

    private String buildFineDescription(IssueStatus status, long daysLate, double fpd,
                                        double overdueF, double lostF, double total) {
        if (total == 0) return "No fine — returned on time.";
        List<String> parts = new ArrayList<>();
        if (overdueF > 0)
            parts.add(daysLate + " overdue day(s) × ₹" + fpd + "/day = ₹" + String.format("%.2f", overdueF));
        if (lostF > 0)
            parts.add("Lost book price = ₹" + String.format("%.2f", lostF));
        return String.join(" + ", parts) + " → Total: ₹" + String.format("%.2f", total);
    }

    // ── UNPAID FINES ──────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public UserUnpaidFinesResponse getUserUnpaidFines(Long userId) {
        User user = userService.getUserEntityById(userId);
        List<IssuedBook> unpaid = issuedBookRepository.findUnpaidFinesByUser(userId);
        return buildUnpaidResponse(user, unpaid);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserUnpaidFinesResponse> getAllUnpaidFines() {
        List<IssuedBook> all = issuedBookRepository.findAllUnpaidFines();
        return all.stream()
            .collect(Collectors.groupingBy(ib -> ib.getUser().getId()))
            .values().stream()
            .map(issues -> buildUnpaidResponse(issues.get(0).getUser(), issues))
            .sorted(Comparator.comparingDouble(UserUnpaidFinesResponse::getGrandTotal).reversed())
            .collect(Collectors.toList());
    }

    private UserUnpaidFinesResponse buildUnpaidResponse(User user, List<IssuedBook> issues) {
        List<FineBreakdownResponse> breakdowns = issues.stream()
            .map(ib -> calculateFine(ib.getId())).collect(Collectors.toList());
        double totalOverdue = breakdowns.stream().mapToDouble(f -> nvl(f.getOverdueFine())).sum();
        double totalLost    = breakdowns.stream().mapToDouble(f -> nvl(f.getLostFine())).sum();
        return UserUnpaidFinesResponse.builder()
            .userId(user.getId()).userName(user.getName()).userEmail(user.getEmail())
            .unpaidFines(breakdowns)
            .totalOverdueFine(totalOverdue).totalLostFine(totalLost)
            .grandTotal(totalOverdue + totalLost).count(issues.size())
            .build();
    }

    private double nvl(Double v) { return v != null ? v : 0.0; }

    // ── QUERIES ───────────────────────────────────────────────────────────

    @Override @Transactional(readOnly = true)
    public PagedResponse<IssuedBookResponse> getUserIssuedBooks(Long userId, String status, int page, int size) {
        Pageable pg = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<IssuedBook> result = StringUtils.hasText(status)
            ? issuedBookRepository.findByUserIdAndStatus(userId, IssueStatus.valueOf(status.toUpperCase()), pg)
            : issuedBookRepository.findByUserId(userId, pg);
        return toPagedResponse(result);
    }

    @Override @Transactional(readOnly = true)
    public PagedResponse<IssuedBookResponse> getAllIssuedBooks(String status, int page, int size) {
        Pageable pg = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<IssuedBook> result = StringUtils.hasText(status)
            ? issuedBookRepository.findByStatus(IssueStatus.valueOf(status.toUpperCase()), pg)
            : issuedBookRepository.findAllWithDetails(pg);
        return toPagedResponse(result);
    }

    @Override @Transactional(readOnly = true)
    public IssuedBookResponse getIssuedBookById(Long id) {
        return mapToResponse(issuedBookRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", id)));
    }

    // ── SCHEDULED: MIDNIGHT OVERDUE DETECTION ─────────────────────────────

    @Override
    @Scheduled(cron = "0 0 0 * * *")
    public void markOverdueBooks() {
        log.info("Scheduler: marking overdue books…");
        List<IssuedBook> overdue = issuedBookRepository.findOverdueBooks(LocalDate.now());
        overdue.forEach(ib -> { ib.setStatus(IssueStatus.OVERDUE); ib.recalculateFines(); });
        issuedBookRepository.saveAll(overdue);
        overdue.forEach(emailService::sendOverdueAlertEmail);
        log.info("Scheduler: {} books marked OVERDUE", overdue.size());
    }

    // ── Reservation queue ─────────────────────────────────────────────────

    private void notifyReservationQueue(Long bookId) {
        reservationRepository
            .findFirstByBookIdAndStatusOrderByCreatedAtAsc(bookId, ReservationStatus.PENDING)
            .ifPresent(next -> {
                next.setStatus(ReservationStatus.NOTIFIED);
                next.setNotifiedAt(LocalDateTime.now());
                next.setExpiresAt(LocalDateTime.now().plusHours(48));
                reservationRepository.save(next);
                emailService.sendReservationReadyEmail(next);
            });
    }

    // ── Mapper ────────────────────────────────────────────────────────────

    private PagedResponse<IssuedBookResponse> toPagedResponse(Page<IssuedBook> page) {
        return PagedResponse.<IssuedBookResponse>builder()
            .content(page.getContent().stream().map(this::mapToResponse).collect(Collectors.toList()))
            .page(page.getNumber()).size(page.getSize())
            .totalElements(page.getTotalElements()).totalPages(page.getTotalPages())
            .last(page.isLast()).build();
    }

    public IssuedBookResponse mapToResponse(IssuedBook ib) {
        boolean overdue  = ib.isCurrentlyOverdue();
        long daysOverdue = overdue ? ib.daysLate() : 0;
        return IssuedBookResponse.builder()
            .id(ib.getId())
            .userId(ib.getUser().getId()).userName(ib.getUser().getName())
            .userEmail(ib.getUser().getEmail()).userImageUrl(ib.getUser().getImageUrl())
            .bookId(ib.getBook().getId()).bookTitle(ib.getBook().getTitle())
            .bookAuthor(ib.getBook().getAuthor()).bookIsbn(ib.getBook().getIsbn())
            .bookPrice(ib.getBookPriceAtIssue())
            .issueDate(ib.getIssueDate()).dueDate(ib.getDueDate()).returnDate(ib.getReturnDate())
            .status(ib.getStatus()).overdue(overdue).daysOverdue(daysOverdue)
            .finePerDay(ib.getFinePerDay())
            .overdueFine(ib.getOverdueFine())
            .lostFine(ib.getLostFine())
            .totalFine(ib.getTotalFine())
            .finePaid(ib.getFinePaid())
            .remarks(ib.getRemarks()).createdAt(ib.getCreatedAt())
            .build();
    }
}
