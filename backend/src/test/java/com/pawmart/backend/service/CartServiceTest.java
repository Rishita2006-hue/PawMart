package com.pawmart.backend.service;

import com.pawmart.backend.dto.cart.AddCartItemRequest;
import com.pawmart.backend.dto.cart.CartResponse;
import com.pawmart.backend.dto.cart.MergeCartRequest;
import com.pawmart.backend.entity.*;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.repository.CartItemRepository;
import com.pawmart.backend.repository.CartRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductRepository productRepository;

    private CartService cartService;
    private User customer;
    private Product biscuits;

    @BeforeEach
    void setUp() {
        cartService = new CartService(
                cartRepository,
                cartItemRepository,
                productRepository,
                new BigDecimal("99"),
                new BigDecimal("999")
        );
        customer = new User("Aarav", "aarav@example.com", "hash", null, Role.CUSTOMER);
        customer.setId(1L);

        Category treats = new Category("Dog Treats", "dog-treats", "Yummy");
        treats.setId(2L);

        biscuits = new Product();
        biscuits.setId(5L);
        biscuits.setName("Peanut Butter Biscuits");
        biscuits.setPrice(new BigDecimal("499.00"));
        biscuits.setDiscountPrice(new BigDecimal("399.00"));
        biscuits.setStockQuantity(10);
        biscuits.setActive(true);
        biscuits.setCategory(treats);
    }

    @Test
    void deliveryFeeAppliesBelowThresholdAndWaivesAtOrAbove() {
        assertThat(cartService.calculateDeliveryFee(new BigDecimal("500"))).isEqualByComparingTo("99");
        assertThat(cartService.calculateDeliveryFee(new BigDecimal("999"))).isEqualByComparingTo("0");
        assertThat(cartService.calculateDeliveryFee(BigDecimal.ZERO)).isEqualByComparingTo("0");
    }

    @Test
    void addItemAddsToCartAndCalculatesTotals() {
        Cart cart = new Cart(customer);
        cart.setId(100L);
        when(productRepository.findActiveById(5L)).thenReturn(Optional.of(biscuits));
        when(cartRepository.findDetailedByUserId(1L)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdAndProductId(100L, 5L)).thenReturn(Optional.empty());
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(inv -> {
            CartItem item = inv.getArgument(0);
            item.setId(20L);
            return item;
        });

        CartResponse response = cartService.addItem(customer, new AddCartItemRequest(5L, 2));

        assertThat(response.itemCount()).isEqualTo(2);
        assertThat(response.subtotal()).isEqualByComparingTo("798.00");
        assertThat(response.deliveryFee()).isEqualByComparingTo("99");
        assertThat(response.totalAmount()).isEqualByComparingTo("897.00");
    }

    @Test
    void addItemRejectsQuantityExceedingStock() {
        Cart cart = new Cart(customer);
        cart.setId(100L);
        when(productRepository.findActiveById(5L)).thenReturn(Optional.of(biscuits));
        when(cartRepository.findDetailedByUserId(1L)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdAndProductId(100L, 5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> cartService.addItem(customer, new AddCartItemRequest(5L, 12)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("10 units available");
    }

    @Test
    void mergeGuestItemsCombinesQuantitiesCapsAtStockAndSkipsMissing() {
        Cart cart = new Cart(customer);
        cart.setId(100L);
        CartItem existing = new CartItem(cart, biscuits, 3);
        existing.setId(20L);
        cart.addItem(existing);

        when(cartRepository.findDetailedByUserId(1L)).thenReturn(Optional.of(cart));
        when(productRepository.findActiveById(5L)).thenReturn(Optional.of(biscuits));
        when(productRepository.findActiveById(999L)).thenReturn(Optional.empty());
        when(cartItemRepository.findByCartIdAndProductId(100L, 5L)).thenReturn(Optional.of(existing));

        CartResponse merged = cartService.mergeGuestItems(
                customer,
                new MergeCartRequest(List.of(
                        new AddCartItemRequest(5L, 4),
                        new AddCartItemRequest(999L, 2)
                ))
        );

        assertThat(merged.itemCount()).isEqualTo(7);
        assertThat(merged.items()).hasSize(1);
    }
}
