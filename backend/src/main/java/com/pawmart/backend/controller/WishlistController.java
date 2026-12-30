package com.pawmart.backend.controller;

import com.pawmart.backend.dto.wishlist.WishlistItemResponse;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.WishlistService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;
    private final AuthenticatedUserHelper userHelper;

    public WishlistController(WishlistService wishlistService, AuthenticatedUserHelper userHelper) {
        this.wishlistService = wishlistService;
        this.userHelper = userHelper;
    }

    @GetMapping
    public ResponseEntity<List<WishlistItemResponse>> getMyWishlist() {
        return ResponseEntity.ok(wishlistService.getWishlist(userHelper.getCurrentUser()));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<WishlistItemResponse> addProduct(@PathVariable Long productId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(wishlistService.addToWishlist(userHelper.getCurrentUser(), productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> removeProduct(@PathVariable Long productId) {
        wishlistService.removeFromWishlist(userHelper.getCurrentUser(), productId);
        return ResponseEntity.noContent().build();
    }
}
