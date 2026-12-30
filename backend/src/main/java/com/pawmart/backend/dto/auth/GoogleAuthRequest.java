package com.pawmart.backend.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record GoogleAuthRequest(
        @NotBlank(message = "Supabase access token is required")
        String accessToken
) {
}
