package com.library.service;

import com.library.dto.request.BookRequest;
import com.library.dto.response.BookResponse;
import com.library.dto.response.PagedResponse;
import java.util.List;

public interface BookService {
    BookResponse createBook(BookRequest request);
    BookResponse updateBook(Long id, BookRequest request);
    void deleteBook(Long id);
    BookResponse getBookById(Long id);
    PagedResponse<BookResponse> getAllBooks(int page, int size, String sortBy, String sortDir);
    PagedResponse<BookResponse> searchBooks(String search, String category, int page, int size);
    PagedResponse<BookResponse> getAvailableBooks(int page, int size);
    List<String> getAllCategories();
}
