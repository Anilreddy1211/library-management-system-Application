package com.library.entity.enums;

public enum IssueStatus {
    ISSUED,    // Book is currently borrowed
    RETURNED,  // Book returned on time (no fine)
    OVERDUE,   // Book not returned past due date (fine accruing)
    LOST,      // Book reported lost (book price + overdue fine)
    PAID       // Fine fully settled (after OVERDUE or LOST)
}
