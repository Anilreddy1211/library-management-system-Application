package com.library.entity;

import com.library.entity.enums.IssueStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

/**
 * IssuedBook — central transaction record linking a User and a Book.
 *
 * Fine model:
 *   OVERDUE only  → totalFine = daysLate × finePerDay
 *   LOST only     → totalFine = book.price
 *   LOST + OVERDUE→ totalFine = book.price + (daysLate × finePerDay)
 *
 * Status lifecycle:
 *   ISSUED → OVERDUE (auto midnight) → RETURNED / LOST
 *   OVERDUE / LOST → PAID (after payment)
 *   ISSUED → RETURNED (on-time return, no fine)
 */
@Entity
@Table(name = "issued_books", indexes = {
    @Index(name = "idx_issued_user",     columnList = "user_id"),
    @Index(name = "idx_issued_book",     columnList = "book_id"),
    @Index(name = "idx_issued_status",   columnList = "status"),
    @Index(name = "idx_issued_due_date", columnList = "dueDate")
})
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class IssuedBook {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Column(nullable = false)
    private LocalDate issueDate;

    @Column(nullable = false)
    private LocalDate dueDate;

    private LocalDate returnDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private IssueStatus status = IssueStatus.ISSUED;

    // ── Fine components ──────────────────────────────────────

    /** Rate charged per overdue day (default ₹1/day, configurable at issue time) */
    @Builder.Default
    private Double finePerDay = 1.0;

    /** Snapshot of book.price at time of loss — stored so price changes don't affect old records */
    private Double bookPriceAtIssue;

    /**
     * Overdue portion: daysLate × finePerDay
     * Populated when status becomes OVERDUE or LOST, or on return.
     */
    private Double overdueFine;

    /**
     * Lost-book portion: equals bookPriceAtIssue when status = LOST, else 0.
     */
    @Builder.Default
    private Double lostFine = 0.0;

    /**
     * Grand total: overdueFine + lostFine.
     * Recalculated whenever status changes.
     */
    private Double totalFine;

    /** True once the fine is fully settled (PAID, WAIVED, or CASH recorded). */
    @Column(nullable = false)
    @Builder.Default
    private Boolean finePaid = false;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    // ── Domain helpers ────────────────────────────────────────

    /** True if book is past due date and not yet returned/lost/paid */
    public boolean isCurrentlyOverdue() {
        return (status == IssueStatus.ISSUED || status == IssueStatus.OVERDUE)
            && LocalDate.now().isAfter(dueDate);
    }

    /** Days past the due date (0 if on time) */
    public long daysLate() {
        if (!LocalDate.now().isAfter(dueDate)) return 0;
        // If returned/lost, measure against returnDate; otherwise use today
        LocalDate endDate = (returnDate != null) ? returnDate : LocalDate.now();
        return ChronoUnit.DAYS.between(dueDate, endDate);
    }

    /**
     * Calculate and set all fine components based on current status.
     * Call this before saving whenever status or dates change.
     */
    public void recalculateFines() {
        double late = daysLate() * (finePerDay != null ? finePerDay : 1.0);

        if (status == IssueStatus.LOST) {
            double bookPrice = bookPriceAtIssue != null ? bookPriceAtIssue : 0.0;
            this.overdueFine = late;
            this.lostFine    = bookPrice;
            this.totalFine   = late + bookPrice;
        } else if (status == IssueStatus.OVERDUE ||
                   (status == IssueStatus.RETURNED && late > 0)) {
            this.overdueFine = late;
            this.lostFine    = 0.0;
            this.totalFine   = late;
        } else {
            // On-time return or still ISSUED within due date
            this.overdueFine = 0.0;
            this.lostFine    = 0.0;
            this.totalFine   = 0.0;
        }
    }

    public boolean isOverdue() {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'isOverdue'");
    }
}
