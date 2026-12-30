package com.pawmart.backend.security;

public record VerifiedSupabaseUser(
        String sub,
        String email,
        String fullName,
        boolean emailVerified
) {
}
