package com.pawmart.backend.dto.order;

import com.pawmart.backend.dto.address.AddressResponse;
import com.pawmart.backend.entity.Order;
import com.pawmart.backend.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long customerId,
        String customerName,
        String customerEmail,
        AddressResponse deliveryAddress,
        String deliverySnapshot,
        String deliveryNotes,
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        String promoCode,
        BigDecimal discountAmount,
        BigDecimal deliveryFee,
        BigDecimal totalAmount,
        OrderStatus status,
        String paymentStatus,
        String paymentMethod,
        String razorpayOrderId,
        String razorpayPaymentId,
        Instant createdAt
) {
    public static OrderResponse from(Order order) {
        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomer().getId(),
                order.getCustomer().getName(),
                order.getCustomer().getEmail(),
                AddressResponse.from(order.getDeliveryAddress()),
                order.getDeliverySnapshot(),
                order.getDeliveryNotes(),
                order.getItems().stream().map(OrderItemResponse::from).toList(),
                order.getSubtotal(),
                order.getPromoCode(),
                order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO,
                order.getDeliveryFee(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getPaymentStatus() != null ? order.getPaymentStatus() : "UNPAID",
                order.getPaymentMethod() != null ? order.getPaymentMethod() : "LEGACY",
                order.getRazorpayOrderId(),
                order.getRazorpayPaymentId(),
                order.getCreatedAt()
        );
    }
}
