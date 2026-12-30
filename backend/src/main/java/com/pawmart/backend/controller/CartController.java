package com.pawmart.backend.controller;

import com.pawmart.backend.dto.cart.AddCartItemRequest;
import com.pawmart.backend.dto.cart.CartResponse;
import com.pawmart.backend.dto.cart.MergeCartRequest;
import com.pawmart.backend.dto.cart.UpdateCartItemRequest;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final AuthenticatedUserHelper userHelper;

    public CartController(CartService cartService, AuthenticatedUserHelper userHelper) {
        this.cartService = cartService;
        this.userHelper = userHelper;
    }

    @GetMapping
    public ResponseEntity<CartResponse> getCart() {
        return ResponseEntity.ok(cartService.getCart(userHelper.getCurrentUser()));
    }

    @PostMapping("/items")
    public ResponseEntity<CartResponse> addItem(@Valid @RequestBody AddCartItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(cartService.addItem(userHelper.getCurrentUser(), request));
    }

    @PostMapping("/merge")
    public ResponseEntity<CartResponse> mergeCart(@Valid @RequestBody MergeCartRequest request) {
        return ResponseEntity.ok(cartService.mergeGuestItems(userHelper.getCurrentUser(), request));
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<CartResponse> updateItem(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return ResponseEntity.ok(cartService.updateItemQuantity(userHelper.getCurrentUser(), id, request));
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<CartResponse> removeItem(@PathVariable Long id) {
        return ResponseEntity.ok(cartService.removeItem(userHelper.getCurrentUser(), id));
    }
}
