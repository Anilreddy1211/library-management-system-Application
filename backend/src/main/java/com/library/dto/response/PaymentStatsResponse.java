package com.library.dto.response;

import lombok.*;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class PaymentStatsResponse {
    private Double totalRevenue;
    private Long   successfulPayments;
    private Long   pendingPayments;
    private Long   totalPayments;
}
