package com.pawmart.backend.service;

import com.pawmart.backend.dto.address.AddressRequest;
import com.pawmart.backend.dto.address.AddressResponse;
import com.pawmart.backend.entity.Address;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.AddressRepository;
import com.pawmart.backend.repository.OrderRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class AddressService {

    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;

    public AddressService(AddressRepository addressRepository, OrderRepository orderRepository) {
        this.addressRepository = addressRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> getAddresses(User user) {
        return addressRepository.findByUserId(user.getId()).stream()
                .sorted(Comparator.comparing(Address::getIsDefault).reversed()
                        .thenComparing(Address::getId, Comparator.reverseOrder()))
                .map(AddressResponse::from)
                .toList();
    }

    @Transactional
    public AddressResponse createAddress(User user, AddressRequest request) {
        List<Address> existing = addressRepository.findByUserId(user.getId());
        boolean makeDefault = existing.isEmpty() || Boolean.TRUE.equals(request.isDefault());

        if (makeDefault) {
            clearDefaultFlag(existing);
        }

        Address address = new Address();
        address.setUser(user);
        applyRequest(address, request);
        address.setIsDefault(makeDefault);
        return AddressResponse.from(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse updateAddress(User user, Long addressId, AddressRequest request) {
        Address address = findOwnedAddress(user, addressId);
        applyRequest(address, request);

        if (Boolean.TRUE.equals(request.isDefault())) {
            List<Address> others = addressRepository.findByUserId(user.getId());
            clearDefaultFlag(others);
            address.setIsDefault(Boolean.TRUE);
        }

        return AddressResponse.from(addressRepository.save(address));
    }

    @Transactional
    public void deleteAddress(User user, Long addressId) {
        Address address = findOwnedAddress(user, addressId);
        if (orderRepository.existsByDeliveryAddressId(addressId)) {
            throw new ConflictException(
                    "This address is linked to an existing order and cannot be deleted."
            );
        }

        boolean wasDefault = Boolean.TRUE.equals(address.getIsDefault());
        addressRepository.delete(address);

        if (wasDefault) {
            List<Address> remaining = addressRepository.findByUserId(user.getId());
            if (!remaining.isEmpty()) {
                Address nextDefault = remaining.get(0);
                nextDefault.setIsDefault(Boolean.TRUE);
                addressRepository.save(nextDefault);
            }
        }
    }

    private Address findOwnedAddress(User user, Long addressId) {
        Address address = addressRepository.findById(addressId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found with ID: " + addressId));
        if (!address.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to access this address.");
        }
        return address;
    }

    private void clearDefaultFlag(List<Address> addresses) {
        for (Address a : addresses) {
            if (Boolean.TRUE.equals(a.getIsDefault())) {
                a.setIsDefault(Boolean.FALSE);
                addressRepository.save(a);
            }
        }
    }

    private void applyRequest(Address address, AddressRequest request) {
        address.setFullName(request.fullName().trim());
        address.setPhone(request.phone().trim());
        address.setStreetAddress(request.streetAddress().trim());
        address.setCity(request.city().trim());
        address.setState(request.state().trim());
        address.setPincode(request.pincode().trim());
        address.setLabel(request.label() != null && !request.label().isBlank() ? request.label().trim() : "Home");
    }
}
