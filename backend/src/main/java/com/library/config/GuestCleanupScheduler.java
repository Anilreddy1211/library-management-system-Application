package com.library.config;

import com.library.entity.enums.AuthProvider;
import com.library.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * GuestCleanupScheduler — removes guest accounts older than 24 hours.
 *
 * Guest accounts are temporary by design. This job runs every night at 2 AM
 * to delete stale guest records and keep the users table clean.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class GuestCleanupScheduler {

    private final UserRepository userRepository;

    /**
     * Delete all GUEST-provider accounts created more than 24 hours ago.
     * Runs at 2:00 AM every day.
     */
    @Scheduled(cron = "0 0 2 * * *")
    @Transactional
    public void cleanupOldGuestAccounts() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        try {
            long deleted = userRepository.deleteOldGuestAccounts(AuthProvider.GUEST, cutoff);
            if (deleted > 0) {
                log.info("Guest cleanup: removed {} expired guest accounts", deleted);
            } else {
                log.debug("Guest cleanup: no expired guest accounts found");
            }
        } catch (Exception e) {
            log.error("Guest cleanup failed: {}", e.getMessage());
        }
    }
}
