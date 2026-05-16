package com.library.repository;

import com.library.entity.IssuedBook;
import com.library.entity.enums.IssueStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface IssuedBookRepository extends JpaRepository<IssuedBook, Long> {

    Page<IssuedBook> findByUserId(Long userId, Pageable pageable);

    Page<IssuedBook> findByUserIdAndStatus(Long userId, IssueStatus status, Pageable pageable);

    Boolean existsByUserIdAndBookIdAndStatus(Long userId, Long bookId, IssueStatus status);

    @Query("SELECT ib FROM IssuedBook ib JOIN FETCH ib.user JOIN FETCH ib.book ORDER BY ib.createdAt DESC")
    Page<IssuedBook> findAllWithDetails(Pageable pageable);

    Page<IssuedBook> findByStatus(IssueStatus status, Pageable pageable);

    @Query("SELECT ib FROM IssuedBook ib WHERE ib.status IN ('ISSUED','OVERDUE') AND ib.dueDate < :today")
    List<IssuedBook> findOverdueBooks(@Param("today") LocalDate today);

    @Query("SELECT ib FROM IssuedBook ib WHERE ib.status = 'ISSUED' AND ib.dueDate BETWEEN :from AND :to")
    List<IssuedBook> findBooksDueSoon(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
        SELECT ib FROM IssuedBook ib
        WHERE ib.finePaid = false
        AND ib.totalFine > 0
        AND ib.status IN ('OVERDUE','LOST','RETURNED','PAID')
        ORDER BY ib.dueDate ASC
    """)
    List<IssuedBook> findAllUnpaidFines();

    @Query("""
        SELECT ib FROM IssuedBook ib
        WHERE ib.user.id = :userId
        AND ib.finePaid = false
        AND ib.totalFine > 0
        AND ib.status IN ('OVERDUE','LOST','RETURNED','PAID')
        ORDER BY ib.dueDate ASC
    """)
    List<IssuedBook> findUnpaidFinesByUser(@Param("userId") Long userId);

    @Query("SELECT COUNT(ib) FROM IssuedBook ib WHERE ib.status IN ('ISSUED','OVERDUE')")
    Long countActiveIssues();

    @Query("SELECT COUNT(ib) FROM IssuedBook ib WHERE ib.status = 'OVERDUE'")
    Long countOverdue();

    @Query("SELECT SUM(ib.totalFine) FROM IssuedBook ib WHERE ib.finePaid = false AND ib.totalFine > 0")
    Double sumUnpaidFines();

    @Query("SELECT COUNT(ib) FROM IssuedBook ib WHERE ib.status = 'ISSUED'")
    Long countCurrentlyIssuedBooks();

    @Query("SELECT COUNT(ib) FROM IssuedBook ib WHERE ib.status IN ('ISSUED','OVERDUE') AND ib.dueDate < :today")
    Long countOverdueBooks(@Param("today") LocalDate today);

    @Query("SELECT ib FROM IssuedBook ib ORDER BY ib.createdAt DESC")
    List<IssuedBook> findRecentActivity(Pageable pageable);

    @Query("""
        SELECT COUNT(ib)
        FROM IssuedBook ib
        WHERE ib.user.id = :userId
        AND ib.status IN ('ISSUED','OVERDUE')
    """)
    Long countActiveIssuesByUser(@Param("userId") Long userId);
}