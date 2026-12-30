package com.pawmart.backend.dto.contact;

import com.pawmart.backend.entity.ContactMessage;

import java.time.Instant;

public record ContactResponse(
        Long id,
        String name,
        String email,
        String subject,
        String message,
        Instant createdAt
) {
    public static ContactResponse from(ContactMessage entity) {
        return new ContactResponse(
                entity.getId(),
                entity.getName(),
                entity.getEmail(),
                entity.getSubject(),
                entity.getMessage(),
                entity.getCreatedAt()
        );
    }
}
