package com.library.service;

import com.library.dto.request.IssueBookRequest;
import com.library.dto.request.ReturnBookRequest;
import com.library.dto.response.FineBreakdownResponse;
import com.library.dto.response.IssuedBookResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.UserUnpaidFinesResponse;

import java.util.List;

public interface IssuedBookService {

    IssuedBookResponse issueBook(Long userId, IssueBookRequest request);

    /** Return or report lost — action = "RETURN" | "LOST" */
    IssuedBookResponse returnBook(Long issueId, ReturnBookRequest request);

    /** Calculate fine without saving — live preview */
    FineBreakdownResponse calculateFine(Long issueId);

    /** All unpaid fines for a specific user */
    UserUnpaidFinesResponse getUserUnpaidFines(Long userId);

    /** Admin: all unpaid fines across all users */
    List<UserUnpaidFinesResponse> getAllUnpaidFines();

    // Queries
    PagedResponse<IssuedBookResponse> getUserIssuedBooks(Long userId, String status, int page, int size);
    PagedResponse<IssuedBookResponse> getAllIssuedBooks(String status, int page, int size);
    IssuedBookResponse getIssuedBookById(Long id);

    // Scheduled
    void markOverdueBooks();
}
