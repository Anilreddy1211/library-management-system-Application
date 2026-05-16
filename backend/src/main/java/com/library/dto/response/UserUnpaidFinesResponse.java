package com.library.dto.response;

import lombok.*;
import java.util.List;

/**
 * Aggregated unpaid fines for a single user.
 * Returned by GET /fines/unpaid and GET /fines/unpaid/user/{userId}
 */
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class UserUnpaidFinesResponse {

    private Long                     userId;
    private String                   userName;
    private String                   userEmail;

    /** Each unpaid issued-book with its fine breakdown */
    private List<FineBreakdownResponse> unpaidFines;

    private Double                   totalOverdueFine;
    private Double                   totalLostFine;
    private Double                   grandTotal;
    private Integer                  count;
}
