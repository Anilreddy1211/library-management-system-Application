package com.library.service;

import com.library.dto.request.BookRequest;
import com.library.dto.response.BookResponse;
import com.library.dto.response.PagedResponse;
import com.library.entity.Book;
import com.library.exception.BadRequestException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.BookRepository;
import com.library.service.impl.BookServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.BDDMockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("BookService Unit Tests")
class BookServiceTest {

    @Mock  BookRepository bookRepository;
    @InjectMocks BookServiceImpl bookService;

    private Book sampleBook;
    private BookRequest sampleRequest;

    @BeforeEach
    void setUp() {
        sampleBook = Book.builder()
            .id(1L).title("Clean Code").author("Robert C. Martin")
            .isbn("978-0132350884").category("Programming")
            .totalCopies(3).availableCopies(3)
            .price(new BigDecimal("35.99")).active(true)
            .build();

        sampleRequest = new BookRequest();
        sampleRequest.setTitle("Clean Code");
        sampleRequest.setAuthor("Robert C. Martin");
        sampleRequest.setIsbn("978-0132350884");
        sampleRequest.setCategory("Programming");
        sampleRequest.setTotalCopies(3);
        sampleRequest.setPrice(new BigDecimal("35.99"));
    }

    // ── CREATE ────────────────────────────────────────────────

    @Test
    @DisplayName("createBook — success when ISBN is unique")
    void createBook_success() {
        given(bookRepository.existsByIsbn(anyString())).willReturn(false);
        given(bookRepository.save(any(Book.class))).willReturn(sampleBook);

        BookResponse response = bookService.createBook(sampleRequest);

        assertThat(response).isNotNull();
        assertThat(response.getTitle()).isEqualTo("Clean Code");
        assertThat(response.getIsbn()).isEqualTo("978-0132350884");
        assertThat(response.getAvailableCopies()).isEqualTo(3);
        then(bookRepository).should().save(any(Book.class));
    }

    @Test
    @DisplayName("createBook — throws BadRequestException for duplicate ISBN")
    void createBook_duplicateIsbn_throws() {
        given(bookRepository.existsByIsbn("978-0132350884")).willReturn(true);

        assertThatThrownBy(() -> bookService.createBook(sampleRequest))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("978-0132350884");

        then(bookRepository).should(never()).save(any());
    }

    // ── READ ──────────────────────────────────────────────────

    @Test
    @DisplayName("getBookById — returns book when found")
    void getBookById_found() {
        given(bookRepository.findById(1L)).willReturn(Optional.of(sampleBook));

        BookResponse response = bookService.getBookById(1L);

        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getTitle()).isEqualTo("Clean Code");
    }

    @Test
    @DisplayName("getBookById — throws ResourceNotFoundException when not found")
    void getBookById_notFound() {
        given(bookRepository.findById(999L)).willReturn(Optional.empty());

        assertThatThrownBy(() -> bookService.getBookById(999L))
            .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("getAllBooks — returns paginated response")
    void getAllBooks_paginated() {
        Page<Book> page = new PageImpl<>(List.of(sampleBook),
            PageRequest.of(0, 10, Sort.by("createdAt").descending()), 1);
        given(bookRepository.findByActiveTrue(any(Pageable.class))).willReturn(page);

        PagedResponse<BookResponse> response = bookService.getAllBooks(0, 10, "createdAt", "desc");

        assertThat(response.getContent()).hasSize(1);
        assertThat(response.getTotalElements()).isEqualTo(1);
        assertThat(response.getPage()).isEqualTo(0);
    }

    // ── UPDATE ────────────────────────────────────────────────

    @Test
    @DisplayName("updateBook — adjusts availableCopies when totalCopies increases")
    void updateBook_increaseCopies() {
        sampleBook.setTotalCopies(3);
        sampleBook.setAvailableCopies(2); // 1 currently issued

        BookRequest updateReq = new BookRequest();
        updateReq.setTitle("Clean Code"); updateReq.setAuthor("Robert C. Martin");
        updateReq.setIsbn("978-0132350884"); updateReq.setCategory("Programming");
        updateReq.setTotalCopies(5); // +2

        given(bookRepository.findById(1L)).willReturn(Optional.of(sampleBook));
        given(bookRepository.existsByIsbn(anyString())).willReturn(false);
        given(bookRepository.save(any(Book.class))).willAnswer(inv -> inv.getArgument(0));

        BookResponse response = bookService.updateBook(1L, updateReq);

        // availableCopies should increase by 2: 2 + (5-3) = 4
        assertThat(response.getAvailableCopies()).isEqualTo(4);
        assertThat(response.getTotalCopies()).isEqualTo(5);
    }

    // ── DELETE ────────────────────────────────────────────────

    @Test
    @DisplayName("deleteBook — soft deletes by setting active=false")
    void deleteBook_softDelete() {
        given(bookRepository.findById(1L)).willReturn(Optional.of(sampleBook));
        given(bookRepository.save(any(Book.class))).willReturn(sampleBook);

        bookService.deleteBook(1L);

        assertThat(sampleBook.getActive()).isFalse();
        then(bookRepository).should().save(sampleBook);
    }

    // ── CATEGORIES ────────────────────────────────────────────

    @Test
    @DisplayName("getAllCategories — returns distinct category list")
    void getAllCategories() {
        given(bookRepository.findAllCategories())
            .willReturn(List.of("Business", "Fiction", "Programming"));

        List<String> categories = bookService.getAllCategories();

        assertThat(categories).containsExactly("Business", "Fiction", "Programming");
    }
}
