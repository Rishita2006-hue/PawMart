package com.pawmart.backend.controller;

import com.pawmart.backend.dto.auth.UserResponse;
import com.pawmart.backend.dto.user.UpdateProfileRequest;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.UserProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserProfileService userProfileService;
    private final AuthenticatedUserHelper userHelper;

    public UserController(UserProfileService userProfileService, AuthenticatedUserHelper userHelper) {
        this.userProfileService = userProfileService;
        this.userHelper = userHelper;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile() {
        return ResponseEntity.ok(userProfileService.getProfile(userHelper.getCurrentUser()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMyProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userProfileService.updateProfile(userHelper.getCurrentUser(), request));
    }
}
