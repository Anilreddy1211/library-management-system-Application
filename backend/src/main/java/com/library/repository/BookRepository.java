package com.library.repository;

import com.library.entity.Book;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Book entity - supports full-text search and filtering
 */
@Repository
public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {

    Optional<Book> findByIsbn(String isbn);

    Boolean existsByIsbn(String isbn);

    Page<Book> findByActiveTrue(Pageable pageable);

    Page<Book> findByCategoryAndActiveTrue(String category, Pageable pageable);

    // Full-text search across title, author, isbn, category
    @Query("SELECT b FROM Book b WHERE b.active = true AND " +
           "(LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.author) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.isbn) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.category) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Book> searchBooks(@Param("search") String search, Pageable pageable);

    // Search with category filter
    @Query("SELECT b FROM Book b WHERE b.active = true AND b.category = :category AND " +
           "(LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.author) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Book> searchBooksByCategory(@Param("search") String search,
                                     @Param("category") String category,
                                     Pageable pageable);

    // Get available books only
    @Query("SELECT b FROM Book b WHERE b.active = true AND b.availableCopies > 0")
    Page<Book> findAvailableBooks(Pageable pageable);

    // Distinct categories for filter dropdown
    @Query("SELECT DISTINCT b.category FROM Book b WHERE b.active = true ORDER BY b.category")
    List<String> findAllCategories();

    @Query("SELECT COUNT(b) FROM Book b WHERE b.active = true")
    Long countActiveBooks();

    @Query("SELECT COUNT(b) FROM Book b WHERE b.active = true AND b.availableCopies > 0")
    Long countAvailableBooks();
}
