package com.library.controller;

import com.library.dto.response.ApiResponse;
import com.library.dto.response.FineBreakdownResponse;
import com.library.dto.response.UserUnpaidFinesResponse;
import com.library.security.UserPrincipal;
import com.library.service.IssuedBookService;
import com.library.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * FineController — dedicated REST API for fine management.
 *
 * User endpoints:
 *   GET  /fines/calculate/{issueId}  — preview fine for an issued book
 *   GET  /fines/my                   — all unpaid fines for the current user
 *
 * Admin endpoints:
 *   GET  /fines/unpaid               — all unpaid fines across all users
 *   GET  /fines/unpaid/user/{userId} — unpaid fines for a specific user
 *   GET  /fines/stats                — total outstanding fine amount
 *
 * Payment actions are handled by PaymentController:
 *   POST /payments/create-order  — initiate Razorpay checkout
 *   POST /payments/verify        — confirm Razorpay payment
 *   POST /payments/cash          — admin record cash payment
 *   PUT  /payments/waive/{id}    — admin waive fine
 */
@RestController
@RequestMapping("/fines")
@RequiredArgsConstructor
@Slf4j
public class FineController {

    private final IssuedBookService issuedBookService;
    private final PaymentService    paymentService;

    // ── User: calculate fine for an issue ────────────────────

    /**
     * GET /fines/calculate/{issueId}
     *
     * Returns a detailed breakdown without modifying any data.
     * Safe to call multiple times — read-only.
     *
     * Response example:
     * {
     *   "issueId": 42,
     *   "bookTitle": "Clean Code",
     *   "status": "LOST",
     *   "daysLate": 5,
     *   "finePerDay": 1.0,
     *   "overdueFine": 5.0,
     *   "lostFine": 499.0,
     *   "totalFine": 504.0,
     *   "fineDescription": "5 overdue day(s) × ₹1.0/day = ₹5.00 + Lost book price = ₹499.00 → Total: ₹504.00"
     * }
     */
    @GetMapping("/calculate/{issueId}")
    public ResponseEntity<ApiResponse<FineBreakdownResponse>> calculateFine(
            @PathVariable Long issueId) {

        FineBreakdownResponse breakdown = issuedBookService.calculateFine(issueId);
        return ResponseEntity.ok(ApiResponse.success("Fine calculated", breakdown));
    }

    // ── User: own unpaid fines ────────────────────────────────

    /**
     * GET /fines/my
     *
     * Returns all unpaid fines for the currently authenticated user.
     * Groups by transaction with a grand total.
     */
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<UserUnpaidFinesResponse>> getMyUnpaidFines(
            @AuthenticationPrincipal UserPrincipal principal) {

        UserUnpaidFinesResponse response =
            issuedBookService.getUserUnpaidFines(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Unpaid fines fetched", response));
    }

    // ── Admin: all unpaid fines ───────────────────────────────

    /**
     * GET /fines/unpaid   (Admin only)
     *
     * Returns every user who has outstanding fines, sorted by amount descending.
     * Useful for the admin dashboard and collection follow-up.
     */
    @GetMapping("/unpaid")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserUnpaidFinesResponse>>> getAllUnpaidFines() {

        List<UserUnpaidFinesResponse> response = issuedBookService.getAllUnpaidFines();
        return ResponseEntity.ok(ApiResponse.success(
            response.size() + " user(s) with unpaid fines", response));
    }

    /**
     * GET /fines/unpaid/user/{userId}   (Admin only)
     *
     * Returns unpaid fines for a specific user — used when admin selects a user
     * to process payment or waiver.
     */
    @GetMapping("/unpaid/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserUnpaidFinesResponse>> getUnpaidFinesForUser(
            @PathVariable Long userId) {

        UserUnpaidFinesResponse response = issuedBookService.getUserUnpaidFines(userId);
        return ResponseEntity.ok(ApiResponse.success("User unpaid fines fetched", response));
    }

    /**
     * GET /fines/stats   (Admin only)
     *
     * Quick aggregate: total outstanding fine amount across all users.
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FineStatsResponse>> getFineStats() {

        List<UserUnpaidFinesResponse> all   = issuedBookService.getAllUnpaidFines();
        double totalOverdue = all.stream().mapToDouble(u -> nvl(u.getTotalOverdueFine())).sum();
        double totalLost    = all.stream().mapToDouble(u -> nvl(u.getTotalLostFine())).sum();
        double grandTotal   = totalOverdue + totalLost;
        int    userCount    = all.size();
        int    fineCount    = all.stream().mapToInt(u -> nvl(u.getCount())).sum();

        FineStatsResponse stats = new FineStatsResponse(
            totalOverdue, totalLost, grandTotal, userCount, fineCount);

        return ResponseEntity.ok(ApiResponse.success("Fine stats", stats));
    }

    private double nvl(Double v)  { return v != null ? v : 0.0; }
    private int    nvl(Integer v) { return v != null ? v : 0; }

    // ── Inner DTO for stats ───────────────────────────────────

    public record FineStatsResponse(
        double totalOverdueFine,
        double totalLostFine,
        double grandTotal,
        int    usersWithFines,
        int    totalUnpaidTransactions
    ) {}
}
