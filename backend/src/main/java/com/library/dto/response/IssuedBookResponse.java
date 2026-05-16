package com.library.dto.response;

import com.library.entity.enums.IssueStatus;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class IssuedBookResponse {

    // Identifiers
    private Long          id;
    private Long          userId;
    private String        userName;
    private String        userEmail;
    private String        userImageUrl;

    private Long          bookId;
    private String        bookTitle;
    private String        bookAuthor;
    private String        bookIsbn;
    private Double        bookPrice;

    // Dates
    private LocalDate     issueDate;
    private LocalDate     dueDate;
    private LocalDate     returnDate;

    // Status
    private IssueStatus   status;
    private Boolean       overdue;
    private Long          daysOverdue;

    // Fine breakdown
    private Double        finePerDay;
    private Double        overdueFine;     // late days × finePerDay
    private Double        lostFine;        // book price charged on loss
    private Double        totalFine;       // overdueFine + lostFine
    private Boolean       finePaid;

    private String        remarks;
    private LocalDateTime createdAt;
}
