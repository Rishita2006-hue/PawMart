# PawMart Backend (Java 21 · Spring Boot · PostgreSQL)

Clean, layered REST API backend for the **PawMart** dog products e-commerce platform. Designed to integrate cleanly with the existing React + Vite frontend in the parent directory without modifying it yet.

---

## 1. Architecture

```text
backend/
├── pom.xml
├── .env.example
├── README.md
└── src/
    ├── main/
    │   ├── java/com/pawmart/backend/
    │   │   ├── PawMartBackendApplication.java
    │   │   ├── config/          # CORS (Vite), JWT properties, optional catalog/admin seeder
    │   │   ├── controller/      # Thin REST controllers (validation + HTTP mapping)
    │   │   ├── dto/             # Java records with Jakarta Bean Validation
    │   │   ├── entity/          # JPA entities: User, Product, Category, Cart, CartItem, Order, OrderItem, Address
    │   │   ├── exception/       # Custom exceptions + GlobalExceptionHandler (structured JSON errors)
    │   │   ├── repository/      # Spring Data JPA repositories
    │   │   ├── security/        # Stateless JWT filter, BCrypt, RBAC, 401/403 JSON handlers
    │   │   └── service/         # Business logic, stock checks, delivery fee calculation, ownership checks
    │   └── resources/
    │       ├── application.yml
    │       └── application-dev.yml
    └── test/
        ├── java/com/pawmart/backend/
        │   ├── service/         # Unit tests (JUnit 5 + Mockito)
        │   └── integration/     # Full MockMvc API & security integration tests
        └── resources/
            └── application-test.yml
```

### Database Schema (PostgreSQL: `pawmart`)
- **`users`**: `id`, `name`, `email` (unique), `password_hash` (BCrypt), `phone`, `role` (`CUSTOMER` | `ADMIN`), timestamps
- **`categories`**: `id`, `name` (unique), `slug` (unique), `description`, timestamps
- **`products`**: `id`, `name`, `description`, `price`, `discount_price`, `image_url`, `category_id` (FK), `stock_quantity`, `rating`, `active`, timestamps *(soft-delete sets `active = false` to preserve order history)*
- **`addresses`**: `id`, `user_id` (FK), `label`, `full_name`, `phone`, `street_address`, `city`, `state`, `pincode`, `is_default`, timestamps
- **`carts`**: `id`, `user_id` (unique FK), timestamps
- **`cart_items`**: `id`, `cart_id` (FK), `product_id` (FK), `quantity`, unique `(cart_id, product_id)`, timestamps
- **`orders`**: `id`, `order_number` (unique), `customer_id` (FK), `delivery_address_id` (FK), `delivery_snapshot`, `subtotal`, `delivery_fee`, `total_amount`, `status` (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`), timestamps
- **`order_items`**: `id`, `order_id` (FK), `product_id` (FK), `product_name`, `unit_price`, `quantity`, `line_total`, created timestamp

---

## 2. Prerequisites

Required tools:
- **Java 21** (OpenJDK 21)
- **Maven 3.9+**
- **PostgreSQL 15+**

### Installing on macOS (Homebrew)
If any prerequisite is missing, install it with:

```bash
brew install openjdk@21 maven postgresql@16
brew services start postgresql@16
```

Point your shell to Java 21 (optional if Java 21 is not already default):

```bash
export JAVA_HOME="$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$(brew --prefix postgresql@16)/bin:$PATH"
```

Verify:

```bash
java -version   # Should show 21.x
mvn -version    # Should show Apache Maven 3.9+
psql --version  # Should show psql (PostgreSQL) 16.x
```

---

## 3. PostgreSQL Setup (`pawmart`)

If creating from scratch (your existing Postgres.app database is already named `pawmart`):

```sql
CREATE DATABASE pawmart;
```

---

## 4. Environment Variables (No Hardcoded Secrets)

Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```bash
cp .env.example .env
```

Generate a strong Base64-encoded 256-bit JWT secret:

```bash
openssl rand -base64 32
```

Required variables:

| Variable | Description | Example |
|---|---|---|
| `DB_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://localhost:5432/pawmart` |
| `DB_USERNAME` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | *(your secret)* |
| `JWT_SECRET` | Base64-encoded 256-bit+ key | *(output of `openssl rand -base64 32`)* |
| `JWT_EXPIRATION_MS` | Token lifetime in ms (optional) | `86400000` (24 hours) |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins (optional) | `http://localhost:5173,http://127.0.0.1:5173` |
| `PAWMART_SEED_CATALOG` | Seed starter categories & products on empty DB | `true` |
| `PAWMART_SEED_ADMIN_EMAIL` | Optional initial admin email | `admin@pawmart.local` |
| `PAWMART_SEED_ADMIN_PASSWORD` | Optional initial admin password | *(strong password)* |

Export them into your shell session:

```bash
set -a && source .env && set +a
```

---

## 5. Install Dependencies & Run the Backend

Use the helper script (automatically selects **OpenJDK 21** and loads gitignored `backend/.env`):

```bash
cd backend
./run.sh
```

To run Maven tests consistently on Java 21:

```bash
cd backend
./test.sh
```

Server starts at `http://localhost:8080`. CORS is pre-configured for Vite (`http://localhost:5173`).

---

## 6. REST API Documentation

All endpoints accept and return `application/json`. Protected routes expect:

```http
Authorization: Bearer <jwt_token>
```

### Authentication (Public)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a `CUSTOMER` account (BCrypt password, creates empty cart, returns JWT) |
| `POST` | `/api/auth/login` | Authenticate with email/password and receive JWT |

### Categories
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/categories` | Public | List all categories |
| `POST` | `/api/categories` | `ADMIN` | Create a category (auto-generates slug if omitted) |

### Products
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | List active products. Supports `?category=`, `?search=`, `?minPrice=`, `?maxPrice=`, `?sort=price-asc|price-desc|rating` |
| `GET` | `/api/products/{id}` | Public | Get single active product |
| `POST` | `/api/products` | `ADMIN` | Create a product |
| `PUT` | `/api/products/{id}` | `ADMIN` | Update product details, price, or stock |
| `DELETE` | `/api/products/{id}` | `ADMIN` | Soft-delete product (`active = false`) |

### Shopping Cart
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/cart` | Authenticated | Fetch user's cart with subtotal, delivery fee (`₹99`, free at `₹999+`), and total |
| `POST` | `/api/cart/items` | Authenticated | Add item `{ "productId": 1, "quantity": 2 }` |
| `PUT` | `/api/cart/items/{id}` | Authenticated | Update quantity `{ "quantity": 3 }` |
| `DELETE` | `/api/cart/items/{id}` | Authenticated | Remove item from cart |

### Orders (Demo Flow — No Real Payment Gateway)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Authenticated | Create order from cart using `{ "addressId": 1 }` or inline `{ "deliveryAddress": { ... } }` and optional `"promoCode": "PAWLOVE20"` (20% off subtotal, rounded to nearest rupee); decrements stock and clears cart |
| `GET` | `/api/orders` | Authenticated | List current customer's orders |
| `GET` | `/api/orders/{id}` | Owner or `ADMIN` | Get single order details |

### Admin
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | `ADMIN` | Returns product/order/customer counts, low-stock count, revenue, and recent orders |
| `GET` | `/api/admin/orders` | `ADMIN` | List all customer orders |
| `PUT` | `/api/admin/orders/{id}/status` | `ADMIN` | Update status `{ "status": "PENDING"|"PROCESSING"|"SHIPPED"|"DELIVERED"|"CANCELLED" }` |

### Example Request (`POST /api/orders`)
```json
{
  "deliveryAddress": {
    "fullName": "Priya Menon",
    "phone": "+91 98765 43210",
    "streetAddress": "42 Indiranagar 12th Main Road",
    "city": "Bengaluru",
    "state": "Karnataka",
    "pincode": "560038",
    "label": "Home"
  }
}
```

---

## 7. Running Tests

Tests use JUnit 5, Mockito, Spring Boot Test, MockMvc, and an in-memory H2 database configured in PostgreSQL compatibility mode (`application-test.yml`), so they run cleanly even without a live PostgreSQL instance:

```bash
cd backend
mvn test
```

Test suites included:
- `AuthServiceTest` — registration, duplicate email rejection, login, wrong password
- `ProductServiceTest` — product creation, discount validation, soft-delete, not found handling
- `CartServiceTest` — delivery fee calculation, adding items, stock enforcement
- `OrderServiceTest` — empty cart rejection, stock decrement, cart clearing, free delivery threshold
- `PawMartApiIntegrationTest` — end-to-end MockMvc tests for auth, RBAC (`401`/`403`), category/product CRUD, cart CRUD, order creation, and admin dashboard/status updates

---

## 8. Future Frontend Integration Notes
When ready to connect the React + Vite frontend (`../src/services/api.js`):
1. Add `VITE_API_BASE_URL=http://localhost:8080/api` to the frontend `.env`.
2. Update the frontend service endpoints from `/api/v1/*` demo mode to the routes documented above.
3. Send the JWT returned by `/api/auth/login` or `/api/auth/register` in the `Authorization: Bearer <token>` header.
