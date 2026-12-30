package com.pawmart.backend.dto.cart;

import com.pawmart.backend.entity.CartItem;
import com.pawmart.backend.entity.Product;

import java.math.BigDecimal;

public record CartItemResponse(
        Long id,
        Long productId,
        String productName,
        String categoryName,
        String imageUrl,
        BigDecimal price,
        BigDecimal discountPrice,
        BigDecimal unitPrice,
        Integer quantity,
        Integer availableStock,
        BigDecimal lineTotal
) {
    public static CartItemResponse from(CartItem item) {
        Product product = item.getProduct();
        BigDecimal unitPrice = product.getEffectivePrice();
        return new CartItemResponse(
                item.getId(),
                product.getId(),
                product.getName(),
                product.getCategory().getName(),
                product.getImageUrl(),
                product.getPrice(),
                product.getDiscountPrice(),
                unitPrice,
                item.getQuantity(),
                product.getStockQuantity(),
                unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()))
        );
    }
}
