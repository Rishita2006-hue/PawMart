package com.pawmart.backend.service;

import com.pawmart.backend.dto.wishlist.WishlistItemResponse;
import com.pawmart.backend.entity.*;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.ProductRepository;
import com.pawmart.backend.repository.WishlistItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WishlistServiceTest {

    @Mock
    private WishlistItemRepository wishlistItemRepository;
    @Mock
    private ProductRepository productRepository;

    private WishlistService wishlistService;
    private User user;
    private Product product;

    @BeforeEach
    void setUp() {
        wishlistService = new WishlistService(wishlistItemRepository, productRepository);
        user = new User("Meera", "meera@test.com", "hash", null, Role.CUSTOMER);
        user.setId(5L);

        Category toys = new Category("Dog Toys", "dog-toys", "Fun");
        toys.setId(2L);

        product = new Product();
        product.setId(7L);
        product.setName("Plush Avocado");
        product.setPrice(new BigDecimal("799.00"));
        product.setStockQuantity(10);
        product.setActive(true);
        product.setCategory(toys);
    }

    @Test
    void addToWishlistIsIdempotent() {
        WishlistItem existing = new WishlistItem(user, product);
        existing.setId(100L);
        when(productRepository.findActiveById(7L)).thenReturn(Optional.of(product));
        when(wishlistItemRepository.findByUserIdAndProductId(5L, 7L)).thenReturn(Optional.of(existing));

        WishlistItemResponse res = wishlistService.addToWishlist(user, 7L);

        assertThat(res.productId()).isEqualTo(7L);
        verify(wishlistItemRepository, never()).save(any());
    }

    @Test
    void addToWishlistRejectsMissingProduct() {
        when(productRepository.findActiveById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> wishlistService.addToWishlist(user, 999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void removeFromWishlistDeletesMatchingItem() {
        WishlistItem existing = new WishlistItem(user, product);
        when(wishlistItemRepository.findByUserIdAndProductId(5L, 7L)).thenReturn(Optional.of(existing));

        wishlistService.removeFromWishlist(user, 7L);

        verify(wishlistItemRepository).delete(existing);
    }
}
