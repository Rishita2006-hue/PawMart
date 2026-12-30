package com.pawmart.backend.repository;

import com.pawmart.backend.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category c
            WHERE p.active = true
              AND (CAST(:categorySlug AS string) IS NULL OR LOWER(c.slug) = LOWER(CAST(:categorySlug AS string)))
              AND (CAST(:search AS string) IS NULL
                   OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))
                   OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))
              AND (:minPrice IS NULL OR COALESCE(p.discountPrice, p.price) >= :minPrice)
              AND (:maxPrice IS NULL OR COALESCE(p.discountPrice, p.price) <= :maxPrice)
            """)
    List<Product> findActiveFiltered(
            @Param("categorySlug") String categorySlug,
            @Param("search") String search,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice
    );

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id AND p.active = true")
    Optional<Product> findActiveById(@Param("id") Long id);

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    long countByActiveTrue();

    long countByActiveTrueAndStockQuantityLessThanEqual(Integer threshold);
}
