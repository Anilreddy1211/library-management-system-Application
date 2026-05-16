package com.library.service;

import com.library.dto.response.DashboardResponse;
import com.library.dto.response.PagedResponse;
import com.library.dto.response.UserResponse;
import com.library.entity.User;

public interface UserService {
    UserResponse getCurrentUser(Long userId);
    PagedResponse<UserResponse> getAllUsers(String search, int page, int size);
    UserResponse updateUserRole(Long userId, String role);
    void deactivateUser(Long userId);
    DashboardResponse getDashboardData();
    UserResponse getUserById(Long id);
    User getUserEntityById(Long id);
}
