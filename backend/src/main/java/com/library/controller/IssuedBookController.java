package com.library.controller;

import com.library.dto.request.IssueBookRequest;
import com.library.dto.request.ReturnBookRequest;
import com.library.dto.response.ApiResponse;
import com.library.dto.response.IssuedBookResponse;
import com.library.dto.response.PagedResponse;
import com.library.security.UserPrincipal;
import com.library.service.IssuedBookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/issues")
@RequiredArgsConstructor
@Slf4j
public class IssuedBookController {

    private final IssuedBookService issuedBookService;

    /** Issue a book to currently logged-in user */
    @PostMapping
    public ResponseEntity<ApiResponse<IssuedBookResponse>> issueBook(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody IssueBookRequest request) {
        IssuedBookResponse response = issuedBookService.issueBook(userPrincipal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Book issued successfully", response));
    }

    /** Return a book */
    @PutMapping("/{id}/return")
    public ResponseEntity<ApiResponse<IssuedBookResponse>> returnBook(
            @PathVariable Long id,
            @RequestBody(required = false) ReturnBookRequest request) {
        if (request == null) request = new ReturnBookRequest();
        return ResponseEntity.ok(ApiResponse.success("Book returned successfully",
            issuedBookService.returnBook(id, request)));
    }

    /** Get current user's issued books */
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<PagedResponse<IssuedBookResponse>>> getMyIssuedBooks(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            issuedBookService.getUserIssuedBooks(userPrincipal.getId(), status, page, size)));
    }

    /** Admin: get all issued books */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PagedResponse<IssuedBookResponse>>> getAllIssuedBooks(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
            issuedBookService.getAllIssuedBooks(status, page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<IssuedBookResponse>> getIssuedBook(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(issuedBookService.getIssuedBookById(id)));
    }
}
