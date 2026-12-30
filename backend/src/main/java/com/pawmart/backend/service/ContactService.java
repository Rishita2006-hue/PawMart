package com.pawmart.backend.service;

import com.pawmart.backend.dto.contact.ContactRequest;
import com.pawmart.backend.dto.contact.ContactResponse;
import com.pawmart.backend.entity.ContactMessage;
import com.pawmart.backend.repository.ContactMessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;

    public ContactService(ContactMessageRepository contactMessageRepository) {
        this.contactMessageRepository = contactMessageRepository;
    }

    @Transactional
    public ContactResponse submitMessage(ContactRequest request) {
        ContactMessage message = new ContactMessage(
                request.name().trim(),
                request.email().trim().toLowerCase(),
                request.subject().trim(),
                request.message().trim()
        );
        return ContactResponse.from(contactMessageRepository.save(message));
    }

    @Transactional(readOnly = true)
    public List<ContactResponse> getAllMessages() {
        return contactMessageRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ContactResponse::from)
                .toList();
    }
}
