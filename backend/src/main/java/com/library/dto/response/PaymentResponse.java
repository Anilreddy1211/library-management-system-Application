package com.library.dto.response;

import com.library.entity.enums.PaymentMethod;
import com.library.entity.enums.PaymentStatus;
import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class PaymentResponse {
    private Long          id;
    private Long          userId;
    private String        userName;
    private String        userEmail;
    private Long          issuedBookId;
    private String        bookTitle;
    private String        bookAuthor;
    private Double        amount;
    private PaymentStatus status;
    private PaymentMethod method;
    private String        razorpayOrderId;
    private String        razorpayPaymentId;
    private String        notes;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
}
