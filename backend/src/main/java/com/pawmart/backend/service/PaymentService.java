package com.pawmart.backend.service;

import com.pawmart.backend.config.RazorpayProperties;
import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.dto.payment.CreatePaymentOrderRequest;
import com.pawmart.backend.dto.payment.CreatePaymentOrderResponse;
import com.pawmart.backend.dto.payment.VerifyPaymentRequest;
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

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Year;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final BigDecimal PAWLOVE20_RATE = new BigDecimal("0.20");
    private static final BigDecimal PAISE_MULTIPLIER = BigDecimal.valueOf(100);

    private final RazorpayProperties properties;
    private final RazorpayGatewayClient gatewayClient;
    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final AddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final CartService cartService;

    public PaymentService(
            RazorpayProperties properties,
            RazorpayGatewayClient gatewayClient,
            OrderRepository orderRepository,
            CartRepository cartRepository,
            AddressRepository addressRepository,
            ProductRepository productRepository,
            CartService cartService
    ) {
        this.properties = properties;
        this.gatewayClient = gatewayClient;
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.addressRepository = addressRepository;
        this.productRepository = productRepository;
        this.cartService = cartService;
    }

    public boolean isConfigured() {
        return properties.isConfigured() && properties.isTestKey();
    }

    @Transactional
    public CreatePaymentOrderResponse createRazorpayOrder(User customer, CreatePaymentOrderRequest request) {
        if (!properties.isConfigured()) {
            throw new BadRequestException(
                    "Razorpay Test Mode is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env."
            );
        }
        if (!properties.isTestKey()) {
            throw new BadRequestException(
                    "Only Razorpay Test Mode keys (rzp_test_...) are allowed in this environment."
            );
        }

        Cart cart = cartRepository.findDetailedByUserId(customer.getId())
                .orElseThrow(() -> new BadRequestException("Your shopping cart is empty."));
        if (cart.getItems().isEmpty()) {
            throw new BadRequestException("Your shopping cart is empty.");
        }

        Address deliveryAddress = resolveAddress(customer, request);

        BigDecimal subtotal = BigDecimal.ZERO;
        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setCustomer(customer);
        order.setDeliveryAddress(deliveryAddress);
        order.setDeliverySnapshot(deliveryAddress.formatFullAddress());
        order.setDeliveryNotes(OrderService.normalizeNotes(request.deliveryNotes()));
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus("PENDING");
        order.setPaymentMethod("RAZORPAY_TEST");

        // Validate stock without decrementing until payment signature is verified
        for (CartItem cartItem : cart.getItems()) {
            Product product = cartItem.getProduct();
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BadRequestException("Product '" + product.getName() + "' is no longer available.");
            }
            if (product.getStockQuantity() < cartItem.getQuantity()) {
                throw new BadRequestException("Insufficient stock for '" + product.getName()
                        + "'. Available: " + product.getStockQuantity());
            }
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
            if (!OrderService.PROMO_PAWLOVE20.equals(normalized)) {
                throw new BadRequestException("Invalid promo code. Try " + OrderService.PROMO_PAWLOVE20 + ".");
            }
            appliedPromo = normalized;
            discountAmount = subtotal.multiply(PAWLOVE20_RATE).setScale(0, RoundingMode.HALF_UP);
        }

        BigDecimal deliveryFee = cartService.calculateDeliveryFee(subtotal);
        BigDecimal discountedSubtotal = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal totalAmount = discountedSubtotal.add(deliveryFee);
        long amountPaise = totalAmount.multiply(PAISE_MULTIPLIER).setScale(0, RoundingMode.HALF_UP).longValueExact();

        String razorpayOrderId = gatewayClient.createOrder(amountPaise, "INR", order.getOrderNumber());

        order.setSubtotal(subtotal);
        order.setPromoCode(appliedPromo);
        order.setDiscountAmount(discountAmount);
        order.setDeliveryFee(deliveryFee);
        order.setTotalAmount(totalAmount);
        order.setRazorpayOrderId(razorpayOrderId);

        Order saved = orderRepository.save(order);

        return new CreatePaymentOrderResponse(
                saved.getId(),
                saved.getOrderNumber(),
                razorpayOrderId,
                amountPaise,
                "INR",
                properties.keyId().trim(),
                subtotal,
                appliedPromo,
                discountAmount,
                deliveryFee,
                totalAmount
        );
    }

    @Transactional
    public OrderResponse verifyPayment(User customer, VerifyPaymentRequest request) {
        if (!properties.isConfigured()) {
            throw new BadRequestException("Razorpay Test Mode is not configured on the server.");
        }

        Order order = orderRepository.findByRazorpayOrderIdForUpdate(request.razorpayOrderId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found for Razorpay order ID."));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("You cannot verify another customer's payment.");
        }

        if ("PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return OrderResponse.from(order);
        }

        String expectedSignature = computeHmacSha256(
                request.razorpayOrderId().trim() + "|" + request.razorpayPaymentId().trim(),
                properties.keySecret().trim()
        );

        boolean matches = MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                request.razorpaySignature().trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            order.setPaymentStatus("FAILED");
            orderRepository.save(order);
            throw new BadRequestException("Razorpay payment signature verification failed.");
        }

        // Lock products in deterministic ascending ID order to prevent deadlocks and overselling
        List<OrderItem> orderedItems = order.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();
        for (OrderItem item : orderedItems) {
            Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + item.getProduct().getId()));
            if (product.getStockQuantity() < item.getQuantity()) {
                throw new BadRequestException("Insufficient stock remaining for '" + product.getName() + "'.");
            }
            product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
            productRepository.save(product);
        }

        order.setPaymentStatus("PAID");
        order.setRazorpayPaymentId(request.razorpayPaymentId().trim());
        order.setRazorpaySignature(request.razorpaySignature().trim());
        order.setStatus(OrderStatus.PROCESSING);
        Order saved = orderRepository.save(order);

        // Clear customer's server-side cart ONLY after verified payment
        cartRepository.findDetailedByUserId(customer.getId()).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });

        return OrderResponse.from(saved);
    }

    @Transactional
    public void markPaymentFailed(User customer, String razorpayOrderId) {
        orderRepository.findDetailedByRazorpayOrderId(razorpayOrderId.trim()).ifPresent(order -> {
            if (!order.getCustomer().getId().equals(customer.getId())) {
                throw new AccessDeniedException("You cannot modify another customer's order.");
            }
            if (!"PAID".equalsIgnoreCase(order.getPaymentStatus())) {
                order.setPaymentStatus("FAILED");
                orderRepository.save(order);
            }
        });
    }

    public static String computeHmacSha256(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(keySpec);
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute HMAC-SHA256 signature.", ex);
        }
    }

    private Address resolveAddress(User customer, CreatePaymentOrderRequest request) {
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
            if (OrderService.matchesAddress(candidate, fullName, phone, street, city, state, pincode)) {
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

    private String generateOrderNumber() {
        String shortCode = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "PM-" + Year.now().getValue() + "-" + shortCode;
    }
}
