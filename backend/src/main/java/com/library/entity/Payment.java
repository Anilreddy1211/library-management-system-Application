package com.library.entity;

import com.library.entity.enums.PaymentMethod;
import com.library.entity.enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Payment entity — records every fine payment transaction.
 *
 * Lifecycle:
 *  1. User has an overdue IssuedBook with totalFine > 0
 *  2. POST /payments/create-order  → creates a PENDING Payment + Razorpay order
 *  3. User pays via Razorpay checkout
 *  4. POST /payments/verify        → Razorpay signature verified → PAID
 *  5. IssuedBook.paidFine = true, Payment.status = SUCCESS
 *
 * Admin can also record CASH payments or WAIVE fines directly.
 */
@Entity
@Table(name = "payments", indexes = {
    @Index(name = "idx_payment_user",        columnList = "user_id"),
    @Index(name = "idx_payment_issued_book", columnList = "issued_book_id"),
    @Index(name = "idx_payment_status",      columnList = "status"),
    @Index(name = "idx_payment_order_id",    columnList = "razorpayOrderId", unique = true)
})
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issued_book_id", nullable = false)
    private IssuedBook issuedBook;

    /** Fine amount being paid (in INR) */
    @Column(nullable = false)
    private Double amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private PaymentMethod method = PaymentMethod.RAZORPAY;

    // ── Razorpay IDs ─────────────────────────────────────────
    /** Razorpay order ID (rzp_order_xxx) — set when order is created */
    @Column(unique = true)
    private String razorpayOrderId;

    /** Razorpay payment ID (pay_xxx) — set after successful payment */
    private String razorpayPaymentId;

    /** Razorpay signature — stored for audit */
    private String razorpaySignature;

    /** Admin notes (for CASH or WAIVED payments) */
    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime paidAt;
}
