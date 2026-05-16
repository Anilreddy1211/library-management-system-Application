package com.library.repository;

import com.library.entity.User;
import com.library.entity.enums.AuthProvider;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Repository for User entity - data access layer
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByProviderAndProviderId(AuthProvider provider, String providerId);

    Boolean existsByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.active = true AND " +
           "(LOWER(u.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<User> searchUsers(@Param("search") String search, Pageable pageable);

    @Query("SELECT COUNT(u) FROM User u WHERE u.active = true")
    Long countActiveUsers();

    /** Remove expired guest accounts — called by GuestCleanupScheduler */
    @org.springframework.data.jpa.repository.Modifying
    @Query("DELETE FROM User u WHERE u.provider = :provider AND u.createdAt < :cutoff")
    long deleteOldGuestAccounts(@org.springframework.data.repository.query.Param("provider") com.library.entity.enums.AuthProvider provider,
                                @org.springframework.data.repository.query.Param("cutoff") LocalDateTime cutoff);
}
