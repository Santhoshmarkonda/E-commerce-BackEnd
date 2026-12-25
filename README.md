# STYLIN — Men's Fashion Backend API

RESTful API for the **STYLIN** men's fashion MERN e-commerce platform. Includes JWT authentication, three-tier role-based access control (`CUSTOMER`, `STAFF`, `ADMIN`), product & inventory management, persistent shopping cart and wishlist, atomic order checkout, and operational analytics.

---

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB & Mongoose 9
- **Auth:** JSON Web Tokens (JWT) & bcryptjs

---

## Architecture

```text
BackEnd/
├── src/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # auth, product, cart, wishlist, order, admin
│   ├── middleware/           # authMiddleware & requireRoles / adminMiddleware
│   ├── models/               # User, Product, Cart, Order
│   ├── routes/               # Express route modules
│   ├── utils/roles.js        # Role normalization & helpers
│   ├── app.js                # Express app, CORS, routes, 404 & error handlers
│   └── server.js             # Env validation, DB connect & server startup
├── .env
└── package.json
```

---

## API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register a new `CUSTOMER` account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Get current user profile *(Protected)*
- `PUT /api/auth/me` — Update current user profile & address *(Protected)*

### Products (`/api/products`)
- `GET /api/products` — List products (supports `?category=`, `?search=`, `?sort=`, `?collection=`)
- `GET /api/products/categories` — Get menswear categories
- `GET /api/products/:id` — Get single product by ID
- `POST /api/products` — Create product *(STAFF / ADMIN)*
- `PUT /api/products/:id` — Update product *(STAFF / ADMIN)*
- `PATCH /api/products/:id` — Partially update product *(STAFF / ADMIN)*
- `DELETE /api/products/:id` — Delete product *(ADMIN)*

### Cart (`/api/cart`) *(Protected)*
- `GET /api/cart` — Get persistent cart
- `PUT /api/cart` — Save / sync cart items (`productId`, `size`, `quantity`)
- `DELETE /api/cart` — Clear cart

### Wishlist (`/api/wishlist`) *(Protected)*
- `GET /api/wishlist` — Get saved wishlist
- `POST /api/wishlist/:productId` — Add product to wishlist
- `DELETE /api/wishlist/:productId` — Remove product from wishlist

### Orders (`/api/orders`)
- `POST /api/orders` — Create order with atomic stock decrement & cart clear *(Protected)*
- `GET /api/orders/mine` — Get authenticated user's order history *(Protected)*
- `GET /api/orders` — List all orders *(STAFF / ADMIN)*
- `PUT /api/orders/:id/status` — Update status; restores stock on `CANCELLED` *(STAFF / ADMIN)*

### Admin & Operations (`/api/admin`)
- `GET /api/admin/stats` — Revenue, orders, category sales, low-stock watch *(STAFF / ADMIN)*
- `GET /api/admin/users` — List user accounts *(ADMIN)*
- `PUT /api/admin/users/:id/role` — Update user role (`CUSTOMER`, `STAFF`, `ADMIN`) *(ADMIN)*

---

## Environment Variables

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

`CLIENT_URL` is optional for local development (accepts comma-separated origins in production).

---

## Run Locally

```bash
cd BackEnd
npm install
npm run dev
```

For production: `npm start`.
