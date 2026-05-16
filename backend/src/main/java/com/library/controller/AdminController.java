package com.library.controller;

import com.library.dto.response.ApiResponse;
import com.library.dto.response.DashboardResponse;
import com.library.dto.response.IssuedBookResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.UserResponse;
import com.library.entity.IssuedBook;
import com.library.entity.enums.IssueStatus;
import com.library.exception.BadRequestException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.IssuedBookRepository;
import com.library.service.IssuedBookService;
import com.library.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * AdminController — privileged endpoints for ADMIN role only.
 * Dashboard, user management, fine waiving, mark-lost, overdue trigger.
 */
@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Slf4j
public class AdminController {

    private final UserService          userService;
    private final IssuedBookService    issuedBookService;
    private final IssuedBookRepository issuedBookRepository;

    // ── Dashboard ──────────────────────────────────────────────
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.success(userService.getDashboardData()));
    }

    // ── User Management ────────────────────────────────────────
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<PagedResponse<UserResponse>>> getAllUsers(
            @RequestParam(required = false)    String search,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(userService.getAllUsers(search, page, size)));
    }

    @PutMapping("/users/{id}/role")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserRole(
            @PathVariable Long id, @RequestParam String role) {
        log.info("Admin changing role of user {} to {}", id, role);
        return ResponseEntity.ok(ApiResponse.success("Role updated", userService.updateUserRole(id, role)));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<ApiResponse<Void>> deactivateUser(@PathVariable Long id) {
        log.info("Admin deactivating user {}", id);
        userService.deactivateUser(id);
        return ResponseEntity.ok(ApiResponse.success("User deactivated", null));
    }

    // ── Fine Management ────────────────────────────────────────

    /** Waive fine for an issued book */
    @PutMapping("/issues/{id}/waive-fine")
    public ResponseEntity<ApiResponse<IssuedBookResponse>> waiveFine(@PathVariable Long id) {
        IssuedBook issue = issuedBookRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", id));
        double prev = issue.getTotalFine() != null ? issue.getTotalFine() : 0;
        issue.setTotalFine(0.0);
        issuedBookRepository.save(issue);
        log.info("Admin waived fine of ₹{} for issue ID {}", prev, id);
        return ResponseEntity.ok(ApiResponse.success(
            "Fine of ₹" + String.format("%.2f", prev) + " waived",
            issuedBookService.getIssuedBookById(id)));
    }

    /** Mark a book as lost — does not return copies */
    @PutMapping("/issues/{id}/mark-lost")
    public ResponseEntity<ApiResponse<IssuedBookResponse>> markLost(
            @PathVariable Long id,
            @RequestParam(defaultValue = "") String remarks) {
        IssuedBook issue = issuedBookRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("IssuedBook", "id", id));
        if (issue.getStatus() == IssueStatus.RETURNED)
            throw new BadRequestException("Cannot mark a returned book as lost.");
        issue.setStatus(IssueStatus.LOST);
        if (!remarks.isBlank()) issue.setRemarks(remarks);
        issuedBookRepository.save(issue);
        log.info("Admin marked issue {} as LOST", id);
        return ResponseEntity.ok(ApiResponse.success("Book marked as lost", issuedBookService.getIssuedBookById(id)));
    }

    /** Manually trigger the overdue marking scheduled job */
    @PostMapping("/trigger-overdue-check")
    public ResponseEntity<ApiResponse<Void>> triggerOverdueCheck() {
        log.info("Admin manually triggered overdue check");
        issuedBookService.markOverdueBooks();
        return ResponseEntity.ok(ApiResponse.success("Overdue check completed", null));
    }
}
