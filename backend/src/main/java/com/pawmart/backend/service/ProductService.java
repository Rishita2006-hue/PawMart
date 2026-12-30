package com.pawmart.backend.service;

import com.pawmart.backend.dto.product.ProductRequest;
import com.pawmart.backend.dto.product.ProductResponse;
import com.pawmart.backend.entity.Category;
import com.pawmart.backend.entity.Product;
import com.pawmart.backend.exception.BadRequestException;
import com.pawmart.backend.exception.ResourceNotFoundException;
import com.pawmart.backend.repository.CategoryRepository;
import com.pawmart.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getProducts(
            String categorySlug,
            String search,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String sort
    ) {
        String cleanCategory = (categorySlug == null || categorySlug.isBlank() || "all".equalsIgnoreCase(categorySlug))
                ? null
                : categorySlug.trim();
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();

        List<Product> products = productRepository.findActiveFiltered(cleanCategory, cleanSearch, minPrice, maxPrice);
        if (sort != null && !sort.isBlank()) {
            products = sortProducts(products, sort.trim().toLowerCase());
        }
        return products.stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findActiveById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
        return ProductResponse.from(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        validatePricing(request.price(), request.discountPrice());
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.categoryId()));

        Product product = new Product();
        applyRequest(product, request, category);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        validatePricing(request.price(), request.discountPrice());
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.categoryId()));

        applyRequest(product, request, category);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
        // Soft-delete preserves referential integrity for historical orders
        product.setActive(Boolean.FALSE);
        productRepository.save(product);
    }

    private void validatePricing(BigDecimal price, BigDecimal discountPrice) {
        if (discountPrice != null && discountPrice.compareTo(price) >= 0) {
            throw new BadRequestException("Discount price must be lower than regular price.");
        }
    }

    private void applyRequest(Product product, ProductRequest request, Category category) {
        product.setName(request.name().trim());
        product.setDescription(request.description() != null ? request.description().trim() : null);
        product.setPrice(request.price());
        product.setDiscountPrice(request.discountPrice());
        product.setImageUrl(request.imageUrl() != null ? request.imageUrl().trim() : null);
        product.setCategory(category);
        product.setStockQuantity(request.stockQuantity());
        product.setRating(request.rating() != null ? request.rating() : BigDecimal.valueOf(4.50));
        product.setActive(request.active() != null ? request.active() : Boolean.TRUE);
    }

    private List<Product> sortProducts(List<Product> products, String sort) {
        return switch (sort) {
            case "price-asc" -> products.stream()
                    .sorted(Comparator.comparing(Product::getEffectivePrice))
                    .toList();
            case "price-desc" -> products.stream()
                    .sorted(Comparator.comparing(Product::getEffectivePrice).reversed())
                    .toList();
            case "rating" -> products.stream()
                    .sorted(Comparator.comparing(Product::getRating).reversed())
                    .toList();
            default -> products;
        };
    }
}
