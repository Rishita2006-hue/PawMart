package com.pawmart.backend.service;

import com.pawmart.backend.dto.newsletter.NewsletterRequest;
import com.pawmart.backend.dto.newsletter.NewsletterResponse;
import com.pawmart.backend.entity.NewsletterSubscriber;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.repository.NewsletterSubscriberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NewsletterServiceTest {

    @Mock
    private NewsletterSubscriberRepository subscriberRepository;

    private NewsletterService newsletterService;

    @BeforeEach
    void setUp() {
        newsletterService = new NewsletterService(subscriberRepository);
    }

    @Test
    void subscribeSavesNewEmailNormalized() {
        when(subscriberRepository.existsByEmailIgnoreCase("pup@example.com")).thenReturn(false);
        when(subscriberRepository.save(any(NewsletterSubscriber.class))).thenAnswer(inv -> {
            NewsletterSubscriber s = inv.getArgument(0);
            s.setId(4L);
            return s;
        });

        NewsletterResponse res = newsletterService.subscribe(new NewsletterRequest("Pup@Example.COM"));

        assertThat(res.id()).isEqualTo(4L);
        assertThat(res.email()).isEqualTo("pup@example.com");
    }

    @Test
    void subscribeRejectsDuplicateEmail() {
        when(subscriberRepository.existsByEmailIgnoreCase("pup@example.com")).thenReturn(true);

        assertThatThrownBy(() -> newsletterService.subscribe(new NewsletterRequest("pup@example.com")))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already subscribed");
        verify(subscriberRepository, never()).save(any());
    }
}
