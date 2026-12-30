package com.pawmart.backend.service;

import com.pawmart.backend.dto.auth.AuthResponse;
import com.pawmart.backend.dto.auth.LoginRequest;
import com.pawmart.backend.dto.auth.RegisterRequest;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private SupabaseTokenVerifier supabaseTokenVerifier;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, cartRepository, passwordEncoder, jwtService, supabaseTokenVerifier);
    }

    @Test
    void registerCreatesCustomerWithEncodedPasswordAndCart() {
        RegisterRequest req = new RegisterRequest("Priya Menon", "Priya@Example.com", "secret123", "+91 98765 43210");
        when(userRepository.existsByEmailIgnoreCase("priya@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("$2a$encoded");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-value");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse response = authService.register(req);

        assertThat(response.token()).isEqualTo("jwt-token-value");
        assertThat(response.user().email()).isEqualTo("priya@example.com");
        assertThat(response.user().role()).isEqualTo(Role.CUSTOMER);
        verify(passwordEncoder).encode("secret123");
        verify(cartRepository).save(any(Cart.class));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        RegisterRequest req = new RegisterRequest("Priya", "priya@example.com", "secret123", null);
        when(userRepository.existsByEmailIgnoreCase("priya@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already exists");
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginSucceedsWithValidCredentials() {
        User user = new User("Priya", "priya@example.com", "$2a$encoded", null, Role.CUSTOMER);
        user.setId(1L);
        when(userRepository.findByEmailIgnoreCase("priya@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "$2a$encoded")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-login");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse response = authService.login(new LoginRequest("priya@example.com", "secret123"));

        assertThat(response.token()).isEqualTo("jwt-login");
        assertThat(response.tokenType()).isEqualTo("Bearer");
    }

    @Test
    void loginRejectsWrongPassword() {
        User user = new User("Priya", "priya@example.com", "$2a$encoded", null, Role.CUSTOMER);
        when(userRepository.findByEmailIgnoreCase("priya@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", "$2a$encoded")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("priya@example.com", "wrongpass")))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Invalid email or password");
    }

    @Test
    void googleLoginCreatesNewCustomerWithCart() {
        when(supabaseTokenVerifier.verify("supa-tok")).thenReturn(
                new VerifiedSupabaseUser("google-sub-1", "maya@example.com", "Maya Doglover", true)
        );
        when(userRepository.findByEmailIgnoreCase("maya@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$random");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(44L);
            return u;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("pawmart-jwt");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse res = authService.loginWithGoogle("supa-tok");

        assertThat(res.token()).isEqualTo("pawmart-jwt");
        assertThat(res.user().email()).isEqualTo("maya@example.com");
        assertThat(res.user().role()).isEqualTo(Role.CUSTOMER);
        verify(cartRepository).save(any(Cart.class));
    }

    @Test
    void googleLoginLinksExistingCustomerWithoutDuplicatingAccount() {
        User existing = new User("Priya Menon", "priya@example.com", "$2a$orig", "+91 98765 43210", Role.CUSTOMER);
        existing.setId(1L);
        existing.setAuthProvider("LOCAL");

        when(supabaseTokenVerifier.verify("supa-tok")).thenReturn(
                new VerifiedSupabaseUser("google-sub-2", "priya@example.com", "Priya Google", true)
        );
        when(userRepository.findByEmailIgnoreCase("priya@example.com")).thenReturn(Optional.of(existing));
        when(userRepository.save(existing)).thenReturn(existing);
        when(cartRepository.findByUserId(1L)).thenReturn(Optional.of(new Cart(existing)));
        when(jwtService.generateToken(existing)).thenReturn("linked-jwt");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse res = authService.loginWithGoogle("supa-tok");

        assertThat(res.user().id()).isEqualTo(1L);
        assertThat(existing.getAuthProvider()).isEqualTo("LOCAL_GOOGLE");
        assertThat(existing.getProviderId()).isEqualTo("google-sub-2");
        assertThat(existing.getPasswordHash()).isEqualTo("$2a$orig");
    }

    @Test
    void googleLoginBlocksAdminAccountBypass() {
        User admin = new User("Admin", "admin@pawmart.local", "$2a$admin", null, Role.ADMIN);
        when(supabaseTokenVerifier.verify("supa-tok")).thenReturn(
                new VerifiedSupabaseUser("google-sub-admin", "admin@pawmart.local", "Admin", true)
        );
        when(userRepository.findByEmailIgnoreCase("admin@pawmart.local")).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> authService.loginWithGoogle("supa-tok"))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("Admin accounts");
        verify(userRepository, never()).save(any());
    }
}
