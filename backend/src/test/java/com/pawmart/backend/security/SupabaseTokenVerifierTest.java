package com.pawmart.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pawmart.backend.config.SupabaseProperties;
import com.pawmart.backend.exception.UnauthorizedException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SupabaseTokenVerifierTest {

    private static final String SUPABASE_URL = "https://example-project.supabase.co";
    private static final String ISSUER = SUPABASE_URL + "/auth/v1";
    private static final String TEST_SECRET = "ephemeral-unit-test-signing-key-at-least-32-bytes";

    private SecretKey signingKey;
    private SupabaseTokenVerifier verifier;

    @BeforeEach
    void setUp() {
        signingKey = Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8));
        SupabaseProperties props = new SupabaseProperties(SUPABASE_URL, TEST_SECRET, "authenticated");
        verifier = new SupabaseTokenVerifier(props, new ObjectMapper());
    }

    @Test
    void acceptsValidTokenWithExpectedAudienceAndVerifiedEmail() {
        String token = buildToken("authenticated", ISSUER, true);

        VerifiedSupabaseUser user = verifier.verify(token);

        assertThat(user.email()).isEqualTo("doglover@pawmart.test");
        assertThat(user.sub()).isEqualTo("sub-123");
        assertThat(user.emailVerified()).isTrue();
    }

    @Test
    void rejectsTokenWithWrongAudience() {
        String token = buildToken("anon", ISSUER, true);

        assertThatThrownBy(() -> verifier.verify(token))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void rejectsTokenWithMissingAudience() {
        String token = buildToken(null, ISSUER, true);

        assertThatThrownBy(() -> verifier.verify(token))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void rejectsTokenWithWrongIssuer() {
        String token = buildToken("authenticated", "https://other.supabase.co/auth/v1", true);

        assertThatThrownBy(() -> verifier.verify(token))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void rejectsTokenWithUnverifiedEmail() {
        String token = buildToken("authenticated", ISSUER, false);

        assertThatThrownBy(() -> verifier.verify(token))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("verified");
    }

    private String buildToken(String audience, String issuer, boolean emailVerified) {
        var builder = Jwts.builder()
                .subject("sub-123")
                .issuer(issuer)
                .claim("email", "doglover@pawmart.test")
                .claim("email_verified", emailVerified)
                .claim("user_metadata", Map.of("full_name", "Dog Lover", "email_verified", emailVerified))
                .issuedAt(Date.from(Instant.now().minusSeconds(60)))
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(signingKey);
        if (audience != null) {
            builder.audience().add(audience).and();
        }
        return builder.compact();
    }
}
