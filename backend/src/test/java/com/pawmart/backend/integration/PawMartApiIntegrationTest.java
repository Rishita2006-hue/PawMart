package com.pawmart.backend.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pawmart.backend.entity.Role;
import com.pawmart.backend.entity.User;
import com.pawmart.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PawMartApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;

    @BeforeEach
    void ensureAdminUser() throws Exception {
        if (!userRepository.existsByEmailIgnoreCase("admin@test.pawmart")) {
            User admin = new User(
                    "Test Admin",
                    "admin@test.pawmart",
                    passwordEncoder.encode("adminPass123"),
                    "+91 90000 12345",
                    Role.ADMIN
            );
            userRepository.save(admin);
        }
        adminToken = loginAndGetToken("admin@test.pawmart", "adminPass123");
    }

    @Test
    void fullEcommerceAndSecurityFlowWorksEndToEnd() throws Exception {
        // 1. Admin endpoints reject unauthenticated access (401)
        mockMvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isUnauthorized());

        // 2. Register a CUSTOMER account and login
        String customerEmail = "cust_" + System.nanoTime() + "@pawmart.test";
        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Rohan Test",
                                "email", customerEmail,
                                "password", "rohanPass123",
                                "phone", "+91 98765 43210"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andReturn();
        String customerToken = objectMapper.readTree(regResult.getResponse().getContentAsString())
                .get("token").asText();

        // 3. Verify CUSTOMER is forbidden from admin endpoints (403)
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // 4. Admin creates a Category
        String uniqueCat = "Dog Treats " + System.nanoTime();
        MvcResult catResult = mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", uniqueCat,
                                "description", "Oven-baked treats"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long categoryId = objectMapper.readTree(catResult.getResponse().getContentAsString())
                .get("id").asLong();

        // 5. Public GET /api/categories works
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // 6. Admin creates, updates, and reads a Product
        MvcResult prodResult = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Peanut Butter Biscuits",
                                "description", "Crunchy xylitol-free bones",
                                "price", 699,
                                "discountPrice", 549,
                                "imageUrl", "/images/biscuits.jpg",
                                "categoryId", categoryId,
                                "stockQuantity", 15,
                                "rating", 4.9
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Peanut Butter Biscuits"))
                .andReturn();
        long productId = objectMapper.readTree(prodResult.getResponse().getContentAsString())
                .get("id").asLong();

        // Customer cannot create products (403)
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Blocked Product",
                                "price", 100,
                                "categoryId", categoryId,
                                "stockQuantity", 1
                        ))))
                .andExpect(status().isForbidden());

        // Admin updates product price & stock
        mockMvc.perform(put("/api/products/" + productId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Peanut Butter Biscuits (Pack)",
                                "description", "Updated pack",
                                "price", 799,
                                "discountPrice", 599,
                                "imageUrl", "/images/biscuits.jpg",
                                "categoryId", categoryId,
                                "stockQuantity", 20,
                                "rating", 4.9
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Peanut Butter Biscuits (Pack)"));

        // Public GET /api/products/{id} returns updated product
        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.discountPrice").value(599));

        // 7. Customer cart operations: add, update, read
        MvcResult addCartResult = mockMvc.perform(post("/api/cart/items")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", productId,
                                "quantity", 1
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.deliveryFee").value(99))
                .andReturn();
        long cartItemId = objectMapper.readTree(addCartResult.getResponse().getContentAsString())
                .get("items").get(0).get("id").asLong();

        // Increase quantity to 2 (2 * 599 = 1198 -> FREE delivery!)
        mockMvc.perform(put("/api/cart/items/" + cartItemId)
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("quantity", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(1198))
                .andExpect(jsonPath("$.deliveryFee").value(0));

        // 8. Customer places order from cart
        MvcResult orderResult = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "deliveryAddress", Map.of(
                                        "fullName", "Rohan Test",
                                        "phone", "+91 98765 43210",
                                        "streetAddress", "42 Indiranagar 12th Main",
                                        "city", "Bengaluru",
                                        "state", "Karnataka",
                                        "pincode", "560038",
                                        "label", "Home"
                                )
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.totalAmount").value(1198))
                .andReturn();
        long orderId = objectMapper.readTree(orderResult.getResponse().getContentAsString())
                .get("id").asLong();

        // Cart is now empty
        mockMvc.perform(get("/api/cart")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0));

        // Product stock decreased from 20 -> 18
        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(18));

        // 9. Customer retrieves own orders
        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(orderId));

        // 10. Admin dashboard, orders list, and status update succeed
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").isNumber())
                .andExpect(jsonPath("$.totalRevenue").isNumber());

        mockMvc.perform(get("/api/admin/orders")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        mockMvc.perform(put("/api/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SHIPPED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPED"));

        // 11. Admin soft-deletes product -> hidden from public GET
        mockMvc.perform(delete("/api/products/" + productId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isNotFound());
    }

    @Test
    void cartDeleteItemRemovesItCleanly() throws Exception {
        String email = "del_" + System.nanoTime() + "@pawmart.test";
        String token = registerAndGetToken(email, "pass12345");

        long catId = createCategory("Toys " + System.nanoTime());
        long prodId = createProduct("Squeaky Ball", catId, 399, 5);

        MvcResult added = mockMvc.perform(post("/api/cart/items")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("productId", prodId, "quantity", 1))))
                .andExpect(status().isCreated())
                .andReturn();
        long itemId = objectMapper.readTree(added.getResponse().getContentAsString())
                .get("items").get(0).get("id").asLong();

        mockMvc.perform(delete("/api/cart/items/" + itemId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0));
    }

    @Test
    void profileAddressesWishlistAndCartMergeEnforcePrivacyAndPersist() throws Exception {
        // Unauthenticated requests rejected (401)
        mockMvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/addresses")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/wishlist")).andExpect(status().isUnauthorized());

        String tokenA = registerAndGetToken("alice_" + System.nanoTime() + "@pawmart.test", "pass12345");
        String tokenB = registerAndGetToken("bob_" + System.nanoTime() + "@pawmart.test", "pass12345");

        long catId = createCategory("Grooming " + System.nanoTime());
        long prod1 = createProduct("Oatmeal Shampoo", catId, 699, 10);
        long prod2 = createProduct("Slicker Brush", catId, 799, 10);

        // 1. Profile GET & PUT
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Alice Doglover",
                                "phone", "+91 98111 22233",
                                "petName", "Muffin (Corgi)"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Doglover"))
                .andExpect(jsonPath("$.petName").value("Muffin (Corgi)"));

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.petName").value("Muffin (Corgi)"));

        // 2. Saved Addresses CRUD + privacy enforcement (403 for Bob)
        MvcResult addrRes = mockMvc.perform(post("/api/addresses")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Alice Doglover",
                                "phone", "+91 98111 22233",
                                "streetAddress", "21 Koramangala 4th Block",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "pincode", "560034",
                                "label", "Home"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isDefault").value(true))
                .andReturn();
        long addrId = objectMapper.readTree(addrRes.getResponse().getContentAsString())
                .get("id").asLong();

        mockMvc.perform(put("/api/addresses/" + addrId)
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Bob Hack",
                                "phone", "+91 99999 88888",
                                "streetAddress", "99 Nowhere",
                                "city", "Pune",
                                "state", "Maharashtra",
                                "pincode", "411001"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/addresses/" + addrId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/addresses/" + addrId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Alice Updated",
                                "phone", "+91 98111 22233",
                                "streetAddress", "22 Koramangala 4th Block",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "pincode", "560034",
                                "label", "Studio"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.label").value("Studio"));

        // 3. Wishlist add / private per customer / remove
        mockMvc.perform(post("/api/wishlist/" + prod1)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productId").value(prod1));

        mockMvc.perform(get("/api/wishlist")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/wishlist")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(delete("/api/wishlist/" + prod1)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        // 4. Guest cart merging sums overlapping qty and adds new item without duplicates
        mockMvc.perform(post("/api/cart/items")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("productId", prod1, "quantity", 2))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/cart/merge")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", java.util.List.of(
                                        Map.of("productId", prod1, "quantity", 1),
                                        Map.of("productId", prod2, "quantity", 1)
                                )
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(4))
                .andExpect(jsonPath("$.items.length()").value(2));

        // 5. Place order using saved addressId -> deleting that address returns 409 Conflict
        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "addressId", addrId,
                                "promoCode", "PAWLOVE20"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.promoCode").value("PAWLOVE20"));

        mockMvc.perform(delete("/api/addresses/" + addrId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isConflict());
    }

    @Test
    void adminCustomerDirectoryContactFormAndNewsletterWorkEndToEnd() throws Exception {
        String custEmail = "dir_" + System.nanoTime() + "@pawmart.test";
        String custToken = registerAndGetToken(custEmail, "pass12345");

        // 1. Admin Customer Directory access control (401 unauth, 403 customer, 200 admin)
        mockMvc.perform(get("/api/admin/customers")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/customers")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        MvcResult dirRes = mockMvc.perform(get("/api/admin/customers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andReturn();
        String dirBody = dirRes.getResponse().getContentAsString();
        assertThat(dirBody).contains(custEmail);
        assertThat(dirBody).doesNotContain("passwordHash");

        // 2. Contact form public submit + validation + ADMIN-only listing
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "M",
                                "email", "bad-email",
                                "subject", "Help",
                                "message", "short"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Meera Nair",
                                "email", "meera@pawmart.test",
                                "subject", "Nutrition",
                                "message", "Which puppy food is best for a 4 month old Shih Tzu?"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("meera@pawmart.test"));

        mockMvc.perform(get("/api/admin/messages")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/messages")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subject").value("Nutrition"));

        // 3. Newsletter public subscribe + validation + duplicate 409
        String subEmail = "sub_" + System.nanoTime() + "@pawmart.test";
        mockMvc.perform(post("/api/newsletter/subscribe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "not-an-email"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/newsletter/subscribe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", subEmail))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(subEmail));

        mockMvc.perform(post("/api/newsletter/subscribe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", subEmail))))
                .andExpect(status().isConflict());
    }

    @Test
    void supabaseGoogleAuthVerifiesJwtLinksAccountsAndProtectsAdmin() throws Exception {
        String testSecret = "pawmart-test-supabase-hs256-secret-key-at-least-32-bytes!";
        String issuer = "https://test-project.supabase.co/auth/v1";
        var key = io.jsonwebtoken.security.Keys.hmacShaKeyFor(
                testSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8)
        );

        String email = "google_" + System.nanoTime() + "@pawmart.test";
        String validToken = io.jsonwebtoken.Jwts.builder()
                .issuer(issuer)
                .audience().add("authenticated").and()
                .subject("supa-uid-123")
                .claim("email", email)
                .claim("email_verified", true)
                .claim("user_metadata", Map.of("full_name", "Google Pup Lover"))
                .issuedAt(new java.util.Date())
                .expiration(new java.util.Date(System.currentTimeMillis() + 600_000))
                .signWith(key)
                .compact();

        // 1. New Google user created in DB
        MvcResult firstRes = mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", validToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
                .andReturn();
        long firstUserId = objectMapper.readTree(firstRes.getResponse().getContentAsString())
                .get("user").get("id").asLong();

        // 2. Logging in again with Google returns SAME user id (no duplicate!)
        MvcResult secondRes = mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", validToken))))
                .andExpect(status().isOk())
                .andReturn();
        long secondUserId = objectMapper.readTree(secondRes.getResponse().getContentAsString())
                .get("user").get("id").asLong();
        assertThat(secondUserId).isEqualTo(firstUserId);

        // 3. Unverified email rejected (401)
        String unverifiedToken = io.jsonwebtoken.Jwts.builder()
                .issuer(issuer)
                .audience().add("authenticated").and()
                .subject("supa-uid-unv")
                .claim("email", "unverified@pawmart.test")
                .claim("email_verified", false)
                .issuedAt(new java.util.Date())
                .expiration(new java.util.Date(System.currentTimeMillis() + 600_000))
                .signWith(key)
                .compact();
        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", unverifiedToken))))
                .andExpect(status().isUnauthorized());

        // 4. Wrong audience rejected (401)
        String wrongAudToken = io.jsonwebtoken.Jwts.builder()
                .issuer(issuer)
                .audience().add("anon").and()
                .subject("supa-uid-aud")
                .claim("email", "wrongaud@pawmart.test")
                .claim("email_verified", true)
                .issuedAt(new java.util.Date())
                .expiration(new java.util.Date(System.currentTimeMillis() + 600_000))
                .signWith(key)
                .compact();
        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", wrongAudToken))))
                .andExpect(status().isUnauthorized());

        // 5. Admin account rejected from Google login (401)
        String adminSpoofToken = io.jsonwebtoken.Jwts.builder()
                .issuer(issuer)
                .audience().add("authenticated").and()
                .subject("supa-uid-admin")
                .claim("email", "admin@test.pawmart")
                .claim("email_verified", true)
                .issuedAt(new java.util.Date())
                .expiration(new java.util.Date(System.currentTimeMillis() + 600_000))
                .signWith(key)
                .compact();
        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", adminSpoofToken))))
                .andExpect(status().isUnauthorized());

        // 5. Invalid/tampered token rejected (401)
        mockMvc.perform(post("/api/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("accessToken", "bad.jwt.token"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void healthEndpointIsPublicAndExposesOnlyStatusUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"status\":\"UP\"}", true));
    }

    @Test
    void paymentEndpointsRequireAuthAndExposeTestModeConfig() throws Exception {
        mockMvc.perform(get("/api/payments/config")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/payments/create-order")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("addressId", 1))))
                .andExpect(status().isUnauthorized());

        String token = registerAndGetToken("pay_" + System.nanoTime() + "@pawmart.test", "pass12345");
        mockMvc.perform(get("/api/payments/config")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mode").value("TEST"))
                .andExpect(jsonPath("$.razorpayConfigured").value(false));

        // When unconfigured, create-order fails clearly with HTTP 400 (never charges or silently succeeds)
        mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("addressId", 1))))
                .andExpect(status().isBadRequest());
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(node.get("token").asText()).isNotBlank();
        return node.get("token").asText();
    }

    private String registerAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cart Tester",
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
    }

    private long createCategory(String name) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", name))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private long createProduct(String name, long catId, int price, int stock) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "price", price,
                                "categoryId", catId,
                                "stockQuantity", stock
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }
}
