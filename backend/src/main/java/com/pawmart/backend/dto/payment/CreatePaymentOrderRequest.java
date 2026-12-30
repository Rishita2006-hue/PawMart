package com.pawmart.backend.dto.payment;

import com.pawmart.backend.dto.address.AddressRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

public record CreatePaymentOrderRequest(
        Long addressId,
        @Valid AddressRequest deliveryAddress,
        String promoCode,
        @Size(max = 500, message = "Delivery notes must be 500 characters or fewer.") String deliveryNotes
) {
    public CreatePaymentOrderRequest(Long addressId, AddressRequest deliveryAddress, String promoCode) {
        this(addressId, deliveryAddress, promoCode, null);
    }
}
