package com.pawmart.backend.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pawmart.backend.config.SupabaseProperties;
import com.pawmart.backend.exception.UnauthorizedException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.*;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Cryptographically verifies Supabase Auth access tokens (supports both modern asymmetric
 * JWKS RS256/ES256 tokens and legacy symmetric HS256 JWT secret tokens).
 * Zero credentials are hardcoded — all values come from environment variables.
 */
@Service
public class SupabaseTokenVerifier {

    private static final Duration JWKS_TTL = Duration.ofMinutes(15);

    private final SupabaseProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final Map<String, PublicKey> jwksCache = new ConcurrentHashMap<>();
    private volatile Instant jwksFetchedAt = Instant.EPOCH;

    public SupabaseTokenVerifier(SupabaseProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public VerifiedSupabaseUser verify(String accessToken) {
        if (!properties.isConfigured()) {
            throw new UnauthorizedException(
                    "Google Sign-In is not configured on the server yet. Set SUPABASE_URL (and optionally SUPABASE_JWT_SECRET) in backend/.env."
            );
        }
        if (accessToken == null || accessToken.isBlank()) {
            throw new UnauthorizedException("Missing Supabase access token.");
        }

        String[] parts = accessToken.trim().split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("Invalid Supabase token format.");
        }

        JsonNode header;
        try {
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            header = objectMapper.readTree(headerBytes);
        } catch (Exception ex) {
            throw new UnauthorizedException("Malformed Supabase token header.");
        }

        String alg = header.path("alg").asText("");
        String kid = header.path("kid").asText("");
        if (alg.isBlank() || "none".equalsIgnoreCase(alg)) {
            throw new UnauthorizedException("Unsupported JWT signing algorithm.");
        }

        Claims claims;
        try {
            if (alg.startsWith("HS")) {
                claims = verifySymmetric(accessToken.trim());
            } else if (alg.startsWith("RS") || alg.startsWith("ES")) {
                claims = verifyAsymmetric(accessToken.trim(), kid);
            } else {
                throw new UnauthorizedException("Unsupported Supabase JWT algorithm: " + alg);
            }
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (JwtException | IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid or expired Google/Supabase session token.");
        }

        String expectedIssuer = properties.normalizedIssuer();
        if (expectedIssuer != null && !expectedIssuer.equals(claims.getIssuer())) {
            throw new UnauthorizedException("Supabase token issuer mismatch.");
        }

        String expectedAudience = resolveExpectedAudience();
        Set<String> audiences = claims.getAudience();
        if (audiences == null || !audiences.contains(expectedAudience)) {
            throw new UnauthorizedException("Supabase token audience mismatch.");
        }

        String sub = claims.getSubject();
        String email = claims.get("email", String.class);
        if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
            throw new UnauthorizedException("Google account email is missing from token.");
        }

        boolean emailVerified = extractEmailVerified(claims);
        if (!emailVerified) {
            throw new UnauthorizedException("Google email address must be verified before signing in.");
        }

        String fullName = extractFullName(claims, email);
        return new VerifiedSupabaseUser(sub, email.trim().toLowerCase(), fullName, true);
    }

    private Claims verifySymmetric(String token) {
        String secret = properties.jwtSecret();
        if (secret == null || secret.isBlank()) {
            throw new UnauthorizedException("SUPABASE_JWT_SECRET is not configured for HS256 token verification.");
        }
        SecretKey key = Keys.hmacShaKeyFor(secret.trim().getBytes(StandardCharsets.UTF_8));
        var parser = Jwts.parser()
                .verifyWith(key)
                .requireAudience(resolveExpectedAudience());
        String expectedIssuer = properties.normalizedIssuer();
        if (expectedIssuer != null) {
            parser.requireIssuer(expectedIssuer);
        }
        return parser.build().parseSignedClaims(token).getPayload();
    }

    private Claims verifyAsymmetric(String token, String kid) {
        String issuer = properties.normalizedIssuer();
        if (issuer == null) {
            throw new UnauthorizedException("SUPABASE_URL is required to verify RS256/ES256 tokens.");
        }

        PublicKey key = resolvePublicKey(kid, false);
        if (key == null) {
            key = resolvePublicKey(kid, true);
        }
        if (key == null) {
            throw new UnauthorizedException("Unable to match Supabase signing key for token.");
        }

        return Jwts.parser()
                .verifyWith(key)
                .requireIssuer(issuer)
                .requireAudience(resolveExpectedAudience())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private String resolveExpectedAudience() {
        String configured = properties.expectedAudience();
        return (configured != null && !configured.isBlank()) ? configured.trim() : "authenticated";
    }

    private PublicKey resolvePublicKey(String kid, boolean forceRefresh) {
        if (forceRefresh || jwksCache.isEmpty() || Instant.now().isAfter(jwksFetchedAt.plus(JWKS_TTL))) {
            fetchJwks();
        }
        if (kid != null && !kid.isBlank()) {
            return jwksCache.get(kid);
        }
        return jwksCache.values().stream().findFirst().orElse(null);
    }

    private void fetchJwks() {
        String jwksUrl = properties.normalizedIssuer() + "/.well-known/jwks.json";
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(jwksUrl))
                    .timeout(Duration.ofSeconds(6))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new UnauthorizedException("Failed to fetch Supabase JWKS keys.");
            }
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode keys = root.path("keys");
            if (!keys.isArray()) {
                throw new UnauthorizedException("Invalid JWKS response from Supabase.");
            }
            Map<String, PublicKey> fresh = new ConcurrentHashMap<>();
            for (JsonNode jwk : keys) {
                String id = jwk.path("kid").asText("");
                String kty = jwk.path("kty").asText("");
                PublicKey pub = parseJwk(jwk, kty);
                if (pub != null && !id.isBlank()) {
                    fresh.put(id, pub);
                }
            }
            jwksCache.clear();
            jwksCache.putAll(fresh);
            jwksFetchedAt = Instant.now();
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Unable to verify Google token against Supabase JWKS endpoint.");
        }
    }

    private PublicKey parseJwk(JsonNode jwk, String kty) throws Exception {
        if ("RSA".equalsIgnoreCase(kty)) {
            BigInteger n = new BigInteger(1, Base64.getUrlDecoder().decode(jwk.path("n").asText()));
            BigInteger e = new BigInteger(1, Base64.getUrlDecoder().decode(jwk.path("e").asText()));
            return KeyFactory.getInstance("RSA").generatePublic(new RSAPublicKeySpec(n, e));
        }
        if ("EC".equalsIgnoreCase(kty)) {
            String crv = jwk.path("crv").asText("P-256");
            String curveName = switch (crv) {
                case "P-256" -> "secp256r1";
                case "P-384" -> "secp384r1";
                case "P-521" -> "secp521r1";
                default -> throw new IllegalArgumentException("Unsupported EC curve: " + crv);
            };
            BigInteger x = new BigInteger(1, Base64.getUrlDecoder().decode(jwk.path("x").asText()));
            BigInteger y = new BigInteger(1, Base64.getUrlDecoder().decode(jwk.path("y").asText()));
            AlgorithmParameters params = AlgorithmParameters.getInstance("EC");
            params.init(new ECGenParameterSpec(curveName));
            ECParameterSpec spec = params.getParameterSpec(ECParameterSpec.class);
            return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), spec));
        }
        return null;
    }

    private boolean extractEmailVerified(Claims claims) {
        Object direct = claims.get("email_verified");
        if (Boolean.TRUE.equals(direct)) {
            return true;
        }
        Object metaObj = claims.get("user_metadata");
        if (metaObj instanceof Map<?, ?> meta && Boolean.TRUE.equals(meta.get("email_verified"))) {
            return true;
        }
        return false;
    }

    private String extractFullName(Claims claims, String email) {
        Object metaObj = claims.get("user_metadata");
        if (metaObj instanceof Map<?, ?> meta) {
            Object fullName = meta.get("full_name");
            if (fullName instanceof String s && !s.isBlank()) {
                return s.trim();
            }
            Object name = meta.get("name");
            if (name instanceof String s && !s.isBlank()) {
                return s.trim();
            }
        }
        String localPart = email.split("@")[0].replaceAll("[._-]+", " ").trim();
        if (localPart.isEmpty()) {
            return "PawMart Customer";
        }
        return Character.toUpperCase(localPart.charAt(0)) + localPart.substring(1);
    }
}
