# 🛡️ InventoryHub Secure API (Hardened & Enterprise Version)

InventoryHub Secure is an **enterprise-grade, security-hardened RESTful API** for inventory management, user authentication, and order processing. Built on top of Node.js, Express (v5), and MongoDB, it implements industrial security standards to mitigate common web application vulnerabilities (OWASP Top 10) such as XSS, CSRF, Injection, Brute Force, and Privilege Escalation.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Security Matrix & OWASP Mitigations](#security-matrix--owasp-mitigations)
- [Core Security Features](#core-security-features)
  - [1. HttpOnly & SameSite Cookie Strategy](#1-httponly--samesite-cookie-strategy)
  - [2. Dual-Token Architecture (Access & Refresh Tokens)](#2-dual-token-architecture-access--refresh-tokens)
  - [3. Helmet HTTP Headers & CSP](#3-helmet-http-headers--csp)
  - [4. Dual-Tier Rate Limiting](#4-dual-tier-rate-limiting)
  - [5. Strict Input Validation & Sanitization](#5-strict-input-validation--sanitization)
  - [6. Field Whitelisting & Mass-Assignment Prevention](#6-field-whitelisting--mass-assignment-prevention)
- [Tech Stack](#tech-stack)
- [Directory Structure](#directory-structure)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
  - [Authentication Routes](#authentication-routes)
  - [Product Routes](#product-routes)
  - [Order Routes](#order-routes)
- [Testing with cURL & Cookie Jar](#testing-with-curl--cookie-jar)

---

## 🔍 Overview

Unlike traditional JWT implementations that store tokens in vulnerable `localStorage` or `sessionStorage` (making them susceptible to Cross-Site Scripting), `InventoryHub-Secure` delivers JWT tokens inside **`HttpOnly`**, **`Secure`**, **`SameSite=Strict`** cookies. JavaScript code running in the browser cannot read or extract these tokens, rendering XSS token theft impossible.

---

## 🛡️ Security Matrix & OWASP Mitigations

| Vulnerability Vector | Threat Scenario | Implemented Solution | Architecture Detail |
| :--- | :--- | :--- | :--- |
| **XSS Token Theft** | Malicious scripts read `localStorage` JWT | `HttpOnly` Cookies | Tokens stored in browser cookies inaccessible to JS |
| **Brute Force / Credential Stuffing** | Automated login attacks | `express-rate-limit` | Auth endpoints capped at **10 requests / 15 mins** |
| **DDoS / Flooding** | High volume endpoint attacks | Global Rate Limiter | API requests capped at **100 requests / 15 mins** per IP |
| **Clickjacking / Framing** | Site embedded in malicious iframe | Helmet Frameguard | `X-Frame-Options: DENY`, `frameAncestors: ["'none'"]` |
| **MIME Sniffing & XSS** | Executing injected scripts in assets | Helmet Headers | `X-Content-Type-Options: nosniff` & Strict CSP |
| **Payload Flooding** | Oversized JSON payloads crash server | Express Limiters | Strict `express.json({ limit: "10kb" })` parsing |
| **Weak Signatures** | Guessable JWT secrets | Strong 256-bit Secrets | Dual keys (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`) |
| **Mass Assignment** | Modifying `role` or sensitive fields | Field Whitelisting | `findByIdAndUpdate` uses explicit update objects |
| **Password Weakness** | Simple/dictionary passwords | Express Validator & Bcrypt | Enforced complexity (8+ chars, upper, lower, num) & 12 salt rounds |

---

## 🔐 Core Security Features

### 1. HttpOnly & SameSite Cookie Strategy
When a user logs in, tokens are set directly on the response headers:
```javascript
res.cookie("accessToken", accessToken, {
  httpOnly: true,       // Cannot be accessed via document.cookie
  secure: isSecure,     // Enforces HTTPS in production
  sameSite: "strict",   // Prevents CSRF cross-site transmission
  maxAge: 15 * 60 * 1000 // Expire in 15 minutes
});
```

### 2. Dual-Token Architecture (Access & Refresh Tokens)
- **Access Token**: Short-lived (15 minutes) token for validating API requests.
- **Refresh Token**: Longer-lived (7 days) token restricted to path `/auth/refresh`. Allows users to seamlessly get a new access token without re-entering credentials.

### 3. Helmet HTTP Headers & CSP
[`server.js`](file:///d:/60_Days/InvrntoryHub/InventoryHub-Secure/InventoryHub-Secure-main/server.js#L21-L49) configures 15+ security header policies:
- Strict `Content-Security-Policy` (CSP)
- `HTTP Strict Transport Security` (HSTS) with 1 year max-age & subdomains
- `Referrer-Policy: strict-origin-when-cross-origin`
- Disable `X-Powered-By` header to hide framework footprint

### 4. Dual-Tier Rate Limiting
1. **Global Limiter**: 100 requests per 15-minute window for general API operations.
2. **Auth Limiter**: 10 requests per 15-minute window specifically for `/auth/login` and `/auth/register`.

### 5. Strict Input Validation & Sanitization
All inputs are validated and sanitized via `express-validator` rules in [`middleware/validate.js`](file:///d:/60_Days/InvrntoryHub/InventoryHub-Secure/InventoryHub-Secure-main/middleware/validate.js):
- User names are sanitized with `.escape()` to encode HTML tags.
- Email formats are checked and normalized (`.normalizeEmail()`).
- MongoDB `id` params are verified with `.isMongoId()`.

### 6. Field Whitelisting & Mass-Assignment Prevention
Product update endpoints explicit select permitted fields:
```javascript
const allowedFields = ["name", "price", "stock", "category"];
const updates = {};
for (const field of allowedFields) {
  if (req.body[field] !== undefined) updates[field] = req.body[field];
}
```

---

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js (v5.1.0)
- **Database**: MongoDB & Mongoose (v8.19.2)
- **Security Middleware**:
  - `helmet` (v8.0.0) - HTTP Header Protection
  - `express-rate-limit` (v7.5.0) - Rate Limiting & Anti-DDoS
  - `express-validator` (v7.2.1) - Input Sanitization & Validation
  - `cookie-parser` (v1.4.6) - HttpOnly Cookie Parsing
- **Authentication**: `jsonwebtoken` (v9.0.2)
- **Password Security**: `bcryptjs` (v2.4.3 - 12 rounds)

---

## 📁 Directory Structure

```
InventoryHub-Secure/
├── middleware/
│   ├── auth.js               # Cookie & Bearer header auth extractor & JWT verifier
│   ├── requireAdmin.js       # Role authorization middleware
│   └── validate.js           # Express-validator error handling middleware
├── models/
│   ├── User.js               # User mongoose model
│   ├── Product.js            # Product mongoose model with schema indexing
│   └── Order.js              # Order mongoose model with indexing
├── routes/
│   ├── auth.js               # Login, Register, Refresh, Logout, /me routes with validation
│   ├── products.js           # Validated & sanitized Product CRUD routes with pagination
│   └── orders.js             # Order creation & list routes with input verification
├── .env                      # Production & security environment config
├── package.json              # Dependencies
├── README.md                 # Technical documentation
└── server.js                 # Server entry point with security middleware stack
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory (`InventoryHub-Secure/.env`):

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/inventoryhub_secure
JWT_ACCESS_SECRET=e7b4f... # Generate strong 64-char hex
JWT_REFRESH_SECRET=a3c9d... # Generate strong 64-char hex
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
COOKIE_SECURE=false # Set to true in production with HTTPS
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB running locally or remotely

### Installation

1. Navigate to the project directory:
   ```bash
   cd InventoryHub-Secure
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your `.env` settings.

4. Start the server:
   - **Development mode**: `npm run dev`
   - **Production mode**: `npm start`

5. Verify server health:
   ```bash
   curl http://localhost:5000/
   ```

---

## 📡 API Reference

### Authentication Routes (`/auth`) — *Rate Limit: 10 req / 15 min*

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register new user with password validation & name escaping |
| `POST` | `/auth/login` | Public | Authenticate user, sets `accessToken` & `refreshToken` HttpOnly cookies |
| `POST` | `/auth/refresh` | Cookie Auth | Refreshes expired access token using valid refresh token cookie |
| `POST` | `/auth/logout` | Authenticated | Clears token cookies |
| `GET` | `/auth/me` | Authenticated | Retrieves current authenticated user profile |

---

### Product Routes (`/products`) — *Rate Limit: 100 req / 15 min*

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | Authenticated | List products with pagination metadata response |
| `POST` | `/products` | Admin Only | Create product with strict SKU regex validation |
| `PATCH` | `/products/:id` | Admin Only | Update product (Whitelisted fields only) |
| `DELETE` | `/products/:id` | Admin Only | Delete product (MongoId validated) |

---

### Order Routes (`/orders`) — *Rate Limit: 100 req / 15 min*

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Authenticated | Create order with quantity & item validation |
| `GET` | `/orders` | Authenticated | List orders with status filter & pagination metadata |
| `GET` | `/orders/:id` | Authenticated | Retrieve single order details |

---

## 🧪 Testing with cURL & Cookie Jar

```bash
# 1. Register User with Complex Password
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Secure Admin",
        "email": "admin@secure.com",
        "password": "SecurePassword123!",
        "role": "admin"
      }'

# 2. Login & Save HttpOnly Cookies to File
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"admin@secure.com","password":"SecurePassword123!"}'

# 3. Request Current User Profile (Using Cookie)
curl -X GET http://localhost:5000/auth/me -b cookies.txt

# 4. Create Product (Admin, Using Cookie)
curl -X POST http://localhost:5000/products \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
        "name": "HD Monitor",
        "sku": "MON-HD-4K",
        "price": 349.99,
        "stock": 15,
        "category": "Electronics"
      }'

# 5. Refresh Access Token
curl -X POST http://localhost:5000/auth/refresh -b cookies.txt -c cookies.txt

# 6. Logout and Clear Server Cookies
curl -X POST http://localhost:5000/auth/logout -b cookies.txt
```
