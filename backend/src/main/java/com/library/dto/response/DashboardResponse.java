package com.library.dto.response;

import lombok.*;
import java.util.List;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class DashboardResponse {
    private Long totalBooks;
    private Long availableBooks;
    private Long totalUsers;
    private Long issuedBooks;
    private Long overdueBooks;
    private List<IssuedBookResponse> recentActivity;
    private List<IssuedBookResponse> overdueList;
}
