package com.pawmart.backend.controller;

import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.address.AddressResponse;
import com.pawmart.backend.security.AuthenticatedUserHelper;
import com.pawmart.backend.service.AddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final AddressService addressService;
    private final AuthenticatedUserHelper userHelper;

    public AddressController(AddressService addressService, AuthenticatedUserHelper userHelper) {
        this.addressService = addressService;
        this.userHelper = userHelper;
    }

    @GetMapping
    public ResponseEntity<List<AddressResponse>> getMyAddresses() {
        return ResponseEntity.ok(addressService.getAddresses(userHelper.getCurrentUser()));
    }

    @PostMapping
    public ResponseEntity<AddressResponse> createAddress(@Valid @RequestBody AddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(addressService.createAddress(userHelper.getCurrentUser(), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AddressResponse> updateAddress(
            @PathVariable Long id,
            @Valid @RequestBody AddressRequest request
    ) {
        return ResponseEntity.ok(addressService.updateAddress(userHelper.getCurrentUser(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAddress(@PathVariable Long id) {
        addressService.deleteAddress(userHelper.getCurrentUser(), id);
        return ResponseEntity.noContent().build();
    }
}
