package com.pawmart.backend.dto.order;

import com.pawmart.backend.dto.address.AddressRequest;
import jakarta.validation.Valid;

import jakarta.validation.constraints.Size;

/**
 * Accepts either an existing saved {@code addressId} OR an inline {@code deliveryAddress}
 * object which will be reused if an identical address already exists, otherwise saved.
 */
public record CreateOrderRequest(
        Long addressId,
        @Valid AddressRequest deliveryAddress,
        String promoCode,
        @Size(max = 500, message = "Delivery notes must be 500 characters or fewer.") String deliveryNotes
) {
    public CreateOrderRequest(Long addressId, AddressRequest deliveryAddress) {
        this(addressId, deliveryAddress, null, null);
    }

    public CreateOrderRequest(Long addressId, AddressRequest deliveryAddress, String promoCode) {
        this(addressId, deliveryAddress, promoCode, null);
    }
}
