package com.pawmart.backend.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters")
        String name,

        @Size(max = 25, message = "Phone number is too long")
        String phone,

        @Size(max = 120, message = "Pet name cannot exceed 120 characters")
        String petName
) {
}
