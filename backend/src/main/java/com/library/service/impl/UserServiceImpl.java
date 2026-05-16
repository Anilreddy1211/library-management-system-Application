package com.library.service.impl;

import com.library.dto.response.DashboardResponse;
import com.library.dto.response.IssuedBookResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.UserResponse;
import com.library.entity.User;
import com.library.entity.enums.Role;
import com.library.exception.BadRequestException;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.BookRepository;
import com.library.repository.IssuedBookRepository;
import com.library.repository.UserRepository;
import com.library.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository       userRepository;
    private final BookRepository       bookRepository;
    private final IssuedBookRepository issuedBookRepository;

    @Override
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = getUserEntityById(userId);
        Long activeIssues = issuedBookRepository.countActiveIssuesByUser(userId);
        UserResponse response = mapToResponse(user);
        response.setActiveIssuesCount(activeIssues);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> getAllUsers(String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<User> users  = StringUtils.hasText(search)
            ? userRepository.searchUsers(search, pageable)
            : userRepository.findAll(pageable);

        // Enrich each user with their active issue count
        List<UserResponse> content = users.getContent().stream()
            .map(u -> {
                UserResponse r = mapToResponse(u);
                r.setActiveIssuesCount(issuedBookRepository.countActiveIssuesByUser(u.getId()));
                return r;
            })
            .collect(Collectors.toList());

        return PagedResponse.<UserResponse>builder()
            .content(content).page(users.getNumber()).size(users.getSize())
            .totalElements(users.getTotalElements()).totalPages(users.getTotalPages())
            .last(users.isLast()).build();
    }

    @Override
    public UserResponse updateUserRole(Long userId, String role) {
        User user = getUserEntityById(userId);
        try {
            user.setRole(Role.valueOf(role.toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role: " + role + ". Valid values: ADMIN, USER");
        }
        log.info("Role updated to {} for user {}", role, user.getEmail());
        return mapToResponse(userRepository.save(user));
    }

    @Override
    public void deactivateUser(Long userId) {
        User user = getUserEntityById(userId);
        user.setActive(false);
        userRepository.save(user);
        log.info("User {} deactivated", user.getEmail());
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardResponse getDashboardData() {
        Long totalBooks     = bookRepository.countActiveBooks();
        Long availableBooks = bookRepository.countAvailableBooks();
        Long totalUsers     = userRepository.countActiveUsers();
        Long issuedBooks    = issuedBookRepository.countCurrentlyIssuedBooks();
        Long overdueBooks   = issuedBookRepository.countOverdueBooks(LocalDate.now());

        Pageable recent = PageRequest.of(0, 10);
        List<IssuedBookResponse> recentActivity = issuedBookRepository
            .findRecentActivity(recent).stream()
            .map(this::mapIssueToResponse).collect(Collectors.toList());

        List<IssuedBookResponse> overdueList = issuedBookRepository
            .findOverdueBooks(LocalDate.now()).stream()
            .map(this::mapIssueToResponse).collect(Collectors.toList());

        return DashboardResponse.builder()
            .totalBooks(totalBooks).availableBooks(availableBooks)
            .totalUsers(totalUsers).issuedBooks(issuedBooks)
            .overdueBooks(overdueBooks).recentActivity(recentActivity)
            .overdueList(overdueList).build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return mapToResponse(getUserEntityById(id));
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserEntityById(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    // ── Mappers ──────────────────────────────────────────────

    private UserResponse mapToResponse(User user) {
        return UserResponse.builder()
            .id(user.getId()).name(user.getName()).email(user.getEmail())
            .imageUrl(user.getImageUrl()).role(user.getRole())
            .active(user.getActive()).provider(user.getProvider()).createdAt(user.getCreatedAt()).build();
    }

    private IssuedBookResponse mapIssueToResponse(com.library.entity.IssuedBook ib) {
        boolean overdue = ib.isOverdue();
        long daysOverdue = overdue
            ? java.time.temporal.ChronoUnit.DAYS.between(ib.getDueDate(), LocalDate.now()) : 0;
        return IssuedBookResponse.builder()
            .id(ib.getId()).userId(ib.getUser().getId())
            .userName(ib.getUser().getName()).userEmail(ib.getUser().getEmail())
            .bookId(ib.getBook().getId()).bookTitle(ib.getBook().getTitle())
            .bookAuthor(ib.getBook().getAuthor()).issueDate(ib.getIssueDate())
            .dueDate(ib.getDueDate()).returnDate(ib.getReturnDate())
            .status(ib.getStatus()).totalFine(ib.getTotalFine())
            .finePaid(ib.getFinePaid() != null && ib.getFinePaid())
            .overdue(overdue).daysOverdue(daysOverdue)
            .createdAt(ib.getCreatedAt()).build();
    }
}
