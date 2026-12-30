package com.pawmart.backend.service;

import com.pawmart.backend.dto.product.ProductRequest;
import com.pawmart.backend.dto.product.ProductResponse;
import com.pawmart.backend.entity.Category;
import com.pawmart.backend.entity.Product;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.CategoryRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private CategoryRepository categoryRepository;

    private ProductService productService;
    private Category dogFood;

    @BeforeEach
    void setUp() {
        productService = new ProductService(productRepository, categoryRepository);
        dogFood = new Category("Dog Food", "dog-food", "Nutritious food");
        dogFood.setId(1L);
    }

    @Test
    void createProductPersistsValidProduct() {
        ProductRequest req = new ProductRequest(
                "Chicken Kibble",
                "High protein kibble",
                new BigDecimal("1499.00"),
                new BigDecimal("1199.00"),
                "/img/food.jpg",
                1L,
                25,
                new BigDecimal("4.80"),
                true
        );
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(dogFood));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product p = inv.getArgument(0);
            p.setId(10L);
            return p;
        });

        ProductResponse res = productService.createProduct(req);

        assertThat(res.id()).isEqualTo(10L);
        assertThat(res.name()).isEqualTo("Chicken Kibble");
        assertThat(res.categorySlug()).isEqualTo("dog-food");
        assertThat(res.discountPrice()).isEqualByComparingTo("1199.00");
    }

    @Test
    void createProductRejectsDiscountHigherThanPrice() {
        ProductRequest req = new ProductRequest(
                "Bad Discount",
                "Test",
                new BigDecimal("500.00"),
                new BigDecimal("600.00"),
                null,
                1L,
                5,
                null,
                true
        );

        assertThatThrownBy(() -> productService.createProduct(req))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("lower than regular price");
        verify(productRepository, never()).save(any());
    }

    @Test
    void deleteProductSoftDeletesRecord() {
        Product existing = new Product();
        existing.setId(7L);
        existing.setActive(Boolean.TRUE);
        when(productRepository.findById(7L)).thenReturn(Optional.of(existing));

        productService.deleteProduct(7L);

        assertThat(existing.getActive()).isFalse();
        verify(productRepository).save(existing);
    }

    @Test
    void getProductByIdThrowsWhenMissing() {
        when(productRepository.findActiveById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
