package com.pawmart.backend.repository;

import com.pawmart.backend.entity.WishlistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WishlistItemRepository extends JpaRepository<WishlistItem, Long> {

    @Query("""
            SELECT w FROM WishlistItem w
            JOIN FETCH w.product p
            JOIN FETCH p.category
            WHERE w.user.id = :userId AND p.active = true
            ORDER BY w.createdAt DESC
            """)
    List<WishlistItem> findDetailedByUserId(@Param("userId") Long userId);

    Optional<WishlistItem> findByUserIdAndProductId(Long userId, Long productId);

    boolean existsByUserIdAndProductId(Long userId, Long productId);
}
