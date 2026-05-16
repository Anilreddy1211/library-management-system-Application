package com.library.dto.response;

import lombok.*;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class RazorpayOrderResponse {
    private String razorpayOrderId;   // rzp_order_xxx
    private Double amount;             // amount in INR
    private String currency;           // INR
    private String keyId;              // Razorpay public key for frontend checkout
    private String bookTitle;
    private String userName;
    private String userEmail;
    private Long   paymentId;          // our internal Payment record ID
}
