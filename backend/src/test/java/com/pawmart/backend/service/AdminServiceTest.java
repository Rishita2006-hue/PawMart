package com.pawmart.backend.service;

import com.pawmart.backend.dto.admin.AdminCustomerResponse;
import com.pawmart.backend.dto.admin.DashboardResponse;
import com.pawmart.backend.entity.*;
import com.pawmart.backend.repository.OrderRepository;
import com.pawmart.backend.repository.ProductRepository;
import com.pawmart.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private UserRepository userRepository;

    private AdminService adminService;

    @BeforeEach
    void setUp() {
        adminService = new AdminService(productRepository, orderRepository, userRepository);
    }

    @Test
    void getDashboardUsesPaidRevenueExcludingCancelled() {
        when(productRepository.countByActiveTrue()).thenReturn(8L);
        when(productRepository.countByActiveTrueAndStockQuantityLessThanEqual(10)).thenReturn(1L);
        when(orderRepository.count()).thenReturn(5L);
        when(orderRepository.countByStatus(OrderStatus.PENDING)).thenReturn(3L);
        when(userRepository.countByRole(Role.CUSTOMER)).thenReturn(2L);
        when(orderRepository.sumPaidRevenueExcludingStatus(OrderStatus.CANCELLED))
                .thenReturn(new BigDecimal("2097.00"));
        when(orderRepository.findAllDetailed()).thenReturn(List.of());

        DashboardResponse dashboard = adminService.getDashboard();

        assertThat(dashboard.totalRevenue()).isEqualByComparingTo("2097.00");
        verify(orderRepository).sumPaidRevenueExcludingStatus(OrderStatus.CANCELLED);
    }

    @Test
    void getCustomersCountsOnlyPaidNonCancelledOrdersInTotalSpent() {
        User customer = new User("Rishita", "rishita@pawmart.test", "hash", "+91 90000 00001", Role.CUSTOMER);
        customer.setId(5L);

        Order paidOrder = order(1L, customer, "2097.00", "PAID", OrderStatus.PROCESSING);
        Order failedOrder = order(2L, customer, "1199.00", "FAILED", OrderStatus.PENDING);
        Order simulatedOrder = order(3L, customer, "548.00", "SIMULATED", OrderStatus.PENDING);
        Order pendingOrder = order(4L, customer, "499.00", "PENDING", OrderStatus.PENDING);
        Order unpaidLegacyOrder = order(5L, customer, "1199.00", null, OrderStatus.PENDING);
        Order cancelledPaidOrder = order(6L, customer, "999.00", "PAID", OrderStatus.CANCELLED);

        when(userRepository.findAll()).thenReturn(List.of(customer));
        when(orderRepository.findAllDetailed()).thenReturn(List.of(
                paidOrder, failedOrder, simulatedOrder, pendingOrder, unpaidLegacyOrder, cancelledPaidOrder
        ));

        List<AdminCustomerResponse> customers = adminService.getCustomers();

        assertThat(customers).hasSize(1);
        assertThat(customers.getFirst().orderCount()).isEqualTo(6);
        assertThat(customers.getFirst().totalSpent()).isEqualByComparingTo("2097.00");
    }

    @Test
    void updateOrderStatusRejectsInvalidTransitions() {
        User customer = new User("Rishita", "rishita@pawmart.test", "hash", "+91 90000 00001", Role.CUSTOMER);
        customer.setId(5L);

        Order delivered = order(1L, customer, "2097.00", "PAID", OrderStatus.DELIVERED);
        when(orderRepository.findDetailedById(1L)).thenReturn(java.util.Optional.of(delivered));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> adminService.updateOrderStatus(1L, OrderStatus.PENDING)
        ).isInstanceOf(com.pawmart.backend.exception.BadRequestException.class);

        Order cancelled = order(2L, customer, "548.00", "SIMULATED", OrderStatus.CANCELLED);
        when(orderRepository.findDetailedById(2L)).thenReturn(java.util.Optional.of(cancelled));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> adminService.updateOrderStatus(2L, OrderStatus.PROCESSING)
        ).isInstanceOf(com.pawmart.backend.exception.BadRequestException.class);

        Order failed = order(3L, customer, "548.00", "FAILED", OrderStatus.PENDING);
        when(orderRepository.findDetailedById(3L)).thenReturn(java.util.Optional.of(failed));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> adminService.updateOrderStatus(3L, OrderStatus.SHIPPED)
        ).isInstanceOf(com.pawmart.backend.exception.BadRequestException.class);

        Order processing = order(4L, customer, "1199.00", "PAID", OrderStatus.PROCESSING);
        when(orderRepository.findDetailedById(4L)).thenReturn(java.util.Optional.of(processing));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> adminService.updateOrderStatus(4L, OrderStatus.PENDING)
        ).isInstanceOf(com.pawmart.backend.exception.BadRequestException.class);

        Order shipped = order(5L, customer, "1199.00", "PAID", OrderStatus.SHIPPED);
        when(orderRepository.findDetailedById(5L)).thenReturn(java.util.Optional.of(shipped));
        org.assertj.core.api.Assertions.assertThatThrownBy(
                () -> adminService.updateOrderStatus(5L, OrderStatus.PROCESSING)
        ).isInstanceOf(com.pawmart.backend.exception.BadRequestException.class);
    }

    @Test
    void updateOrderStatusAllowsValidForwardTransitionAndSameStatus() {
        User customer = new User("Rishita", "rishita@pawmart.test", "hash", "+91 90000 00001", Role.CUSTOMER);
        customer.setId(5L);
        Address addr = new Address();
        addr.setId(10L);
        addr.setFullName("Rishita");
        addr.setPhone("+91 90000 00001");
        addr.setStreetAddress("1 Main St");
        addr.setCity("Bengaluru");
        addr.setState("Karnataka");
        addr.setPincode("560001");

        Order processing = order(10L, customer, "2097.00", "PAID", OrderStatus.PROCESSING);
        processing.setDeliveryAddress(addr);
        processing.setSubtotal(new BigDecimal("2097.00"));
        processing.setDeliveryFee(BigDecimal.ZERO);

        when(orderRepository.findDetailedById(10L)).thenReturn(java.util.Optional.of(processing));
        when(orderRepository.save(processing)).thenReturn(processing);

        var res = adminService.updateOrderStatus(10L, OrderStatus.SHIPPED);
        assertThat(res.status()).isEqualTo(OrderStatus.SHIPPED);

        var same = adminService.updateOrderStatus(10L, OrderStatus.SHIPPED);
        assertThat(same.status()).isEqualTo(OrderStatus.SHIPPED);
    }

    private Order order(Long id, User customer, String total, String paymentStatus, OrderStatus status) {
        Order o = new Order();
        o.setId(id);
        o.setCustomer(customer);
        o.setTotalAmount(new BigDecimal(total));
        o.setPaymentStatus(paymentStatus);
        o.setStatus(status);
        return o;
    }
}
