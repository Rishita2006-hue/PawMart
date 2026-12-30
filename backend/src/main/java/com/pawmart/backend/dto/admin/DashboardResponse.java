package com.pawmart.backend.dto.admin;

import com.pawmart.backend.dto.order.OrderResponse;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalProducts,
        long lowStockProducts,
        long totalOrders,
        long pendingOrders,
        long totalCustomers,
        BigDecimal totalRevenue,
        List<OrderResponse> recentOrders
) {
}
