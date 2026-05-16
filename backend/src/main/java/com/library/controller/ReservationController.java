package com.library.controller;

import com.library.dto.response.ApiResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.ReservationResponse;
import com.library.entity.Book;
import com.library.entity.Reservation;
import com.library.entity.User;
import com.library.entity.enums.ReservationStatus;
import com.library.exception.BadRequestException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.BookRepository;
import com.library.repository.ReservationRepository;
import com.library.security.UserPrincipal;
import com.library.service.UserService;
import com.library.service.impl.EmailNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * ReservationController — queue management for unavailable books.
 *
 * POST /reservations/{bookId}   — reserve an unavailable book
 * DELETE /reservations/{id}     — cancel a reservation
 * GET  /reservations/my         — user's reservations
 * GET  /reservations            — admin: all reservations
 */
@RestController
@RequestMapping("/reservations")
@RequiredArgsConstructor
@Slf4j
public class ReservationController {

    private final ReservationRepository reservationRepository;
    private final BookRepository        bookRepository;
    private final UserService           userService;
    private final EmailNotificationService emailService;

    @Value("${app.reservation.max-per-user:3}")
    private int maxReservationsPerUser;

    @Value("${app.reservation.expiry-hours:48}")
    private int expiryHours;

    // ── Reserve a book ────────────────────────────────────────

    @PostMapping("/{bookId}")
    public ResponseEntity<ApiResponse<ReservationResponse>> reserve(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long bookId) {

        User user = userService.getUserEntityById(principal.getId());
        Book book = bookRepository.findById(bookId)
            .orElseThrow(() -> new ResourceNotFoundException("Book", "id", bookId));

        // Can't reserve an available book — just issue it
        if (book.isAvailable()) {
            throw new BadRequestException("This book is available. You can issue it directly.");
        }

        // Check user doesn't already have this book reserved/notified
        if (reservationRepository.existsByUserIdAndBookIdAndStatusIn(
                principal.getId(), bookId,
                List.of(ReservationStatus.PENDING, ReservationStatus.NOTIFIED))) {
            throw new BadRequestException("You already have an active reservation for this book.");
        }

        // Check user reservation limit
        long activeCount = reservationRepository.countActiveByUser(principal.getId());
        if (activeCount >= maxReservationsPerUser) {
            throw new BadRequestException(
                "You have reached the maximum of " + maxReservationsPerUser + " active reservations.");
        }

        // Determine queue position
        long queueSize = reservationRepository.countPendingByBook(bookId);
        int position   = (int) queueSize + 1;

        Reservation reservation = Reservation.builder()
            .user(user)
            .book(book)
            .status(ReservationStatus.PENDING)
            .queuePosition(position)
            .build();

        Reservation saved = reservationRepository.save(reservation);
        log.info("Reservation created: user={}, book={}, position={}", principal.getId(), bookId, position);

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success(
                "You are #" + position + " in the queue. We'll email you when the book is available.",
                mapToResponse(saved)));
    }

    // ── Cancel reservation ────────────────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {

        Reservation res = reservationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Reservation", "id", id));

        // Users can only cancel their own; admins can cancel any
        boolean isOwner = res.getUser().getId().equals(principal.getId());
        boolean isAdmin = principal.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!isOwner && !isAdmin) {
            throw new BadRequestException("You can only cancel your own reservations.");
        }

        if (res.getStatus() == ReservationStatus.FULFILLED ||
            res.getStatus() == ReservationStatus.EXPIRED) {
            throw new BadRequestException("This reservation cannot be cancelled.");
        }

        res.setStatus(ReservationStatus.CANCELLED);
        reservationRepository.save(res);

        // Recalculate queue positions for remaining PENDING reservations
        recalculateQueue(res.getBook().getId());

        log.info("Reservation {} cancelled by user {}", id, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Reservation cancelled.", null));
    }

    // ── User: My reservations ─────────────────────────────────

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<PagedResponse<ReservationResponse>>> getMyReservations(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<Reservation> result = reservationRepository.findByUserIdOrderByCreatedAtDesc(
            principal.getId(), PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ResponseEntity.ok(ApiResponse.success(toPagedResponse(result)));
    }

    // ── Admin: All reservations ───────────────────────────────

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PagedResponse<ReservationResponse>>> getAllReservations(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "15") int size) {

        Page<Reservation> result = reservationRepository.findAll(
            PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ResponseEntity.ok(ApiResponse.success(toPagedResponse(result)));
    }

    // ── Scheduled: expire old NOTIFIED reservations ───────────

    @Scheduled(cron = "0 */30 * * * *") // every 30 minutes
    public void expireOldReservations() {
        List<Reservation> expired = reservationRepository.findExpiredReservations(LocalDateTime.now());
        expired.forEach(res -> {
            res.setStatus(ReservationStatus.EXPIRED);
            reservationRepository.save(res);
            log.info("Reservation {} expired for book {}", res.getId(), res.getBook().getTitle());
            // Notify next in queue
            notifyNextInQueue(res.getBook().getId());
        });
        if (!expired.isEmpty()) log.info("Expired {} reservations", expired.size());
    }

    // ── Public helper: called when a book is returned ─────────

    public void onBookReturned(Long bookId) {
        notifyNextInQueue(bookId);
    }

    private void notifyNextInQueue(Long bookId) {
        reservationRepository
            .findFirstByBookIdAndStatusOrderByCreatedAtAsc(bookId, ReservationStatus.PENDING)
            .ifPresent(next -> {
                next.setStatus(ReservationStatus.NOTIFIED);
                next.setNotifiedAt(LocalDateTime.now());
                next.setExpiresAt(LocalDateTime.now().plusHours(expiryHours));
                reservationRepository.save(next);
                emailService.sendReservationReadyEmail(next);
                log.info("Notified user {} for book {}", next.getUser().getId(), bookId);
            });
    }

    private void recalculateQueue(Long bookId) {
        List<Reservation> pending = reservationRepository
            .findByBookIdAndStatusOrderByCreatedAtAsc(bookId, ReservationStatus.PENDING);
        for (int i = 0; i < pending.size(); i++) {
            pending.get(i).setQueuePosition(i + 1);
        }
        reservationRepository.saveAll(pending);
    }

    private PagedResponse<ReservationResponse> toPagedResponse(Page<Reservation> page) {
        return PagedResponse.<ReservationResponse>builder()
            .content(page.getContent().stream().map(this::mapToResponse).collect(Collectors.toList()))
            .page(page.getNumber()).size(page.getSize())
            .totalElements(page.getTotalElements()).totalPages(page.getTotalPages())
            .last(page.isLast()).build();
    }

    private ReservationResponse mapToResponse(Reservation r) {
        long totalInQueue = reservationRepository.countPendingByBook(r.getBook().getId());
        return ReservationResponse.builder()
            .id(r.getId())
            .userId(r.getUser().getId()).userName(r.getUser().getName())
            .bookId(r.getBook().getId()).bookTitle(r.getBook().getTitle())
            .bookAuthor(r.getBook().getAuthor()).bookIsbn(r.getBook().getIsbn())
            .status(r.getStatus()).queuePosition(r.getQueuePosition())
            .totalInQueue(totalInQueue)
            .notifiedAt(r.getNotifiedAt()).expiresAt(r.getExpiresAt())
            .createdAt(r.getCreatedAt())
            .build();
    }
}
