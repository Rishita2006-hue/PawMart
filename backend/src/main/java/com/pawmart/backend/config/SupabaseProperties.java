package com.pawmart.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.supabase")
public record SupabaseProperties(
        String url,
        String jwtSecret,
        String expectedAudience
) {
    public boolean isConfigured() {
        boolean hasUrl = url != null && !url.isBlank();
        boolean hasSecret = jwtSecret != null && !jwtSecret.isBlank();
        return hasUrl || hasSecret;
    }

    public String normalizedIssuer() {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim().replaceAll("/+$", "");
        return trimmed + "/auth/v1";
    }
}
