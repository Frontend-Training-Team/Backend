# ✨ Lamsa — E-commerce Backend API

**A full-featured, scalable RESTful E-commerce API powering the Lamsa platform — built with Node.js, Express.js, and MongoDB.**

[![Live API](https://img.shields.io/badge/Live_API-Vercel-black?style=for-the-badge&logo=vercel)](https://e-commerce-api-3wara.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-Runtime-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-Framework-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

[Overview](#-overview) • [Key Features](#-key-technical-features) • [Tech Stack](#-tech-stack) • [Architecture](#-project-architecture) • [Database Models](#-database-models) • [API Endpoints](#-api-endpoints-reference) • [Getting Started](#-getting-started) • [Team](#-team-members)

---

## 📖 Overview

**Lamsa Backend API** is a production-ready RESTful E-commerce backend built from scratch using **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. It handles the complete e-commerce lifecycle including OTP-based email verification, role-based access control (`admin` & `customer`), product catalog management with cloud image hosting, dynamic shopping carts with coupons, atomic order processing via Mongoose Transactions, and a real-time admin analytics dashboard.

* **Production Base URL:** `https://e-commerce-api-3wara.vercel.app`
* **Local Base URL:** `http://localhost:5000`
* **Authentication:** Bearer JWT Token (`Authorization: Bearer <token>`) or `httpOnly` Cookie (`token`)

---

## 🚀 Key Technical Features

* **🔐 OTP Authentication & RBAC:** Complete registration and password-recovery flows powered by time-limited OTP codes sent via email, password hashing with `bcryptjs`, stateless JWT authentication (`httpOnly` cookies & Bearer headers), and Role-Based Access Control (`customer` vs. `admin`).
* **⚛️ Atomic Order Processing (Mongoose Transactions):** `createOrder` and `cancelOrder` execute inside multi-document ACID transactions—verifying inventory, deducting/restoring stock, calculating `14%` VAT and shipping rules (free shipping for orders $\ge 1000\text{ EGP}$, otherwise $50\text{ EGP}$), and clearing the user's cart atomically.
* **🛒 Smart Cart & Coupon Engine:** Real-time stock validation, dynamic virtual calculations (`subtotal`, `discountAmount`, `total`, `itemCount`), and support for percentage & fixed discount coupons (`SAVE10`, `SAVE20`, `SAVE50`, `SAVE80`, `OFF50`).
* **☁️ Cloud Media Management:** Multi-image product uploads (`1–5` images per product) handled via **Multer** and stored on **Cloudinary** (`{ public_id, url }`), supporting selective image deletion on updates and automatic cloud cleanup on product deletion.
* **📊 Admin Dashboard & Aggregation Pipelines:** Parallel MongoDB Aggregation Pipelines delivering total & monthly revenue with growth percentages, order status breakdowns, top 5 best-selling products, 7-day daily sales trends, recent orders, and customer/wishlist statistics.
* **📧 Automated Transactional Emails:** HTML email notifications via **Nodemailer** for account verification OTPs, password resets, itemized order confirmations, and order status updates.
* **✅ Strict Validation & Centralized Error Handling:** Request payload validation using **Joi** schemas, URL-friendly product slugs via **Slugify**, and standardized JSON error responses.

---

## 🛠️ Tech Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | `Node.js` | Server-side JavaScript runtime environment |
| **Framework** | `Express.js` | RESTful routing, middleware pipeline, and error handling |
| **Database** | `MongoDB` | NoSQL document database |
| **ODM** | `Mongoose` | Schemas, virtuals, hooks, indexing, transactions, and aggregation |
| **Authentication** | `JWT` & `bcryptjs` | Stateless token auth, `httpOnly` cookies, and password hashing |
| **Validation** | `Joi` | Schema-based request body and parameter validation |
| **File Uploads** | `Multer` & `Cloudinary` | `multipart/form-data` parsing and cloud image storage/CDN |
| **Email Service** | `Nodemailer` | Automated OTP verification and transactional order emails |
| **Utilities** | `Slugify`, `Morgan`, `CORS`, `cookie-parser`, `dotenv` | SEO slugs, HTTP logging, cross-origin security, cookie parsing, and env config |
| **Deployment** | `Vercel` | Serverless production hosting (`vercel.json`) |

---

## 🏗️ Project Architecture

The codebase follows a clean **MVC (Model-View-Controller)** architecture with strict separation of concerns:

```text
lamsa-backend/
├── config/                 # Cloudinary configuration & third-party setups
├── controllers/            # Core business logic for auth, users, products, carts, orders, & wishlists
├── DB/                     # MongoDB connection setup
├── middleware/             # Auth guards, role authorization, Multer upload, Joi validator, & error handler
├── models/                 # Mongoose schemas, hooks, methods, & virtuals
│   ├── User.model.js
│   ├── Product.model.js
│   ├── Order.model.js
│   ├── Cart.model.js
│   ├── Wishlist.model.js
│   └── OTP.model.js
├── routes/                 # Express route definitions
├── utils/                  # Reusable helpers (sendEmail, uploadToCloudinary)
├── validation/             # Joi validation schemas
├── index.js                # Application entry point
├── vercel.json             # Vercel deployment configuration
└── .env                    # Environment variables
```

---

## 🗄️ Database Models

1. **User (`User.model.js`):** Manages customer and admin accounts, hashed passwords (`select: false`), shipping addresses, wishlist references, email verification state (`isVerified`), and password reset tokens.
2. **Product (`Product.model.js`):** Stores product metadata, auto-generated `slug`, `price` & `discountPrice`, `stock`, `sku`, Cloudinary `images` array, embedded `reviews` with auto-calculated `averageRating` & `numReviews`, and text/compound search indexes.
3. **Order (`Order.model.js`):** Tracks purchased item snapshots, `shippingAddress`, `paymentMethod` (`cash`, `stripe`, `paypal`, `paymob`), `paymentStatus`, financial breakdown (`subtotal`, `shippingFee`, `tax`, `discount`, `totalPrice`), and status lifecycle (`pending` $\rightarrow$ `confirmed` $\rightarrow$ `processing` $\rightarrow$ `shipped` $\rightarrow$ `delivered` / `cancelled` / `returned`).
4. **Cart (`Cart.model.js`):** One-to-one user cart storing item snapshots, active `coupon` metadata, and Mongoose Virtuals (`subtotal`, `discountAmount`, `total`, `itemCount`).
5. **Wishlist (`Wishlist.model.js`):** Stores saved `Product` references per user with `pre('find')` auto-population.
6. **OTP (`OTP.model.js`):** Temporarily holds hashed OTP codes, expiration timestamps, and pending registration data until email verification succeeds.

---

## 🔌 API Endpoints Reference

All error responses follow a unified structure: `{ "success": false, "message": "Error description" }`.

### 1. Authentication (`/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register/send-otp` | Public | Validate user data and send 6-digit verification OTP via email |
| `POST` | `/auth/register/verify-otp` | Public | Verify OTP and create user account (`201 Created`) |
| `POST` | `/auth/login` | Public | Authenticate user and issue JWT token & `httpOnly` cookie |
| `POST` | `/auth/logout` | Auth | Clear authentication cookie |
| `POST` | `/auth/forgot-password/send-otp` | Public | Send password reset OTP to registered email |
| `POST` | `/auth/forgot-password/verify-otp` | Public | Verify OTP and set a new password |
| `GET` | `/auth/me` | Auth | Retrieve current authenticated user profile |
| `PATCH` | `/auth/change-role` | Admin | Update user role (`admin` or `customer`) |

### 2. Users Management (`/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/users/all` | Admin | Get all registered users with total count |
| `POST` | `/users/add` | Admin | Create a new user directly |
| `GET` | `/users/:id` | Admin | Get specific user details by ID |
| `PATCH` | `/users/:id` | Auth | Update user profile (`username`, `phone`, `avatar`) |
| `DELETE` | `/users/:id` | Admin | Delete a user account |

### 3. Products & Reviews (`/products`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | Public | List products with pagination, category/brand/price filters, & sorting |
| `GET` | `/products/search` | Public | Advanced text & tag search with sorting (`popular`, `rating`, `price_asc`, `price_desc`, `oldest`) |
| `GET` | `/products/:id` | Public | Get single product details |
| `POST` | `/products` | Admin | Create product with `1–5` images (`multipart/form-data`) |
| `PATCH` | `/products/update/:id` | Admin | Update product details, add new images, or remove `deletedImages` from Cloudinary |
| `DELETE` | `/products/:id` | Admin | Delete product and purge all associated images from Cloudinary |
| `GET` | `/products/:id/reviews` | Public | Get all reviews for a product |
| `POST` | `/products/:id/reviews` | Auth | Add a product review (`rating: 1–5`, `comment`) |
| `DELETE` | `/products/:id/reviews/:reviewId` | Owner/Admin | Delete a review and recalculate average rating |

### 4. Shopping Cart (`/carts`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/carts` | Auth | Get user cart with virtual totals (`itemCount`, `subtotal`, `discountAmount`, `total`) |
| `POST` | `/carts/items` | Auth | Add item to cart (`productId`, `quantity`) |
| `PATCH` | `/carts/items` | Auth | Update item quantity (`1–100`) |
| `DELETE` | `/carts/items/:productId` | Auth | Remove specific item from cart |
| `POST` | `/carts/coupon` | Auth | Apply promo code (`SAVE10`, `SAVE20`, `SAVE50`, `SAVE80`, `OFF50`) |
| `DELETE` | `/carts/coupon` | Auth | Remove applied coupon |
| `DELETE` | `/carts/clear` | Auth | Clear all items from cart |

### 5. Orders & Admin Analytics (`/orders`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Auth | Place order atomically via Mongoose Transaction |
| `GET` | `/orders/my` | Auth | Get paginated orders for current user (filterable by `status`) |
| `GET` | `/orders/my/:id` | Auth | Get specific order details |
| `PATCH` | `/orders/my/:id/cancel` | Auth | Cancel order (`pending` or `confirmed`) and restore product stock |
| `GET` | `/orders/admin/dashboard` | Admin | Retrieve aggregated revenue, order status stats, top products, & 7-day trends |
| `GET` | `/orders/admin/carts` | Admin | Inspect active user carts across the platform |
| `GET` | `/orders/admin` | Admin | List all orders with date range, status, payment filters, & sorting |
| `GET` | `/orders/admin/:id` | Admin | View full order details as admin |
| `PATCH` | `/orders/admin/:id/status` | Admin | Update order status (`confirmed`, `processing`, `shipped`, `delivered`, etc.) & trigger email notification |

### 6. Wishlist (`/wishlists`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/wishlists/my` | Auth | Get current user's populated wishlist |
| `POST` | `/wishlists/add/:productId` | Auth | Add a product to wishlist |
| `DELETE` | `/wishlists/remove/:productId` | Auth | Remove a product from wishlist |
| `DELETE` | `/wishlists/clear` | Auth | Clear all items from wishlist |
| `GET` | `/wishlists/admin/all` | Admin | Paginated list of all user wishlists |
| `GET` | `/wishlists/admin/stats` | Admin | Wishlist analytics & top 10 most-wishlisted products |

---

## ⚙️ Getting Started

### Prerequisites
* **Node.js** (v18+ recommended)
* **MongoDB** (Local instance or MongoDB Atlas cluster)
* **Cloudinary Account** (for image uploads)
* **SMTP Email Credentials** (for Nodemailer OTP & order emails)

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/lamsa-backend.git
   cd lamsa-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory and populate the following variables:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Database
   MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/lamsa

   # Authentication & JWT
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRE=7d

   # Cloudinary Configuration
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Nodemailer SMTP Configuration
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   ```

4. **Run the server:**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```
   The API will be available at `http://localhost:5000`.

---

## 👥 Contributors

- [Ahmed Nage Sharkawi Abdelhalim](https://github.com/Ahmednagesharkawi)
- [Abdelaziz Ismail Ali Mahmoud](https://github.com/Abdelaziz882)
- [Hagar Ali Halim Abbas](https://github.com/hagaralifullstack-cpu)
- [Amara Khaled Sobhi El-Astal](https://github.com/amara-k-alastal)
- [Yara El-Sayed Ahmed Ibrahim](https://github.com/DrYarahelal)
- [Doaa Essam Ibrahim El-Shenawy](https://github.com/Doaa-Esam)
- [Assem El-Maghazy Zakaria Abdelsamad](https://github.com/AsemGhazy)
- [Karim Ahmed Abdel-Fattah Ahmed](https://github.com/kareemahmed678)
- [Omar Ali Ibrahim Ali](https://github.com/Omar-Ali26)
- [Shahd Mostafa Mohamed Azzam](https://github.com/Shahd-Azzam)

