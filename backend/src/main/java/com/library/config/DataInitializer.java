package com.library.config;

import com.library.entity.User;
import com.library.entity.enums.AuthProvider;
import com.library.entity.enums.Role;
import com.library.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * DataInitializer — runs once on startup.
 * Creates a default admin account if none exists yet.
 *
 * Override via application.properties:
 *   app.admin.email=admin@yourcompany.com
 *   app.admin.password=StrongPassword123
 *   app.admin.name=Library Admin
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@library.com}")
    private String adminEmail;

    @Value("${app.admin.password:Admin@1234}")
    private String adminPassword;

    @Value("${app.admin.name:Library Admin}")
    private String adminName;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail(adminEmail)) {
            User admin = User.builder()
                .name(adminName)
                .email(adminEmail)
                .password(passwordEncoder.encode(adminPassword))
                .provider(AuthProvider.LOCAL)
                .emailVerified(true)
                .role(Role.ADMIN)
                .active(true)
                .build();

            userRepository.save(admin);
            log.info("==============================================");
            log.info("Default admin account created:");
            log.info("  Email:    {}", adminEmail);
            log.info("  Password: {}", adminPassword);
            log.info("  !! CHANGE THIS PASSWORD IN PRODUCTION !!");
            log.info("==============================================");
        } else {
            log.debug("Admin account already exists — skipping seed.");
        }
    }
}
