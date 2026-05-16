package com.library.service.impl;

import com.library.dto.request.BookRequest;
import com.library.dto.response.BookResponse;
import com.library.dto.response.PagedResponse;
import com.library.entity.Book;
import com.library.exception.BadRequestException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.BookRepository;
import com.library.service.BookService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * Book Service Implementation
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BookServiceImpl implements BookService {

    private final BookRepository bookRepository;

    // =====================================================
    // CREATE BOOK
    // =====================================================
    @Override
    public BookResponse createBook(BookRequest request) {

        if (bookRepository.existsByIsbn(request.getIsbn())) {
            throw new BadRequestException(
                    "Book already exists with ISBN : " + request.getIsbn()
            );
        }

        Book book = Book.builder()
                .title(request.getTitle())
                .author(request.getAuthor())
                .isbn(request.getIsbn())
                .category(request.getCategory())
                .description(request.getDescription())
                .publisher(request.getPublisher())
                .publishedDate(request.getPublishedDate())
                .coverImageUrl(request.getCoverImageUrl())
                .totalCopies(request.getTotalCopies())
                .availableCopies(request.getTotalCopies())
                .price(request.getPrice())
                .active(true)
                .build();

        Book savedBook = bookRepository.save(book);

        log.info("Book created successfully : {}", savedBook.getTitle());

        return mapToResponse(savedBook);
    }

    // =====================================================
    // UPDATE BOOK
    // =====================================================
    @Override
    public BookResponse updateBook(Long id, BookRequest request) {

        Book book = getBookEntity(id);

        if (!book.getIsbn().equals(request.getIsbn())
                && bookRepository.existsByIsbn(request.getIsbn())) {

            throw new BadRequestException(
                    "Another book already exists with ISBN : " + request.getIsbn()
            );
        }

        int difference = request.getTotalCopies() - book.getTotalCopies();
        int newAvailableCopies = book.getAvailableCopies() + difference;

        if (newAvailableCopies < 0) {
            newAvailableCopies = 0;
        }

        book.setTitle(request.getTitle());
        book.setAuthor(request.getAuthor());
        book.setIsbn(request.getIsbn());
        book.setCategory(request.getCategory());
        book.setDescription(request.getDescription());
        book.setPublisher(request.getPublisher());
        book.setPublishedDate(request.getPublishedDate());
        book.setCoverImageUrl(request.getCoverImageUrl());
        book.setTotalCopies(request.getTotalCopies());
        book.setAvailableCopies(newAvailableCopies);
        book.setPrice(request.getPrice());

        Book updatedBook = bookRepository.save(book);

        log.info("Book updated successfully : ID {}", id);

        return mapToResponse(updatedBook);
    }

    // =====================================================
    // GET BOOK BY ID
    // =====================================================
    @Override
    @Transactional(readOnly = true)
    public BookResponse getBookById(Long id) {
        return mapToResponse(getBookEntity(id));
    }

    // =====================================================
    // DELETE BOOK (SOFT DELETE)
    // =====================================================
    @Override
    public void deleteBook(Long id) {

        Book book = getBookEntity(id);

        book.setActive(false);

        bookRepository.save(book);

        log.info("Book deleted successfully : ID {}", id);
    }

    // =====================================================
    // PAGINATION + SORTING
    // =====================================================
    @Override
    @Transactional(readOnly = true)
    public PagedResponse<BookResponse> getAllBooks(
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {

        Pageable pageable = createPageable(page, size, sortBy, sortDir);

        Page<Book> books = bookRepository.findByActiveTrue(pageable);

        return buildPagedResponse(books);
    }

    // =====================================================
    // SEARCH BOOKS
    // =====================================================
    @Override
    @Transactional(readOnly = true)
    public PagedResponse<BookResponse> searchBooks(
            String search,
            String category,
            int page,
            int size
    ) {

        Pageable pageable = PageRequest.of(page, size);

        boolean hasSearch = StringUtils.hasText(search);
        boolean hasCategory = StringUtils.hasText(category);

        Page<Book> books;

        if (hasSearch && hasCategory) {
            books = bookRepository.searchBooksByCategory(search, category, pageable);

        } else if (hasSearch) {
            books = bookRepository.searchBooks(search, pageable);

        } else if (hasCategory) {
            books = bookRepository.findByCategoryAndActiveTrue(category, pageable);

        } else {
            books = bookRepository.findByActiveTrue(pageable);
        }

        return buildPagedResponse(books);
    }

    // =====================================================
    // AVAILABLE BOOKS
    // =====================================================
    @Override
    @Transactional(readOnly = true)
    public PagedResponse<BookResponse> getAvailableBooks(
            int page,
            int size
    ) {

        Pageable pageable = PageRequest.of(page, size);

        Page<Book> books = bookRepository.findAvailableBooks(pageable);

        return buildPagedResponse(books);
    }

    // =====================================================
    // CATEGORY LIST
    // =====================================================
    @Override
    @Transactional(readOnly = true)
    public List<String> getAllCategories() {
        return bookRepository.findAllCategories();
    }

    // =====================================================
    // PRIVATE METHODS
    // =====================================================

    private Book getBookEntity(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Book", "id", id));
    }

    private Pageable createPageable(
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {

        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();

        return PageRequest.of(page, size, sort);
    }

    private PagedResponse<BookResponse> buildPagedResponse(Page<Book> pageData) {

        List<BookResponse> content = pageData.getContent()
                .stream()
                .map(this::mapToResponse)
                .toList();

        return new PagedResponse<>(
                content,
                pageData.getNumber(),
                pageData.getSize(),
                pageData.getTotalElements(),
                pageData.getTotalPages(),
                pageData.isLast()
        );
    }

    private BookResponse mapToResponse(Book book) {

        return BookResponse.builder()
                .id(book.getId())
                .title(book.getTitle())
                .author(book.getAuthor())
                .isbn(book.getIsbn())
                .category(book.getCategory())
                .description(book.getDescription())
                .publisher(book.getPublisher())
                .publishedDate(book.getPublishedDate())
                .coverImageUrl(book.getCoverImageUrl())
                .totalCopies(book.getTotalCopies())
                .availableCopies(book.getAvailableCopies())
                .price(book.getPrice())
                .available(book.isAvailable())
                .createdAt(book.getCreatedAt())
                .updatedAt(book.getUpdatedAt())
                .build();
    }
}