package com.library.controller;

import com.library.dto.request.ChangePasswordRequest;
import com.library.dto.request.LoginRequest;
import com.library.dto.request.RegisterRequest;
import com.library.dto.response.ApiResponse;
import com.library.dto.response.AuthResponse;
import com.library.dto.response.UserResponse;
import com.library.entity.User;
import com.library.entity.enums.AuthProvider;
import com.library.entity.enums.Role;
import com.library.exception.BadRequestException;
import com.library.service.impl.EmailNotificationService;
import com.library.exception.ResourceNotFoundException;
import com.library.repository.UserRepository;
import com.library.security.JwtTokenProvider;
import com.library.security.UserPrincipal;
import com.library.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * AuthController — email/password login, register, guest login, change password, /me.
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository        userRepository;
    private final PasswordEncoder       passwordEncoder;
    private final JwtTokenProvider      tokenProvider;
    private final UserService           userService;
    private final EmailNotificationService emailService;

    /** POST /auth/login — email + password → JWT */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        log.info("Login attempt for: {}", request.getEmail());
        Authentication auth = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        SecurityContextHolder.getContext().setAuthentication(auth);
        String jwt = tokenProvider.generateToken(auth);
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.success("Login successful",
            buildAuthResponse(jwt, principal.getId())));
    }

    /** POST /auth/register — create account → JWT */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        log.info("Registration for: {}", request.getEmail());
        if (userRepository.existsByEmail(request.getEmail()))
            throw new BadRequestException("An account with this email already exists.");

        User user = userRepository.save(User.builder()
            .name(request.getName()).email(request.getEmail())
            .password(passwordEncoder.encode(request.getPassword()))
            .provider(AuthProvider.LOCAL).emailVerified(false)
            .role(Role.USER).active(true).build());

        Authentication auth = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        SecurityContextHolder.getContext().setAuthentication(auth);
        String jwt = tokenProvider.generateToken(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success("Registration successful! Welcome to LibraryMS.",
                buildAuthResponse(jwt, user.getId())));
    }

    /**
     * POST /auth/guest — creates a temporary guest account and returns a JWT.
     *
     * Guest accounts:
     *  - Role: USER (read-only browsing; cannot issue books)
     *  - Email: guest_<uuid>@guest.library.com  (internal, never shown)
     *  - Name: "Guest User"
     *  - emailVerified: false
     *  - Marked with a special GUEST provider so we can identify them
     *
     * Guests CAN: browse books, search, view details.
     * Guests CANNOT: issue books, access My Issues, Profile, or Payment pages.
     */
    @PostMapping("/guest")
    public ResponseEntity<ApiResponse<AuthResponse>> guestLogin() {
        String guestId    = UUID.randomUUID().toString().substring(0, 8);
        String guestEmail = "guest_" + guestId + "@guest.library.com";
        String guestPass  = UUID.randomUUID().toString();

        User guest = userRepository.save(User.builder()
            .name("Guest User")
            .email(guestEmail)
            .password(passwordEncoder.encode(guestPass))
            .provider(AuthProvider.GUEST)
            .emailVerified(false)
            .role(Role.GUEST)
            .active(true)
            .build());

        // Auto-authenticate
        Authentication auth = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(guestEmail, guestPass));
        SecurityContextHolder.getContext().setAuthentication(auth);
        String jwt = tokenProvider.generateToken(auth);

        log.info("Guest session created: {}", guestEmail);
        return ResponseEntity.ok(ApiResponse.success(
            "Welcome! You are browsing as a guest.", buildAuthResponse(jwt, guest.getId())));
    }

    /** PUT /auth/change-password — LOCAL accounts only */
    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        User user = userRepository.findById(principal.getId())
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));
        if (user.getProvider() != AuthProvider.LOCAL)
            throw new BadRequestException("Password change only available for email accounts.");
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword()))
            throw new BadRequestException("Current password is incorrect.");
        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword()))
            throw new BadRequestException("New password must differ from the current password.");
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        log.info("Password changed for: {}", user.getEmail());
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully.", null));
    }

    /** GET /auth/me */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success("User fetched",
            userService.getCurrentUser(principal.getId())));
    }

    private AuthResponse buildAuthResponse(String jwt, Long userId) {
        UserResponse user = userService.getCurrentUser(userId);
        return AuthResponse.builder().accessToken(jwt).tokenType("Bearer").user(user).build();
    }
}
