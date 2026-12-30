package com.pawmart.backend.repository;

import com.pawmart.backend.entity.Order;
import com.pawmart.backend.entity.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.customer
            JOIN FETCH o.deliveryAddress
            LEFT JOIN FETCH o.items
            WHERE o.customer.id = :customerId
            ORDER BY o.createdAt DESC
            """)
    List<Order> findDetailedByCustomerId(@Param("customerId") Long customerId);

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.customer
            JOIN FETCH o.deliveryAddress
            LEFT JOIN FETCH o.items
            ORDER BY o.createdAt DESC
            """)
    List<Order> findAllDetailed();

    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.customer
            JOIN FETCH o.deliveryAddress
            LEFT JOIN FETCH o.items
            WHERE o.id = :id
            """)
    Optional<Order> findDetailedById(@Param("id") Long id);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status <> :excluded")
    BigDecimal sumRevenueExcludingStatus(@Param("excluded") OrderStatus excluded);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE UPPER(o.paymentStatus) = 'PAID' AND o.status <> :excluded")
    BigDecimal sumPaidRevenueExcludingStatus(@Param("excluded") OrderStatus excluded);

    long countByStatus(OrderStatus status);

    @Query("""
            SELECT o FROM Order o
            JOIN FETCH o.customer
            JOIN FETCH o.deliveryAddress
            LEFT JOIN FETCH o.items
            WHERE o.razorpayOrderId = :razorpayOrderId
            """)
    Optional<Order> findDetailedByRazorpayOrderId(@Param("razorpayOrderId") String razorpayOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.razorpayOrderId = :razorpayOrderId")
    Optional<Order> findByRazorpayOrderIdForUpdate(@Param("razorpayOrderId") String razorpayOrderId);

    boolean existsByDeliveryAddressId(Long deliveryAddressId);
}
