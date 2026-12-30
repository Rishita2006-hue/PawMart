package com.pawmart.backend.dto.payment;

import java.math.BigDecimal;

public record CreatePaymentOrderResponse(
        Long orderId,
        String orderNumber,
        String razorpayOrderId,
        long amountPaise,
        String currency,
        String keyId,
        BigDecimal subtotal,
        String promoCode,
        BigDecimal discountAmount,
        BigDecimal deliveryFee,
        BigDecimal totalAmount
) {
}
