package com.library.dto.response;

import com.library.entity.enums.AuthProvider;
import com.library.entity.enums.Role;
import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class UserResponse {
    private Long id;
    private String name;
    private String email;
    private String imageUrl;
    private Role role;
    private AuthProvider provider;
    private Boolean active;
    private LocalDateTime createdAt;
    private Long activeIssuesCount;
}
