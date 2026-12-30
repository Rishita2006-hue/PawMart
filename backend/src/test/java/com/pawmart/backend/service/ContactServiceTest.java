package com.pawmart.backend.service;

import com.pawmart.backend.dto.contact.ContactRequest;
import com.pawmart.backend.dto.contact.ContactResponse;
import com.pawmart.backend.entity.ContactMessage;
import com.pawmart.backend.repository.ContactMessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContactServiceTest {

    @Mock
    private ContactMessageRepository contactMessageRepository;

    private ContactService contactService;

    @BeforeEach
    void setUp() {
        contactService = new ContactService(contactMessageRepository);
    }

    @Test
    void submitMessageNormalizesEmailAndSaves() {
        when(contactMessageRepository.save(any(ContactMessage.class))).thenAnswer(inv -> {
            ContactMessage m = inv.getArgument(0);
            m.setId(12L);
            return m;
        });

        ContactResponse res = contactService.submitMessage(new ContactRequest(
                "  Rohan  ",
                "Rohan@Example.COM",
                "Product Question",
                "Do you carry medium harnesses for beagles?"
        ));

        assertThat(res.id()).isEqualTo(12L);
        assertThat(res.name()).isEqualTo("Rohan");
        assertThat(res.email()).isEqualTo("rohan@example.com");
    }
}
