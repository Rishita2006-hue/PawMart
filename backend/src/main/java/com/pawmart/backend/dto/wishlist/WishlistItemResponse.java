package com.pawmart.backend.dto.wishlist;

import com.pawmart.backend.dto.product.ProductResponse;
import com.pawmart.backend.entity.WishlistItem;

import java.time.Instant;

public record WishlistItemResponse(
        Long id,
        Long productId,
        ProductResponse product,
        Instant createdAt
) {
    public static WishlistItemResponse from(WishlistItem item) {
        return new WishlistItemResponse(
                item.getId(),
                item.getProduct().getId(),
                ProductResponse.from(item.getProduct()),
                item.getCreatedAt()
        );
    }
}
