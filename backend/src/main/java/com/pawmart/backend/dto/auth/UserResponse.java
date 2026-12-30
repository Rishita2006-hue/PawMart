package com.pawmart.backend.dto.auth;

import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;

import java.time.Instant;

public record UserResponse(
        Long id,
        String name,
        String email,
        String phone,
        String petName,
        Role role,
        Instant createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getPetName(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
