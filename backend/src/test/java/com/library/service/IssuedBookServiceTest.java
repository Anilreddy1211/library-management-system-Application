package com.library.service;

import com.library.dto.request.IssueBookRequest;
import com.library.dto.request.ReturnBookRequest;
import com.library.dto.response.IssuedBookResponse;
import com.library.entity.Book;
import com.library.entity.IssuedBook;
import com.library.entity.User;
import com.library.entity.enums.IssueStatus;
import com.library.exception.BadRequestException;
import com.library.exception.BookNotAvailableException;
import com.library.repository.BookRepository;
import com.library.repository.IssuedBookRepository;
import com.library.service.impl.IssuedBookServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.BDDMockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("IssuedBookService Unit Tests")
class IssuedBookServiceTest {

    @Mock IssuedBookRepository issuedBookRepository;
    @Mock BookRepository       bookRepository;
    @Mock UserService          userService;

    @InjectMocks IssuedBookServiceImpl issuedBookService;

    private User   sampleUser;
    private Book   sampleBook;
    private IssuedBook sampleIssue;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder().id(1L).name("John").email("john@example.com").build();
        sampleBook = Book.builder().id(2L).title("Clean Code").author("Robert C. Martin")
            .isbn("978-0132350884").totalCopies(3).availableCopies(2).active(true).build();

        sampleIssue = IssuedBook.builder()
            .id(10L).user(sampleUser).book(sampleBook)
            .issueDate(LocalDate.now().minusDays(3))
            .dueDate(LocalDate.now().plusDays(11))
            .status(IssueStatus.ISSUED).finePerDay(1.0)
            .build();
    }

    // ── ISSUE ────────────────────────────────────────────────

    @Test
    @DisplayName("issueBook — success when book is available")
    void issueBook_success() {
        IssueBookRequest req = new IssueBookRequest(2L, LocalDate.now().plusDays(14), null);

        given(userService.getUserEntityById(1L)).willReturn(sampleUser);
        given(bookRepository.findById(2L)).willReturn(Optional.of(sampleBook));
        given(issuedBookRepository.existsByUserIdAndBookIdAndStatus(1L, 2L, IssueStatus.ISSUED))
            .willReturn(false);
        given(issuedBookRepository.save(any(IssuedBook.class))).willReturn(sampleIssue);

        IssuedBookResponse response = issuedBookService.issueBook(1L, req);

        assertThat(response).isNotNull();
        assertThat(response.getBookId()).isEqualTo(2L);
        assertThat(response.getUserId()).isEqualTo(1L);
        assertThat(sampleBook.getAvailableCopies()).isEqualTo(1); // decremented
        then(bookRepository).should().save(sampleBook);
    }

    @Test
    @DisplayName("issueBook — throws BookNotAvailableException when no copies free")
    void issueBook_notAvailable() {
        sampleBook.setAvailableCopies(0);
        IssueBookRequest req = new IssueBookRequest(2L, LocalDate.now().plusDays(14), null);

        given(userService.getUserEntityById(1L)).willReturn(sampleUser);
        given(bookRepository.findById(2L)).willReturn(Optional.of(sampleBook));

        assertThatThrownBy(() -> issuedBookService.issueBook(1L, req))
            .isInstanceOf(BookNotAvailableException.class);

        then(bookRepository).should(never()).save(any());
    }

    @Test
    @DisplayName("issueBook — throws BadRequestException when already issued to same user")
    void issueBook_alreadyIssued() {
        IssueBookRequest req = new IssueBookRequest(2L, LocalDate.now().plusDays(14), null);

        given(userService.getUserEntityById(1L)).willReturn(sampleUser);
        given(bookRepository.findById(2L)).willReturn(Optional.of(sampleBook));
        given(issuedBookRepository.existsByUserIdAndBookIdAndStatus(1L, 2L, IssueStatus.ISSUED))
            .willReturn(true);

        assertThatThrownBy(() -> issuedBookService.issueBook(1L, req))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("already have this book");
    }

    // ── RETURN ───────────────────────────────────────────────

    @Test
    @DisplayName("returnBook — marks RETURNED and increments availableCopies")
    void returnBook_success() {
        ReturnBookRequest req = new ReturnBookRequest("Good condition");
        given(issuedBookRepository.findById(10L)).willReturn(Optional.of(sampleIssue));
        given(issuedBookRepository.save(any(IssuedBook.class))).willReturn(sampleIssue);

        IssuedBookResponse response = issuedBookService.returnBook(10L, req);

        assertThat(response.getStatus()).isEqualTo(IssueStatus.RETURNED);
        assertThat(sampleBook.getAvailableCopies()).isEqualTo(3); // incremented
        assertThat(sampleIssue.getReturnDate()).isEqualTo(LocalDate.now());
    }

    @Test
    @DisplayName("returnBook — throws BadRequestException when already returned")
    void returnBook_alreadyReturned() {
        sampleIssue.setStatus(IssueStatus.RETURNED);
        sampleIssue.setReturnDate(LocalDate.now().minusDays(1));
        given(issuedBookRepository.findById(10L)).willReturn(Optional.of(sampleIssue));

        assertThatThrownBy(() -> issuedBookService.returnBook(10L, new ReturnBookRequest()))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("already been returned");
    }

    @Test
    @DisplayName("returnBook — calculates fine correctly for overdue book")
    void returnBook_calculates_fine() {
        // Due date was 5 days ago → fine = 5 × ₹1 = ₹5
        sampleIssue.setDueDate(LocalDate.now().minusDays(5));
        sampleIssue.setStatus(IssueStatus.OVERDUE);
        given(issuedBookRepository.findById(10L)).willReturn(Optional.of(sampleIssue));
        given(issuedBookRepository.save(any(IssuedBook.class))).willReturn(sampleIssue);

        issuedBookService.returnBook(10L, new ReturnBookRequest());

        assertThat(sampleIssue.getTotalFine()).isGreaterThanOrEqualTo(5.0);
    }
}
