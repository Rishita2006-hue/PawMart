package com.pawmart.backend.service;

import com.pawmart.backend.dto.category.CategoryRequest;
import com.pawmart.backend.dto.category.CategoryResponse;
import com.pawmart.backend.entity.Category;
import com.pawmart.backend.exception.ConflictException;
import com.pawmart.backend.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.name().trim();
        String slug = (request.slug() == null || request.slug().isBlank())
                ? toSlug(name)
                : toSlug(request.slug());

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Category with name '" + name + "' already exists.");
        }
        if (categoryRepository.existsBySlugIgnoreCase(slug)) {
            throw new ConflictException("Category with slug '" + slug + "' already exists.");
        }

        Category category = new Category(
                name,
                slug,
                request.description() != null ? request.description().trim() : null
        );
        return CategoryResponse.from(categoryRepository.save(category));
    }

    private String toSlug(String raw) {
        return raw.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }
}
