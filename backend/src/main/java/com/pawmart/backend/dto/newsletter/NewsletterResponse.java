package com.pawmart.backend.dto.newsletter;

import com.pawmart.backend.entity.NewsletterSubscriber;

import java.time.Instant;

public record NewsletterResponse(
        Long id,
        String email,
        String message,
        Instant createdAt
) {
    public static NewsletterResponse from(NewsletterSubscriber sub) {
        return new NewsletterResponse(
                sub.getId(),
                sub.getEmail(),
                "Subscribed to the PawMart pack newsletter!",
                sub.getCreatedAt()
        );
    }
}
