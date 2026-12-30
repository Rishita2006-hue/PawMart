package com.pawmart.backend.dto.address;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @NotBlank(message = "Recipient full name is required")
        @Size(max = 120)
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Size(min = 10, max = 25, message = "Enter a valid phone number")
        String phone,

        @NotBlank(message = "Street address is required")
        @Size(max = 255)
        String streetAddress,

        @NotBlank(message = "City is required")
        @Size(max = 100)
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100)
        String state,

        @NotBlank(message = "Pincode is required")
        @Pattern(regexp = "\\d{6}", message = "Pincode must be a valid 6-digit Indian pincode")
        String pincode,

        @Size(max = 40)
        String label,

        Boolean isDefault
) {
    public AddressRequest(
            String fullName,
            String phone,
            String streetAddress,
            String city,
            String state,
            String pincode,
            String label
    ) {
        this(fullName, phone, streetAddress, city, state, pincode, label, null);
    }
}
