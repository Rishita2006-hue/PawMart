package com.pawmart.backend.service;

import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.address.AddressResponse;
import com.pawmart.backend.entity.Address;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.repository.AddressRepository;
import com.pawmart.backend.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AddressServiceTest {

    @Mock
    private AddressRepository addressRepository;
    @Mock
    private OrderRepository orderRepository;

    private AddressService addressService;
    private User owner;
    private User intruder;

    @BeforeEach
    void setUp() {
        addressService = new AddressService(addressRepository, orderRepository);
        owner = new User("Owner", "owner@test.com", "hash", "+91 98765 00001", Role.CUSTOMER);
        owner.setId(1L);
        intruder = new User("Other", "other@test.com", "hash", "+91 98765 00002", Role.CUSTOMER);
        intruder.setId(2L);
    }

    @Test
    void firstAddressAutomaticallyBecomesDefault() {
        when(addressRepository.findByUserId(1L)).thenReturn(List.of());
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> {
            Address a = inv.getArgument(0);
            a.setId(10L);
            return a;
        });

        AddressResponse created = addressService.createAddress(owner, sampleRequest("Home", false));

        assertThat(created.id()).isEqualTo(10L);
        assertThat(created.isDefault()).isTrue();
    }

    @Test
    void updateRejectsAddressOwnedByAnotherCustomer() {
        Address owned = new Address();
        owned.setId(10L);
        owned.setUser(owner);
        when(addressRepository.findById(10L)).thenReturn(Optional.of(owned));

        assertThatThrownBy(() -> addressService.updateAddress(intruder, 10L, sampleRequest("Hack", false)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void deleteRejectsAddressLinkedToExistingOrder() {
        Address owned = new Address();
        owned.setId(10L);
        owned.setUser(owner);
        when(addressRepository.findById(10L)).thenReturn(Optional.of(owned));
        when(orderRepository.existsByDeliveryAddressId(10L)).thenReturn(true);

        assertThatThrownBy(() -> addressService.deleteAddress(owner, 10L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("existing order");
    }

    @Test
    void deleteRemovesUnlinkedAddressAndPromotesRemainingDefault() {
        Address addr1 = new Address();
        addr1.setId(10L);
        addr1.setUser(owner);
        addr1.setIsDefault(true);

        Address addr2 = new Address();
        addr2.setId(11L);
        addr2.setUser(owner);
        addr2.setIsDefault(false);

        when(addressRepository.findById(10L)).thenReturn(Optional.of(addr1));
        when(orderRepository.existsByDeliveryAddressId(10L)).thenReturn(false);
        when(addressRepository.findByUserId(1L)).thenReturn(List.of(addr2));

        addressService.deleteAddress(owner, 10L);

        verify(addressRepository).delete(addr1);
        assertThat(addr2.getIsDefault()).isTrue();
        verify(addressRepository).save(addr2);
    }

    private AddressRequest sampleRequest(String label, boolean isDefault) {
        return new AddressRequest(
                "Owner Name",
                "+91 98765 00001",
                "12 Main Road",
                "Bengaluru",
                "Karnataka",
                "560038",
                label,
                isDefault
        );
    }
}
