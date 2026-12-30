package com.pawmart.backend.service;

import com.pawmart.backend.dto.cart.AddCartItemRequest;
import com.pawmart.backend.dto.cart.CartItemResponse;
import com.pawmart.backend.dto.cart.CartResponse;
import com.pawmart.backend.dto.cart.MergeCartRequest;
import com.pawmart.backend.dto.cart.UpdateCartItemRequest;
import com.pawmart.backend.entity.Cart;
import com.pawmart.backend.entity.CartItem;
import com.pawmart.backend.entity.Product;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.CartItemRepository;
import com.pawmart.backend.repository.CartRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    private final BigDecimal deliveryFee;
    private final BigDecimal freeDeliveryThreshold;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            @Value("${app.commerce.delivery-fee:99}") BigDecimal deliveryFee,
            @Value("${app.commerce.free-delivery-threshold:999}") BigDecimal freeDeliveryThreshold
    ) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.deliveryFee = deliveryFee;
        this.freeDeliveryThreshold = freeDeliveryThreshold;
    }

    @Transactional
    public CartResponse getCart(User user) {
        Cart cart = getOrCreateCart(user);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse addItem(User user, AddCartItemRequest request) {
        Product product = productRepository.findActiveById(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + request.productId()));

        if (product.getStockQuantity() <= 0) {
            throw new BadRequestException("'" + product.getName() + "' is currently out of stock.");
        }

        Cart cart = getOrCreateCart(user);
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                .orElse(null);

        if (item == null) {
            if (request.quantity() > product.getStockQuantity()) {
                throw new BadRequestException("Only " + product.getStockQuantity() + " units available in stock.");
            }
            item = new CartItem(cart, product, request.quantity());
            cart.addItem(item);
            cartItemRepository.save(item);
        } else {
            int nextQty = item.getQuantity() + request.quantity();
            if (nextQty > product.getStockQuantity()) {
                throw new BadRequestException("Only " + product.getStockQuantity() + " units available in stock.");
            }
            item.setQuantity(nextQty);
            cartItemRepository.save(item);
        }

        return toResponse(cartRepository.findDetailedByUserId(user.getId()).orElse(cart));
    }

    @Transactional
    public CartResponse mergeGuestItems(User user, MergeCartRequest request) {
        Cart cart = getOrCreateCart(user);

        for (AddCartItemRequest incoming : request.items()) {
            Product product = productRepository.findActiveById(incoming.productId()).orElse(null);
            if (product == null || product.getStockQuantity() <= 0) {
                continue;
            }

            CartItem existing = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                    .orElse(null);

            if (existing == null) {
                int qty = Math.min(incoming.quantity(), product.getStockQuantity());
                CartItem item = new CartItem(cart, product, qty);
                cart.addItem(item);
                cartItemRepository.save(item);
            } else {
                int combined = Math.min(existing.getQuantity() + incoming.quantity(), product.getStockQuantity());
                existing.setQuantity(combined);
                cartItemRepository.save(existing);
            }
        }

        return toResponse(cartRepository.findDetailedByUserId(user.getId()).orElse(cart));
    }

    @Transactional
    public CartResponse updateItemQuantity(User user, Long itemId, UpdateCartItemRequest request) {
        CartItem item = cartItemRepository.findByIdAndCartUserId(itemId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found with ID: " + itemId));

        Product product = item.getProduct();
        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BadRequestException("This product is no longer available.");
        }
        if (request.quantity() > product.getStockQuantity()) {
            throw new BadRequestException("Only " + product.getStockQuantity() + " units available in stock.");
        }

        item.setQuantity(request.quantity());
        cartItemRepository.save(item);

        Cart cart = cartRepository.findDetailedByUserId(user.getId()).orElse(item.getCart());
        return toResponse(cart);
    }

    @Transactional
    public CartResponse removeItem(User user, Long itemId) {
        CartItem item = cartItemRepository.findByIdAndCartUserId(itemId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found with ID: " + itemId));

        Cart cart = item.getCart();
        cart.removeItem(item);
        cartItemRepository.delete(item);

        return toResponse(cartRepository.findDetailedByUserId(user.getId()).orElse(cart));
    }

    public Cart getOrCreateCart(User user) {
        return cartRepository.findDetailedByUserId(user.getId())
                .orElseGet(() -> cartRepository.save(new Cart(user)));
    }

    public BigDecimal calculateDeliveryFee(BigDecimal subtotal) {
        if (subtotal.compareTo(BigDecimal.ZERO) <= 0 || subtotal.compareTo(freeDeliveryThreshold) >= 0) {
            return BigDecimal.ZERO;
        }
        return deliveryFee;
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream()
                .map(CartItemResponse::from)
                .toList();

        int itemCount = items.stream().mapToInt(CartItemResponse::quantity).sum();
        BigDecimal subtotal = items.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal fee = calculateDeliveryFee(subtotal);
        BigDecimal total = subtotal.add(fee);

        return new CartResponse(cart.getId(), items, itemCount, subtotal, fee, total);
    }
}
