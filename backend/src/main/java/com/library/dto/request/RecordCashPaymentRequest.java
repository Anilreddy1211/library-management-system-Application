package com.library.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class RecordCashPaymentRequest {

    @NotNull(message = "Issued book ID is required")
    private Long issuedBookId;

    private String notes;
}
