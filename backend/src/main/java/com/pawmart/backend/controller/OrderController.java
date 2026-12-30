package com.pawmart.backend.controller;

import com.pawmart.backend.dto.order.CreateOrderRequest;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final AuthenticatedUserHelper userHelper;

    public OrderController(OrderService orderService, AuthenticatedUserHelper userHelper) {
        this.orderService = orderService;
        this.userHelper = userHelper;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.createOrder(userHelper.getCurrentUser(), request));
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getMyOrders() {
        return ResponseEntity.ok(orderService.getOrdersForUser(userHelper.getCurrentUser()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(userHelper.getCurrentUser(), id));
    }
}
