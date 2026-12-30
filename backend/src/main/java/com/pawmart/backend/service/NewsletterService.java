package com.pawmart.backend.service;

import com.pawmart.backend.dto.newsletter.NewsletterRequest;
import com.pawmart.backend.dto.newsletter.NewsletterResponse;
import com.pawmart.backend.entity.NewsletterSubscriber;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.repository.NewsletterSubscriberRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NewsletterService {

    private final NewsletterSubscriberRepository subscriberRepository;

    public NewsletterService(NewsletterSubscriberRepository subscriberRepository) {
        this.subscriberRepository = subscriberRepository;
    }

    @Transactional
    public NewsletterResponse subscribe(NewsletterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (subscriberRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("This email is already subscribed to the PawMart newsletter.");
        }
        NewsletterSubscriber saved = subscriberRepository.save(new NewsletterSubscriber(email));
        return NewsletterResponse.from(saved);
    }
}
