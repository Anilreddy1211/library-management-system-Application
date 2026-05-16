package com.library.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class CreatePaymentOrderRequest {

    @NotNull(message = "Issued book ID is required")
    private Long issuedBookId;
}
