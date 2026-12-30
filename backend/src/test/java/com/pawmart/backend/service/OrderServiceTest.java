package com.pawmart.backend.service;

import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.order.CreateOrderRequest;
import com.pawmart.backend.dto.order.OrderResponse;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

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

    private OrderService orderService;
    private User customer;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orderRepository,
                cartRepository,
                addressRepository,
                productRepository,
                cartService
        );
        customer = new User("Kavya", "kavya@example.com", "hash", "+91 99001 44556", Role.CUSTOMER);
        customer.setId(3L);
    }

    @Test
    void createOrderFailsWhenCartEmpty() {
        Cart emptyCart = new Cart(customer);
        when(cartRepository.findDetailedByUserId(3L)).thenReturn(Optional.of(emptyCart));

        assertThatThrownBy(() -> orderService.createOrder(customer, new CreateOrderRequest(null, sampleAddress())))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("cart is empty");
    }

    @Test
    void createOrderDecrementsStockClearsCartAndWaivesFreeDelivery() {
        Category beds = new Category("Dog Beds", "dog-beds", "Cozy");
        Product bed = new Product();
        bed.setId(9L);
        bed.setName("Cloud Shag Bed");
        bed.setPrice(new BigDecimal("2999.00"));
        bed.setDiscountPrice(new BigDecimal("2499.00"));
        bed.setStockQuantity(5);
        bed.setActive(true);
        bed.setCategory(beds);

        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, bed, 1));

        when(cartRepository.findDetailedByUserId(3L)).thenReturn(Optional.of(cart));
        when(productRepository.findByIdForUpdate(9L)).thenReturn(Optional.of(bed));
        when(addressRepository.findByUserId(3L)).thenReturn(List.of());
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> {
            Address a = inv.getArgument(0);
            a.setId(15L);
            return a;
        });
        when(cartService.calculateDeliveryFee(new BigDecimal("2499.00"))).thenReturn(BigDecimal.ZERO);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(50L);
            return o;
        });

        OrderResponse res = orderService.createOrder(customer, new CreateOrderRequest(null, sampleAddress()));

        assertThat(res.id()).isEqualTo(50L);
        assertThat(res.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(res.subtotal()).isEqualByComparingTo("2499.00");
        assertThat(res.deliveryFee()).isEqualByComparingTo("0");
        assertThat(res.totalAmount()).isEqualByComparingTo("2499.00");
        assertThat(bed.getStockQuantity()).isEqualTo(4);
        assertThat(cart.getItems()).isEmpty();
        verify(productRepository).save(bed);
        verify(cartRepository).save(cart);
    }

    @Test
    void createOrderAppliesPawLove20DiscountMatchingFrontendRounding() {
        Category treats = new Category("Dog Treats", "dog-treats", "Tasty");
        Product biscuits = new Product();
        biscuits.setId(4L);
        biscuits.setName("Peanut Butter Biscuits");
        biscuits.setPrice(new BigDecimal("1499.00"));
        biscuits.setDiscountPrice(new BigDecimal("1199.00"));
        biscuits.setStockQuantity(10);
        biscuits.setActive(true);
        biscuits.setCategory(treats);

        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, biscuits, 2)); // subtotal = 2398

        when(cartRepository.findDetailedByUserId(3L)).thenReturn(Optional.of(cart));
        when(productRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(biscuits));
        when(addressRepository.findByUserId(3L)).thenReturn(List.of());
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> {
            Address a = inv.getArgument(0);
            a.setId(16L);
            return a;
        });
        when(cartService.calculateDeliveryFee(new BigDecimal("2398.00"))).thenReturn(BigDecimal.ZERO);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(51L);
            return o;
        });

        OrderResponse res = orderService.createOrder(
                customer,
                new CreateOrderRequest(null, sampleAddress(), "pawlove20")
        );

        assertThat(res.promoCode()).isEqualTo("PAWLOVE20");
        assertThat(res.subtotal()).isEqualByComparingTo("2398.00");
        assertThat(res.discountAmount()).isEqualByComparingTo("480");
        assertThat(res.totalAmount()).isEqualByComparingTo("1918.00");
    }

    @Test
    void createOrderRejectsInvalidPromoCode() {
        Category treats = new Category("Dog Treats", "dog-treats", "Tasty");
        Product biscuits = new Product();
        biscuits.setId(4L);
        biscuits.setName("Peanut Butter Biscuits");
        biscuits.setPrice(new BigDecimal("499.00"));
        biscuits.setStockQuantity(10);
        biscuits.setActive(true);
        biscuits.setCategory(treats);

        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, biscuits, 1));

        when(cartRepository.findDetailedByUserId(3L)).thenReturn(Optional.of(cart));
        when(productRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(biscuits));
        when(addressRepository.findByUserId(3L)).thenReturn(List.of());
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThatThrownBy(() -> orderService.createOrder(
                customer,
                new CreateOrderRequest(null, sampleAddress(), "FAKECODE")
        ))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid promo code");
    }

    @Test
    void createOrderReusesMatchingAddressAndSavesDeliveryNotes() {
        Category treats = new Category("Dog Treats", "dog-treats", "Tasty");
        Product biscuits = new Product();
        biscuits.setId(4L);
        biscuits.setName("Peanut Butter Biscuits");
        biscuits.setPrice(new BigDecimal("499.00"));
        biscuits.setStockQuantity(10);
        biscuits.setActive(true);
        biscuits.setCategory(treats);

        Address existing = new Address();
        existing.setId(22L);
        existing.setUser(customer);
        existing.setFullName("  kavya reddy ");
        existing.setPhone("+91 99001 44556");
        existing.setStreetAddress("9 Jubilee Hills Road");
        existing.setCity("hyderabad");
        existing.setState("Telangana");
        existing.setPincode("500033");

        Cart cart = new Cart(customer);
        cart.addItem(new CartItem(cart, biscuits, 1));

        when(cartRepository.findDetailedByUserId(3L)).thenReturn(Optional.of(cart));
        when(productRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(biscuits));
        when(addressRepository.findByUserId(3L)).thenReturn(List.of(existing));
        when(cartService.calculateDeliveryFee(new BigDecimal("499.00"))).thenReturn(new BigDecimal("99.00"));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(52L);
            return o;
        });

        OrderResponse res = orderService.createOrder(
                customer,
                new CreateOrderRequest(null, sampleAddress(), null, "  Ring the bell twice  ")
        );

        assertThat(res.deliveryAddress().id()).isEqualTo(22L);
        assertThat(res.deliveryNotes()).isEqualTo("Ring the bell twice");
        verify(addressRepository, org.mockito.Mockito.never()).save(any(Address.class));
    }

    @Test
    void orderResponseMapsLegacyNullPaymentFieldsToUnpaidAndLegacy() {
        Address addr = new Address();
        addr.setId(1L);
        addr.setFullName("Legacy User");
        addr.setPhone("+91 90000 00000");
        addr.setStreetAddress("1 Old St");
        addr.setCity("Bengaluru");
        addr.setState("Karnataka");
        addr.setPincode("560001");

        Order legacy = new Order();
        legacy.setId(1L);
        legacy.setOrderNumber("PM-2026-LEGACY");
        legacy.setCustomer(customer);
        legacy.setDeliveryAddress(addr);
        legacy.setSubtotal(new BigDecimal("999.00"));
        legacy.setDeliveryFee(BigDecimal.ZERO);
        legacy.setTotalAmount(new BigDecimal("999.00"));
        legacy.setStatus(OrderStatus.PENDING);
        legacy.setPaymentStatus(null);
        legacy.setPaymentMethod(null);

        OrderResponse res = OrderResponse.from(legacy);
        assertThat(res.paymentStatus()).isEqualTo("UNPAID");
        assertThat(res.paymentMethod()).isEqualTo("LEGACY");
    }

    private AddressRequest sampleAddress() {
        return new AddressRequest(
                "Kavya Reddy",
                "+91 99001 44556",
                "9 Jubilee Hills Road",
                "Hyderabad",
                "Telangana",
                "500033",
                "Home"
        );
    }
}
