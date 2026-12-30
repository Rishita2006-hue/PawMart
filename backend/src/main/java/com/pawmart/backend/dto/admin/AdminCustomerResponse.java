package com.pawmart.backend.dto.admin;

import com.pawmart.backend.entity.Role;

import java.math.BigDecimal;
import java.time.Instant;

public record AdminCustomerResponse(
        Long id,
        String name,
        String email,
        String phone,
        String petName,
        Role role,
        Instant createdAt,
        long orderCount,
        BigDecimal totalSpent
) {
}
