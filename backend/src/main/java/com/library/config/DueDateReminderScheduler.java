package com.library.config;

import com.library.entity.IssuedBook;
import com.library.repository.IssuedBookRepository;
import com.library.service.impl.EmailNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * DueDateReminderScheduler — sends reminder emails for books due in 1 or 3 days.
 * Runs daily at 9:00 AM.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DueDateReminderScheduler {

    private final IssuedBookRepository   issuedBookRepository;
    private final EmailNotificationService emailService;

    @Scheduled(cron = "0 0 9 * * *")
    @Transactional(readOnly = true)
    public void sendDueDateReminders() {
        LocalDate today = LocalDate.now();

        // Remind for books due in exactly 3 days
        List<IssuedBook> dueSoon = issuedBookRepository
            .findBooksDueSoon(today, today.plusDays(3));

        int sent = 0;
        for (IssuedBook ib : dueSoon) {
            long daysLeft = ChronoUnit.DAYS.between(today, ib.getDueDate());
            if (daysLeft == 1 || daysLeft == 3) {
                emailService.sendDueDateReminderEmail(ib, daysLeft);
                sent++;
            }
        }
        log.info("Due-date reminders sent: {}", sent);
    }
}
