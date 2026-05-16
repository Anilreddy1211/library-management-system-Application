package com.library.dto.response;

import com.library.entity.enums.ReservationStatus;
import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class ReservationResponse {
    private Long               id;
    private Long               userId;
    private String             userName;
    private Long               bookId;
    private String             bookTitle;
    private String             bookAuthor;
    private String             bookIsbn;
    private ReservationStatus  status;
    private Integer            queuePosition;
    private Long               totalInQueue;
    private LocalDateTime      notifiedAt;
    private LocalDateTime      expiresAt;
    private LocalDateTime      createdAt;
}
