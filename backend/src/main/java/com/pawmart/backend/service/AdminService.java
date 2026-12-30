package com.pawmart.backend.service;

import com.pawmart.backend.dto.admin.AdminCustomerResponse;
import com.pawmart.backend.dto.admin.DashboardResponse;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.entity.Order;
import com.pawmart.backend.entity.OrderStatus;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.OrderRepository;
import com.pawmart.backend.repository.ProductRepository;
import com.pawmart.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public AdminService(
            ProductRepository productRepository,
            OrderRepository orderRepository,
            UserRepository userRepository
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard() {
        long totalProducts = productRepository.countByActiveTrue();
        long lowStockProducts = productRepository.countByActiveTrueAndStockQuantityLessThanEqual(10);
        long totalOrders = orderRepository.count();
        long pendingOrders = orderRepository.countByStatus(OrderStatus.PENDING);
        long totalCustomers = userRepository.countByRole(Role.CUSTOMER);
        BigDecimal totalRevenue = orderRepository.sumPaidRevenueExcludingStatus(OrderStatus.CANCELLED);

        List<OrderResponse> recentOrders = orderRepository.findAllDetailed().stream()
                .limit(5)
                .map(OrderResponse::from)
                .toList();

        return new DashboardResponse(
                totalProducts,
                lowStockProducts,
                totalOrders,
                pendingOrders,
                totalCustomers,
                totalRevenue != null ? totalRevenue : BigDecimal.ZERO,
                recentOrders
        );
    }

    @Transactional(readOnly = true)
    public List<AdminCustomerResponse> getCustomers() {
        List<Order> allOrders = orderRepository.findAllDetailed();
        Map<Long, List<Order>> ordersByCustomer = allOrders.stream()
                .collect(Collectors.groupingBy(o -> o.getCustomer().getId()));

        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .sorted(Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(u -> {
                    List<Order> custOrders = ordersByCustomer.getOrDefault(u.getId(), List.of());
                    BigDecimal spent = custOrders.stream()
                            .filter(o -> "PAID".equalsIgnoreCase(o.getPaymentStatus())
                                    && o.getStatus() != OrderStatus.CANCELLED)
                            .map(Order::getTotalAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new AdminCustomerResponse(
                            u.getId(),
                            u.getName(),
                            u.getEmail(),
                            u.getPhone(),
                            u.getPetName(),
                            u.getRole(),
                            u.getCreatedAt(),
                            custOrders.size(),
                            spent
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllDetailed().stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus status) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));
        validateStatusTransition(order, status);
        order.setStatus(status);
        return OrderResponse.from(orderRepository.save(order));
    }

    static void validateStatusTransition(Order order, OrderStatus target) {
        OrderStatus current = order.getStatus();
        if (current == target) {
            return;
        }
        if (current == OrderStatus.DELIVERED) {
            throw new BadRequestException("Delivered orders cannot change status.");
        }
        if (current == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cancelled orders cannot be reopened.");
        }
        if ("FAILED".equalsIgnoreCase(order.getPaymentStatus()) && target != OrderStatus.CANCELLED) {
            throw new BadRequestException("Failed payment orders can only be marked CANCELLED.");
        }
        if (current == OrderStatus.SHIPPED && (target == OrderStatus.PENDING || target == OrderStatus.PROCESSING)) {
            throw new BadRequestException("Cannot move a SHIPPED order back to " + target + ".");
        }
        if (current == OrderStatus.PROCESSING && target == OrderStatus.PENDING) {
            throw new BadRequestException("Cannot move a PROCESSING order back to PENDING.");
        }
    }
}
