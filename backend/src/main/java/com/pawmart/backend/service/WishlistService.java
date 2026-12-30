package com.pawmart.backend.service;

import com.pawmart.backend.dto.wishlist.WishlistItemResponse;
import com.pawmart.backend.entity.Product;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.entity.WishlistItem;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.ProductRepository;
import com.pawmart.backend.repository.WishlistItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WishlistService {

    private final WishlistItemRepository wishlistItemRepository;
    private final ProductRepository productRepository;

    public WishlistService(WishlistItemRepository wishlistItemRepository, ProductRepository productRepository) {
        this.wishlistItemRepository = wishlistItemRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<WishlistItemResponse> getWishlist(User user) {
        return wishlistItemRepository.findDetailedByUserId(user.getId()).stream()
                .map(WishlistItemResponse::from)
                .toList();
    }

    @Transactional
    public WishlistItemResponse addToWishlist(User user, Long productId) {
        Product product = productRepository.findActiveById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + productId));

        WishlistItem item = wishlistItemRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseGet(() -> wishlistItemRepository.save(new WishlistItem(user, product)));

        return WishlistItemResponse.from(item);
    }

    @Transactional
    public void removeFromWishlist(User user, Long productId) {
        wishlistItemRepository.findByUserIdAndProductId(user.getId(), productId)
                .ifPresent(wishlistItemRepository::delete);
    }
}
