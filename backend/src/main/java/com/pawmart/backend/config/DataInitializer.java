package com.pawmart.backend.config;

import com.pawmart.backend.entity.Category;
import com.pawmart.backend.entity.Product;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.repository.CategoryRepository;
import com.pawmart.backend.repository.ProductRepository;
import com.pawmart.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Seeds starter categories and products when running against an empty database.
 * Never seeds hardcoded admin credentials — an initial admin is only created when
 * PAWMART_SEED_ADMIN_EMAIL and PAWMART_SEED_ADMIN_PASSWORD are explicitly supplied via env vars.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.catalog:true}")
    private boolean seedCatalog;

    @Value("${app.seed.admin-email:}")
    private String adminEmail;

    @Value("${app.seed.admin-password:}")
    private String adminPassword;

    @Value("${app.seed.admin-name:PawMart Admin}")
    private String adminName;

    public DataInitializer(
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedAdminFromEnvironment();
        if (seedCatalog && categoryRepository.count() == 0) {
            seedCategoriesAndProducts();
        }
    }

    private void seedAdminFromEnvironment() {
        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            return;
        }
        String cleanEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            return;
        }
        User admin = new User(
                adminName.trim(),
                cleanEmail,
                passwordEncoder.encode(adminPassword),
                null,
                Role.ADMIN
        );
        userRepository.save(admin);
        log.info("Initialized ADMIN user from environment configuration: {}", cleanEmail);
    }

    private void seedCategoriesAndProducts() {
        Category food = categoryRepository.save(new Category("Dog Food", "dog-food", "Wholesome kibble, puppy formulas & hearty wet meals."));
        Category toys = categoryRepository.save(new Category("Dog Toys", "dog-toys", "Plush squeakers, braided tug ropes & durable fetch toys."));
        Category treats = categoryRepository.save(new Category("Dog Treats", "dog-treats", "Oven-baked biscuits, dental chews & training bites."));
        Category accessories = categoryRepository.save(new Category("Accessories", "dog-accessories", "Waterproof collars, breathable harnesses & anti-slip bowls."));
        Category grooming = categoryRepository.save(new Category("Grooming Products", "grooming-products", "Gentle oatmeal shampoos, slicker brushes & paw balms."));
        Category beds = categoryRepository.save(new Category("Dog Beds", "dog-beds", "Cloud-soft bolsters, memory foam loungers & puppy mats."));

        List<Product> starters = List.of(
                createProduct("Chicken & Brown Rice Adult Kibble (3 kg)", "Slow-roasted free-range chicken with brown rice and prebiotic fibre.", "1499.00", "1199.00", "/images/food-chicken-kibble.jpg", food, 34, "4.90"),
                createProduct("Salmon & Sweet Potato Puppy Formula (2 kg)", "Grain-free small-bite kibble packed with wild salmon DHA.", "1599.00", "1299.00", "/images/food-puppy-salmon.jpg", food, 22, "4.80"),
                createProduct("Pastel Braided Cotton Tug Rope", "Washable natural cotton tug rope that gently flosses teeth.", "549.00", "449.00", "/images/treat-dental-chews.jpg", toys, 41, "4.80"),
                createProduct("Squeaky Plush Avocado Buddy", "Snuggly embroidered plush toy with crinkle belly and squeaker.", "799.00", "649.00", "/images/toy-plush-avocado.jpg", toys, 19, "4.90"),
                createProduct("Crunchy Peanut Butter Bone Biscuits (350g)", "Small-batch xylitol-free oven-baked dog biscuits.", "499.00", "399.00", "/images/treat-peanut-biscuits.jpg", treats, 60, "4.90"),
                createProduct("Comfort-Fit Padded Walk Harness", "No-pull breathable mesh harness with reflective night trim.", "1299.00", "999.00", "/images/acc-collar-mint.jpg", accessories, 27, "4.80"),
                createProduct("Soothing Oatmeal & Aloe Dog Shampoo (300 ml)", "pH-balanced botanical cleanser for itchy, sensitive skin.", "799.00", "699.00", "/images/extra-bath.jpg", grooming, 38, "4.90"),
                createProduct("Cloud Shag Orthopedic Dog Bed (Large)", "Deep-pile faux-fur calming bed with supportive foam base.", "3499.00", "2799.00", "/images/bed-cloud-new.jpg", beds, 11, "4.90")
        );

        productRepository.saveAll(starters);
        log.info("Seeded {} categories and {} starter products.", 6, starters.size());
    }

    private Product createProduct(
            String name,
            String description,
            String price,
            String discountPrice,
            String imageUrl,
            Category category,
            int stock,
            String rating
    ) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(description);
        p.setPrice(new BigDecimal(price));
        p.setDiscountPrice(discountPrice != null ? new BigDecimal(discountPrice) : null);
        p.setImageUrl(imageUrl);
        p.setCategory(category);
        p.setStockQuantity(stock);
        p.setRating(new BigDecimal(rating));
        p.setActive(Boolean.TRUE);
        return p;
    }
}
