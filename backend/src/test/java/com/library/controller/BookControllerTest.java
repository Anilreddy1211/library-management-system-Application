package com.library.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.library.dto.request.BookRequest;
import com.library.dto.response.ApiResponse;
import com.library.dto.response.BookResponse;
import com.library.dto.response.PagedResponse;
import com.library.service.BookService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.BDDMockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(BookController.class)
@DisplayName("BookController Integration Tests")
class BookControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @MockBean  BookService bookService;

    private BookResponse sampleBookResponse() {
        BookResponse r = new BookResponse();
        r.setId(1L); r.setTitle("Clean Code"); r.setAuthor("Robert C. Martin");
        r.setIsbn("978-0132350884"); r.setCategory("Programming");
        r.setTotalCopies(3); r.setAvailableCopies(2); r.setAvailable(true);
        r.setPrice(new BigDecimal("35.99"));
        return r;
    }

    @Test
    @WithMockUser
    @DisplayName("GET /books — returns paginated book list")
    void getAllBooks_returnsPagedResponse() throws Exception {
        PagedResponse<BookResponse> paged = PagedResponse.<BookResponse>builder()
            .content(List.of(sampleBookResponse())).page(0).size(10)
            .totalElements(1).totalPages(1).last(true).build();
        given(bookService.getAllBooks(0, 10, "createdAt", "desc")).willReturn(paged);

        mockMvc.perform(get("/books")
                .param("page", "0").param("size", "10"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data.content[0].title").value("Clean Code"))
            .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    @WithMockUser
    @DisplayName("GET /books/{id} — returns single book")
    void getBookById_found() throws Exception {
        given(bookService.getBookById(1L)).willReturn(sampleBookResponse());

        mockMvc.perform(get("/books/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.title").value("Clean Code"))
            .andExpect(jsonPath("$.data.available").value(true));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("POST /books — admin creates book successfully")
    void createBook_admin_success() throws Exception {
        BookRequest req = new BookRequest();
        req.setTitle("Clean Code"); req.setAuthor("Robert C. Martin");
        req.setIsbn("978-0132350884"); req.setCategory("Programming");
        req.setTotalCopies(3); req.setPrice(new BigDecimal("35.99"));

        given(bookService.createBook(any(BookRequest.class))).willReturn(sampleBookResponse());

        mockMvc.perform(post("/books").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data.isbn").value("978-0132350884"));
    }

    @Test
    @WithMockUser(roles = "USER")
    @DisplayName("POST /books — user gets 403 Forbidden")
    void createBook_user_forbidden() throws Exception {
        BookRequest req = new BookRequest();
        req.setTitle("Test"); req.setAuthor("Author"); req.setIsbn("1234567890");
        req.setCategory("Fiction"); req.setTotalCopies(1);

        mockMvc.perform(post("/books").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("POST /books — returns 400 with validation errors for blank title")
    void createBook_validationFails() throws Exception {
        BookRequest invalid = new BookRequest(); // all fields blank

        mockMvc.perform(post("/books").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalid)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.data.title").exists())
            .andExpect(jsonPath("$.data.isbn").exists());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("DELETE /books/{id} — soft deletes book")
    void deleteBook_admin() throws Exception {
        willDoNothing().given(bookService).deleteBook(1L);

        mockMvc.perform(delete("/books/1").with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @WithMockUser
    @DisplayName("GET /books/categories — returns category list")
    void getCategories() throws Exception {
        given(bookService.getAllCategories()).willReturn(List.of("Fiction", "Programming", "History"));

        mockMvc.perform(get("/books/categories"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data[0]").value("Fiction"))
            .andExpect(jsonPath("$.data.length()").value(3));
    }
}
