package com.pawmart.backend.dto.address;

import com.pawmart.backend.entity.Address;

public record AddressResponse(
        Long id,
        String label,
        String fullName,
        String phone,
        String streetAddress,
        String city,
        String state,
        String pincode,
        Boolean isDefault
) {
    public static AddressResponse from(Address address) {
        return new AddressResponse(
                address.getId(),
                address.getLabel(),
                address.getFullName(),
                address.getPhone(),
                address.getStreetAddress(),
                address.getCity(),
                address.getState(),
                address.getPincode(),
                address.getIsDefault()
        );
    }
}
