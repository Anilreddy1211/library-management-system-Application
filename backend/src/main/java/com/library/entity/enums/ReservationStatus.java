package com.library.entity.enums;

public enum ReservationStatus {
    PENDING,    // Book unavailable, user is in queue
    NOTIFIED,   // Book available, user notified
    FULFILLED,  // User issued the book
    CANCELLED,  // Cancelled by user or expired
    EXPIRED     // Auto-expired after 48 hours of notification
}
