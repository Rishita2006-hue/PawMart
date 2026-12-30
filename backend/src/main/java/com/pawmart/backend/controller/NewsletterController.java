package com.pawmart.backend.controller;

import com.pawmart.backend.dto.newsletter.NewsletterRequest;
import com.pawmart.backend.dto.newsletter.NewsletterResponse;
import com.pawmart.backend.service.NewsletterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/newsletter")
public class NewsletterController {

    private final NewsletterService newsletterService;

    public NewsletterController(NewsletterService newsletterService) {
        this.newsletterService = newsletterService;
    }

    @PostMapping("/subscribe")
    public ResponseEntity<NewsletterResponse> subscribe(@Valid @RequestBody NewsletterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(newsletterService.subscribe(request));
    }
}
