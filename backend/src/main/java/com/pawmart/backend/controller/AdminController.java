package com.pawmart.backend.controller;

import com.pawmart.backend.dto.admin.AdminCustomerResponse;
import com.pawmart.backend.dto.admin.DashboardResponse;
import com.pawmart.backend.dto.contact.ContactResponse;
import com.pawmart.backend.dto.order.OrderResponse;
import com.pawmart.backend.dto.order.UpdateOrderStatusRequest;
import com.pawmart.backend.service.AdminService;
import com.pawmart.backend.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final ContactService contactService;

    public AdminController(AdminService adminService, ContactService contactService) {
        this.adminService = adminService;
        this.contactService = contactService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/customers")
    public ResponseEntity<List<AdminCustomerResponse>> getCustomers() {
        return ResponseEntity.ok(adminService.getCustomers());
    }

    @GetMapping("/messages")
    public ResponseEntity<List<ContactResponse>> getContactMessages() {
        return ResponseEntity.ok(contactService.getAllMessages());
    }

    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {
        return ResponseEntity.ok(adminService.getAllOrders());
    }

    @PutMapping("/orders/{id}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ResponseEntity.ok(adminService.updateOrderStatus(id, request.status()));
    }
}
