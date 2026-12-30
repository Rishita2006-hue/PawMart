package com.pawmart.backend.service;

import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.order.CreateOrderRequest;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.entity.*;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.AddressRepository;
import com.pawmart.backend.repository.CartRepository;
import com.pawmart.backend.repository.OrderRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    public static final String PROMO_PAWLOVE20 = "PAWLOVE20";
    private static final BigDecimal PAWLOVE20_RATE = new BigDecimal("0.20");

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final AddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final CartService cartService;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            AddressRepository addressRepository,
            ProductRepository productRepository,
            CartService cartService
    ) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.addressRepository = addressRepository;
        this.productRepository = productRepository;
        this.cartService = cartService;
    }

    @Transactional
    public OrderResponse createOrder(User customer, CreateOrderRequest request) {
        Cart cart = cartRepository.findDetailedByUserId(customer.getId())
                .orElseThrow(() -> new BadRequestException("Your shopping cart is empty."));

        if (cart.getItems().isEmpty()) {
            throw new BadRequestException("Your shopping cart is empty.");
        }

        Address deliveryAddress = resolveAddress(customer, request);

        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setCustomer(customer);
        order.setDeliveryAddress(deliveryAddress);
        order.setDeliverySnapshot(deliveryAddress.formatFullAddress());
        order.setDeliveryNotes(normalizeNotes(request.deliveryNotes()));
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus("SIMULATED");
        order.setPaymentMethod("DEMO_ORDER");

        BigDecimal subtotal = BigDecimal.ZERO;
        // Lock products in deterministic ascending ID order to prevent deadlocks and overselling
        List<CartItem> orderedCartItems = cart.getItems().stream()
                .sorted(Comparator.comparing(ci -> ci.getProduct().getId()))
                .toList();
        for (CartItem cartItem : orderedCartItems) {
            Product product = productRepository.findByIdForUpdate(cartItem.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + cartItem.getProduct().getId()));
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BadRequestException("Product '" + product.getName() + "' is no longer available.");
            }
            if (product.getStockQuantity() < cartItem.getQuantity()) {
                throw new BadRequestException("Insufficient stock for '" + product.getName()
                        + "'. Available: " + product.getStockQuantity());
            }

            product.setStockQuantity(product.getStockQuantity() - cartItem.getQuantity());
            productRepository.save(product);

            OrderItem orderItem = new OrderItem(
                    product,
                    product.getName(),
                    product.getEffectivePrice(),
                    cartItem.getQuantity()
            );
            order.addItem(orderItem);
            subtotal = subtotal.add(orderItem.getLineTotal());
        }

        String appliedPromo = null;
        BigDecimal discountAmount = BigDecimal.ZERO;
        if (request.promoCode() != null && !request.promoCode().isBlank()) {
            String normalized = request.promoCode().trim().toUpperCase();
            if (!PROMO_PAWLOVE20.equals(normalized)) {
                throw new BadRequestException("Invalid promo code. Try " + PROMO_PAWLOVE20 + ".");
            }
            appliedPromo = normalized;
            discountAmount = subtotal.multiply(PAWLOVE20_RATE).setScale(0, RoundingMode.HALF_UP);
        }

        BigDecimal deliveryFee = cartService.calculateDeliveryFee(subtotal);
        BigDecimal discountedSubtotal = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);
        order.setSubtotal(subtotal);
        order.setPromoCode(appliedPromo);
        order.setDiscountAmount(discountAmount);
        order.setDeliveryFee(deliveryFee);
        order.setTotalAmount(discountedSubtotal.add(deliveryFee));

        Order savedOrder = orderRepository.save(order);

        // Clear the user's cart after order creation
        cart.getItems().clear();
        cartRepository.save(cart);

        return OrderResponse.from(savedOrder);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getOrdersForUser(User customer) {
        return orderRepository.findDetailedByCustomerId(customer.getId()).stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(User requester, Long orderId) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));

        boolean isOwner = order.getCustomer().getId().equals(requester.getId());
        boolean isAdmin = requester.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You cannot view another customer's order.");
        }
        return OrderResponse.from(order);
    }

    private Address resolveAddress(User customer, CreateOrderRequest request) {
        if (request.addressId() != null) {
            return addressRepository.findByIdAndUserId(request.addressId(), customer.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Address not found with ID: " + request.addressId()));
        }
        AddressRequest inline = request.deliveryAddress();
        if (inline == null) {
            throw new BadRequestException("Provide either an existing addressId or deliveryAddress details.");
        }
        String fullName = inline.fullName().trim();
        String phone = inline.phone().trim();
        String street = inline.streetAddress().trim();
        String city = inline.city().trim();
        String state = inline.state().trim();
        String pincode = inline.pincode().trim();

        List<Address> existing = addressRepository.findByUserId(customer.getId());
        for (Address candidate : existing) {
            if (matchesAddress(candidate, fullName, phone, street, city, state, pincode)) {
                return candidate;
            }
        }

        Address address = new Address();
        address.setUser(customer);
        address.setFullName(fullName);
        address.setPhone(phone);
        address.setStreetAddress(street);
        address.setCity(city);
        address.setState(state);
        address.setPincode(pincode);
        address.setLabel(inline.label() != null && !inline.label().isBlank() ? inline.label().trim() : "Home");
        address.setIsDefault(existing.isEmpty());
        return addressRepository.save(address);
    }

    static boolean matchesAddress(
            Address candidate,
            String fullName,
            String phone,
            String street,
            String city,
            String state,
            String pincode
    ) {
        return equalsIgnoreCaseTrim(candidate.getFullName(), fullName)
                && equalsIgnoreCaseTrim(candidate.getPhone(), phone)
                && equalsIgnoreCaseTrim(candidate.getStreetAddress(), street)
                && equalsIgnoreCaseTrim(candidate.getCity(), city)
                && equalsIgnoreCaseTrim(candidate.getState(), state)
                && equalsIgnoreCaseTrim(candidate.getPincode(), pincode);
    }

    static String normalizeNotes(String notes) {
        if (notes == null || notes.isBlank()) {
            return null;
        }
        String trimmed = notes.trim();
        return trimmed.length() > 500 ? trimmed.substring(0, 500) : trimmed;
    }

    private static boolean equalsIgnoreCaseTrim(String a, String b) {
        return a != null && b != null && a.trim().equalsIgnoreCase(b.trim());
    }

    private String generateOrderNumber() {
        String shortCode = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "PM-" + Year.now().getValue() + "-" + shortCode;
    }
}
