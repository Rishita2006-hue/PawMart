package com.pawmart.backend.controller;

import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.dto.payment.CreatePaymentOrderRequest;
import com.pawmart.backend.dto.payment.CreatePaymentOrderResponse;
import com.pawmart.backend.dto.payment.VerifyPaymentRequest;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final AuthenticatedUserHelper userHelper;

    public PaymentController(PaymentService paymentService, AuthenticatedUserHelper userHelper) {
        this.paymentService = paymentService;
        this.userHelper = userHelper;
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getPaymentConfig() {
        return ResponseEntity.ok(Map.of(
                "razorpayConfigured", paymentService.isConfigured(),
                "mode", "TEST"
        ));
    }

    @PostMapping("/create-order")
    public ResponseEntity<CreatePaymentOrderResponse> createOrder(
            @Valid @RequestBody CreatePaymentOrderRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.createRazorpayOrder(userHelper.getCurrentUser(), request));
    }

    @PostMapping("/verify")
    public ResponseEntity<OrderResponse> verifyPayment(@Valid @RequestBody VerifyPaymentRequest request) {
        return ResponseEntity.ok(paymentService.verifyPayment(userHelper.getCurrentUser(), request));
    }

    @PostMapping("/failed")
    public ResponseEntity<Void> markFailed(@RequestBody Map<String, String> payload) {
        String rzpOrderId = payload.get("razorpayOrderId");
        if (rzpOrderId != null && !rzpOrderId.isBlank()) {
            paymentService.markPaymentFailed(userHelper.getCurrentUser(), rzpOrderId);
        }
        return ResponseEntity.noContent().build();
    }
}
