package com.library.dto.response;

import com.library.entity.enums.IssueStatus;
import lombok.*;

/**
 * Detailed fine breakdown for a single issued-book transaction.
 * Returned by GET /fines/{issueId}/calculate and embedded in IssuedBookResponse.
 */
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class FineBreakdownResponse {

    private Long          issueId;
    private String        bookTitle;
    private String        bookAuthor;
    private String        bookIsbn;
    private IssueStatus   status;

    // Dates
    private String        issueDate;
    private String        dueDate;
    private String        returnDate;

    // Fine components
    private long          daysLate;
    private Double        finePerDay;
    private Double        overdueFine;     // daysLate × finePerDay
    private Double        lostFine;        // book price (0 if not lost)
    private Double        totalFine;       // overdueFine + lostFine
    private Double        bookPrice;       // snapshot of book price at issue

    // Payment
    private Boolean       finePaid;
    private String        fineDescription; // human-readable summary
}
