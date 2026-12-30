package com.pawmart.backend.service;

import com.pawmart.backend.dto.auth.UserResponse;
import com.pawmart.backend.dto.user.UpdateProfileRequest;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserProfileService {

    private final UserRepository userRepository;

    public UserProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(User user) {
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateProfile(User user, UpdateProfileRequest request) {
        user.setName(request.name().trim());
        user.setPhone(request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null);
        user.setPetName(request.petName() != null && !request.petName().isBlank() ? request.petName().trim() : null);
        return UserResponse.from(userRepository.save(user));
    }
}
