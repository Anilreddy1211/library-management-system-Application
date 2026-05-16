package com.library.dto.response;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class BookResponse {
    private Long id;
    private String title;
    private String author;
    private String isbn;
    private String category;
    private String description;
    private String publisher;
    private LocalDate publishedDate;
    private String coverImageUrl;
    private Integer totalCopies;
    private Integer availableCopies;
    private BigDecimal price;
    private Boolean active;
    private Boolean available;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
