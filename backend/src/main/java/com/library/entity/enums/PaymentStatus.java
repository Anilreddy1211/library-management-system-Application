package com.library.entity.enums;

public enum PaymentStatus {
    PENDING,    // Order created, awaiting payment
    SUCCESS,    // Payment confirmed
    FAILED,     // Payment failed
    REFUNDED    // Payment reversed by admin
}
