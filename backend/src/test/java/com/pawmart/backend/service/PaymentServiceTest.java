package com.pawmart.backend.service;

import com.pawmart.backend.config.RazorpayProperties;
import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.dto.payment.CreatePaymentOrderRequest;
import com.pawmart.backend.dto.payment.CreatePaymentOrderResponse;
import com.pawmart.backend.dto.payment.VerifyPaymentRequest;
import com.pawmart.backend.entity.*;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.repository.AddressRepository;
import com.pawmart.backend.repository.CartRepository;
import com.pawmart.backend.repository.OrderRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final String TEST_KEY_ID = "rzp_test_unit_12345";
    private static final String TEST_KEY_SECRET = "unit_test_razorpay_secret_value";

    @Mock
    private RazorpayGatewayClient gatewayClient;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private AddressRepository addressRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private CartService cartService;

    private PaymentService paymentService;
    private User customer;
    private Product product;
    private Address address;

    @BeforeEach
    void setUp() {
        RazorpayProperties props = new RazorpayProperties(TEST_KEY_ID, TEST_KEY_SECRET);
        paymentService = new PaymentService(
                props, gatewayClient, orderRepository, cartRepository,
                addressRepository, productRepository, cartService
        );

        customer = new User("Priya", "priya@pawmart.test", "hash", "+91 98765 43210", Role.CUSTOMER);
        customer.setId(1L);

        Category treats = new Category("Dog Treats", "dog-treats", "Yummy");
        product = new Product();
        product.setId(5L);
        product.setName("Peanut Butter Biscuits");
        product.setPrice(new BigDecimal("1499.00"));
        product.setDiscountPrice(new BigDecimal("1199.00"));
        product.setStockQuantity(10);
        product.setActive(true);
        product.setCategory(treats);

        address = new Address();
        address.setId(20L);
        address.setUser(customer);
        address.setFullName("Priya");
        address.setPhone("+91 98765 43210");
        address.setStreetAddress("12 Park Rd");
        address.setCity("Bengaluru");
        address.setState("Karnataka");
        address.setPincode("560038");
    }

    @Test
    void createRazorpayOrderRejectsLiveKey() {
        PaymentService liveBlockedService = new PaymentService(
                new RazorpayProperties("rzp_live_forbidden", "secret"),
                gatewayClient, orderRepository, cartRepository, addressRepository, productRepository, cartService
        );

        assertThatThrownBy(() -> liveBlockedService.createRazorpayOrder(customer, new CreatePaymentOrderRequest(20L, null, null)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Test Mode");
    }

    @Test
    void createRazorpayOrderCalculatesPaiseWithPawLove20WithoutDecrementingStock() {
        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, product, 2)); // subtotal = 2398, 20% off = 480, total = 1918

        when(cartRepository.findDetailedByUserId(1L)).thenReturn(Optional.of(cart));
        when(addressRepository.findByIdAndUserId(20L, 1L)).thenReturn(Optional.of(address));
        when(cartService.calculateDeliveryFee(new BigDecimal("2398.00"))).thenReturn(BigDecimal.ZERO);
        when(gatewayClient.createOrder(eq(191800L), eq("INR"), anyString())).thenReturn("order_RzpTest01");
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(90L);
            return o;
        });

        CreatePaymentOrderResponse res = paymentService.createRazorpayOrder(
                customer,
                new CreatePaymentOrderRequest(20L, null, "PAWLOVE20")
        );

        assertThat(res.razorpayOrderId()).isEqualTo("order_RzpTest01");
        assertThat(res.amountPaise()).isEqualTo(191800L);
        assertThat(res.keyId()).isEqualTo(TEST_KEY_ID);
        assertThat(res.discountAmount()).isEqualByComparingTo("480");
        assertThat(res.totalAmount()).isEqualByComparingTo("1918.00");
        // Stock MUST NOT be decremented before signature verification
        assertThat(product.getStockQuantity()).isEqualTo(10);
        verify(productRepository, never()).save(any());
    }

    @Test
    void verifyPaymentWithValidSignatureMarksPaidDecrementsStockAndClearsCart() {
        Order pending = buildPendingOrder();
        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, product, 2));

        String validSig = PaymentService.computeHmacSha256("order_RzpTest01|pay_Test123", TEST_KEY_SECRET);

        when(orderRepository.findByRazorpayOrderIdForUpdate("order_RzpTest01")).thenReturn(Optional.of(pending));
        when(productRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(product));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.findDetailedByUserId(1L)).thenReturn(Optional.of(cart));

        OrderResponse res = paymentService.verifyPayment(
                customer,
                new VerifyPaymentRequest("order_RzpTest01", "pay_Test123", validSig)
        );

        assertThat(res.paymentStatus()).isEqualTo("PAID");
        assertThat(res.razorpayPaymentId()).isEqualTo("pay_Test123");
        assertThat(res.status()).isEqualTo(OrderStatus.PROCESSING);
        assertThat(product.getStockQuantity()).isEqualTo(8);
        assertThat(cart.getItems()).isEmpty();
        verify(productRepository).save(product);
        verify(cartRepository).save(cart);
    }

    @Test
    void verifyPaymentRejectsTamperedSignatureAndKeepsStockAndCartIntact() {
        Order pending = buildPendingOrder();
        when(orderRepository.findByRazorpayOrderIdForUpdate("order_RzpTest01")).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> paymentService.verifyPayment(
                customer,
                new VerifyPaymentRequest("order_RzpTest01", "pay_Test123", "tampered_invalid_signature")
        ))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("signature verification failed");

        assertThat(pending.getPaymentStatus()).isEqualTo("FAILED");
        assertThat(product.getStockQuantity()).isEqualTo(10);
        verify(productRepository, never()).save(any());
        verify(cartRepository, never()).save(any());
    }

    @Test
    void verifyPaymentRejectsDifferentCustomer() {
        User other = new User("Other", "other@pawmart.test", "hash", null, Role.CUSTOMER);
        other.setId(99L);
        Order pending = buildPendingOrder();
        when(orderRepository.findByRazorpayOrderIdForUpdate("order_RzpTest01")).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> paymentService.verifyPayment(
                other,
                new VerifyPaymentRequest("order_RzpTest01", "pay_Test123", "sig")
        ))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void verifyPaymentIsIdempotentWhenOrderAlreadyPaid() {
        Order alreadyPaid = buildPendingOrder();
        alreadyPaid.setPaymentStatus("PAID");
        alreadyPaid.setRazorpayPaymentId("pay_AlreadyDone");
        alreadyPaid.setStatus(OrderStatus.PROCESSING);

        when(orderRepository.findByRazorpayOrderIdForUpdate("order_RzpTest01")).thenReturn(Optional.of(alreadyPaid));

        OrderResponse res = paymentService.verifyPayment(
                customer,
                new VerifyPaymentRequest("order_RzpTest01", "pay_AlreadyDone", "any_sig")
        );

        assertThat(res.paymentStatus()).isEqualTo("PAID");
        assertThat(res.razorpayPaymentId()).isEqualTo("pay_AlreadyDone");
        verify(productRepository, never()).findByIdForUpdate(anyLong());
        verify(productRepository, never()).save(any());
        verify(cartRepository, never()).save(any());
    }

    @Test
    void verifyPaymentRejectsWhenLockedStockDropsBelowOrderQuantity() {
        Order pending = buildPendingOrder(); // requests qty 2
        product.setStockQuantity(1); // simulated concurrent purchase left only 1
        String validSig = PaymentService.computeHmacSha256("order_RzpTest01|pay_Race01", TEST_KEY_SECRET);

        when(orderRepository.findByRazorpayOrderIdForUpdate("order_RzpTest01")).thenReturn(Optional.of(pending));
        when(productRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> paymentService.verifyPayment(
                customer,
                new VerifyPaymentRequest("order_RzpTest01", "pay_Race01", validSig)
        ))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Insufficient stock");

        assertThat(product.getStockQuantity()).isEqualTo(1);
        verify(productRepository, never()).save(any());
        verify(cartRepository, never()).save(any());
    }

    private Order buildPendingOrder() {
        Order order = new Order();
        order.setId(90L);
        order.setOrderNumber("PM-2026-TEST01");
        order.setCustomer(customer);
        order.setDeliveryAddress(address);
        order.setSubtotal(new BigDecimal("2398.00"));
        order.setDiscountAmount(new BigDecimal("480.00"));
        order.setDeliveryFee(BigDecimal.ZERO);
        order.setTotalAmount(new BigDecimal("1918.00"));
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus("PENDING");
        order.setPaymentMethod("RAZORPAY_TEST");
        order.setRazorpayOrderId("order_RzpTest01");
        order.addItem(new OrderItem(product, product.getName(), new BigDecimal("1199.00"), 2));
        return order;
    }
}
