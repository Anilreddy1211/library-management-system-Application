package com.library.entity;

import com.library.entity.enums.ReservationStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Reservation entity — lets users queue for unavailable books.
 *
 * Flow:
 *   1. User tries to issue an unavailable book → POST /reservations
 *   2. Reservation created with status = PENDING
 *   3. When a copy is returned, the first PENDING reservation is set to NOTIFIED
 *   4. User receives email: "Your book is available, pick it up within 48 hours"
 *   5. User issues the book → reservation = FULFILLED
 *   6. If not collected in 48h → EXPIRED, next in queue is notified
 */
@Entity
@Table(name = "reservations", indexes = {
    @Index(name = "idx_res_user",   columnList = "user_id"),
    @Index(name = "idx_res_book",   columnList = "book_id"),
    @Index(name = "idx_res_status", columnList = "status")
})
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ReservationStatus status = ReservationStatus.PENDING;

    /** Position in the queue (1 = first in line) */
    private Integer queuePosition;

    /** When the user was notified that the book is available */
    private LocalDateTime notifiedAt;

    /** Reservation auto-expires 48h after notification */
    private LocalDateTime expiresAt;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
