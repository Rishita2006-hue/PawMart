package com.pawmart.backend.service;

import com.pawmart.backend.dto.auth.AuthResponse;
import com.pawmart.backend.dto.auth.LoginRequest;
import com.pawmart.backend.dto.auth.RegisterRequest;
import com.pawmart.backend.dto.auth.UserResponse;
import com.pawmart.backend.entity.Cart;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.exception.UnauthorizedException;
import com.pawmart.backend.repository.CartRepository;
import com.pawmart.backend.repository.UserRepository;
import com.pawmart.backend.security.JwtService;
import com.pawmart.backend.security.SupabaseTokenVerifier;
import com.pawmart.backend.security.VerifiedSupabaseUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SupabaseTokenVerifier supabaseTokenVerifier;

    public AuthService(
            UserRepository userRepository,
            CartRepository cartRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            SupabaseTokenVerifier supabaseTokenVerifier
    ) {
        this.userRepository = userRepository;
        this.cartRepository = cartRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.supabaseTokenVerifier = supabaseTokenVerifier;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists.");
        }

        User user = new User(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                request.phone() != null ? request.phone().trim() : null,
                Role.CUSTOMER
        );
        User saved = userRepository.save(user);
        cartRepository.save(new Cart(saved));

        String token = jwtService.generateToken(saved);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            if ("GOOGLE".equalsIgnoreCase(user.getAuthProvider())) {
                throw new UnauthorizedException("This account uses Google Sign-In. Please click Continue with Google.");
            }
            throw new UnauthorizedException("Invalid email or password.");
        }

        String token = jwtService.generateToken(user);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(user));
    }

    @Transactional
    public AuthResponse loginWithGoogle(String supabaseAccessToken) {
        VerifiedSupabaseUser verified = supabaseTokenVerifier.verify(supabaseAccessToken);
        String email = verified.email().trim().toLowerCase();

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user != null) {
            if (user.getRole() == Role.ADMIN) {
                throw new UnauthorizedException("Admin accounts must sign in using email and password.");
            }
            // Link existing customer account without touching orders, addresses, wishlist, or cart
            boolean dirty = false;
            if (user.getProviderId() == null || user.getProviderId().isBlank()) {
                user.setProviderId(verified.sub());
                dirty = true;
            }
            if (user.getAuthProvider() == null || "LOCAL".equalsIgnoreCase(user.getAuthProvider())) {
                user.setAuthProvider("LOCAL_GOOGLE");
                dirty = true;
            }
            if (dirty) {
                user = userRepository.save(user);
            }
            if (cartRepository.findByUserId(user.getId()).isEmpty()) {
                cartRepository.save(new Cart(user));
            }
        } else {
            // Create new customer record in PostgreSQL with unusable random BCrypt password hash (36 bytes <= 72-byte BCrypt limit)
            String unguessableSecret = UUID.randomUUID().toString();
            User newUser = new User(
                    verified.fullName(),
                    email,
                    passwordEncoder.encode(unguessableSecret),
                    null,
                    Role.CUSTOMER
            );
            newUser.setAuthProvider("GOOGLE");
            newUser.setProviderId(verified.sub());
            user = userRepository.save(newUser);
            cartRepository.save(new Cart(user));
        }

        String token = jwtService.generateToken(user);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(user));
    }
}
