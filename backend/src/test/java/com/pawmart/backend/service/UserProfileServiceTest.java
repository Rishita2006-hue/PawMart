package com.pawmart.backend.service;

import com.pawmart.backend.dto.auth.UserResponse;
import com.pawmart.backend.dto.user.UpdateProfileRequest;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserProfileServiceTest {

    @Mock
    private UserRepository userRepository;

    private UserProfileService userProfileService;

    @BeforeEach
    void setUp() {
        userProfileService = new UserProfileService(userRepository);
    }

    @Test
    void getAndUpdateProfilePreservesEmailAndRole() {
        User user = new User("Priya Menon", "priya@pawmart.test", "hash", "+91 98765 00000", Role.CUSTOMER);
        user.setId(1L);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse updated = userProfileService.updateProfile(
                user,
                new UpdateProfileRequest("Priya K Menon", "+91 98765 43210", "Muffin (Corgi)")
        );

        assertThat(updated.name()).isEqualTo("Priya K Menon");
        assertThat(updated.phone()).isEqualTo("+91 98765 43210");
        assertThat(updated.petName()).isEqualTo("Muffin (Corgi)");
        assertThat(updated.email()).isEqualTo("priya@pawmart.test");
        assertThat(updated.role()).isEqualTo(Role.CUSTOMER);
    }
}
