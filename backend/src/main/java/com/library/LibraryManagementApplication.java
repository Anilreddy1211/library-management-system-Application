package com.library;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Library Management System — Spring Boot entry point.
 *
 * @ConfigurationPropertiesScan scans for @ConfigurationProperties beans
 *                              (AppProperties)
 * @EnableScheduling enables the midnight cron job for overdue book detection
 *                   JPA Auditing is enabled via AuditConfig to avoid
 *                   duplicate-bean issues
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
@EnableAsync
public class LibraryManagementApplication {

    public static void main(String[] args) {
        SpringApplication.run(LibraryManagementApplication.class, args);
    }
}
