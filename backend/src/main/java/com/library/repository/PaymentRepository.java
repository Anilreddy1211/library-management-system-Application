package com.library.repository;

import com.library.entity.Payment;
import com.library.entity.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByRazorpayOrderId(String orderId);

    List<Payment>   findByUserIdOrderByCreatedAtDesc(Long userId);

    Page<Payment>   findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<Payment>   findByStatusOrderByCreatedAtDesc(PaymentStatus status, Pageable pageable);

    Page<Payment>   findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Boolean existsByIssuedBookIdAndStatus(Long issuedBookId, PaymentStatus status);

    @Query("SELECT SUM(p.amount) FROM Payment p WHERE p.status = 'SUCCESS'")
    Double getTotalRevenue();

    @Query("SELECT COUNT(p) FROM Payment p WHERE p.status = 'SUCCESS'")
    Long countSuccessful();

    @Query("SELECT COUNT(p) FROM Payment p WHERE p.status = 'PENDING'")
    Long countPending();
}
