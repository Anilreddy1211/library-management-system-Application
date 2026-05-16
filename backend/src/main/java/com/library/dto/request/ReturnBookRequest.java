package com.library.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for returning or reporting a book as lost.
 *
 * action = RETURN (default)
 * action = LOST
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReturnBookRequest {

    private String remarks;

    private String action = "RETURN";

    // Custom constructor for remarks only
    public ReturnBookRequest(String remarks) {
        this.remarks = remarks;
        this.action = "RETURN";
    }
}