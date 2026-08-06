# 🍪 InventoryHub Session API (Stateful Session Version)

InventoryHub Session API is a RESTful inventory and order management service built with **stateful, session-based authentication**. Powered by Node.js, Express (v5), MongoDB, and `express-session`, this repository demonstrates server-side session management where user authentication state is maintained directly on the server memory/session store.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture & Session Flow](#architecture--session-flow)
- [Key Features](#key-features)
- [Stateful Sessions vs Stateless Tokens](#stateful-sessions-vs-stateless-tokens)
- [CSRF Risk Analysis & Mitigation](#csrf-risk-analysis--mitigation)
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

Unlike token-based authentication (such as JWTs) where the client holds the claims and user payload, `InventoryHub-Session` maintains session state on the server. Upon successful login, the server generates a unique **Session ID**, stores the user data in the server session, and sets an `httpOnly` cookie containing the Session ID in the client's browser. Subsequent requests include this cookie automatically, allowing the server to identify `req.session.user`.

---

## 🔐 Architecture & Session Flow

```
Client (Browser)                   Server (Express)                 Session / DB
  │                                   │                                 │
  ├─────── POST /auth/login ─────────►│                                 │
  │     { email, password }           ├──────── Validate Credentials ──►│
  │                                   ├──────── Create Session Object ──┤
  │◄────── 200 OK + Set-Cookie ───────┤   req.session.user = { ... }    │
  │    connect.sid=s%3A9a8...         │                                 │
  │                                   │                                 │
  ├─────── GET /products ────────────►│                                 │
  │    Cookie: connect.sid=s%3A9a8... ├──────── Lookup Session ID ─────►│
  │                                   ├──────── req.user = session ◄────┤
  │◄────── 200 OK (Products) ─────────┴──────── Query DB Products ─────┤
```

---

## ✨ Key Features

- 🍪 **Stateful Cookie Sessions**: Built using `express-session` with `httpOnly: true` cookies (24-hour default lifespan).
- 🚫 **Immediate Server-Side Invalidation**: Logging out immediately destroys `req.session`, revoking access instantly without waiting for a token to expire.
- 🛡️ **Role-Based Access Control (RBAC)**: Supports `user` and `admin` roles stored in session data.
- 📦 **Inventory Management**: Products CRUD endpoints with administrative route protection.
- 🛒 **Transactional Stock Management**: Stock validation and auto-deduction upon order placement.

---

## ⚖️ Stateful Sessions vs Stateless Tokens

| Dimension | Stateful Sessions (`InventoryHub-Session`) | Stateless JWT (`InventoryHub-API`) |
| :--- | :--- | :--- |
| **State Location** | Server Memory / Database | Encoded inside Client Token |
| **Token Payload** | Opaque Session ID (`connect.sid`) | Decodable JSON Claims |
| **Revocation** | **Instant**: Destroy server session record | **Delayed**: Must wait for JWT expiration |
| **Client Storage** | Automatic Browser Cookie | `Authorization` Header or `localStorage` |
| **Primary Risk** | Cross-Site Request Forgery (CSRF) | Cross-Site Scripting (XSS) Token Theft |

---

## 🛡️ CSRF Risk Analysis & Mitigation

### Vulnerability Vector
Because browsers automatically attach `connect.sid` cookies with every HTTP request sent to the origin domain, session-authenticated applications are vulnerable to **Cross-Site Request Forgery (CSRF)** if a user visits an untrusted external website while logged in.

### Recommended Mitigation Strategy
1. **Anti-CSRF Synchronizer Tokens**: Generate a unique, unguessable token stored in the user's session and validate it in custom headers (e.g. `X-CSRF-Token`) on all state-changing requests (`POST`, `PATCH`, `DELETE`).
2. **Strict SameSite Flag**: Set `cookie.sameSite = "strict"` or `"lax"` on the session cookie to restrict cookie transmission during cross-site navigations.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js (v5.1.0)
- **Session Store**: `express-session` (v1.18.1)
- **Database**: MongoDB & Mongoose (v8.19.2)
- **Password Security**: `bcryptjs` (v2.4.3)
- **Environment Handling**: `dotenv` (v17.2.3)
- **Dev Tooling**: `nodemon` (v3.1.9)

---

## 📁 Directory Structure

```
InventoryHub-Session/
├── middleware/
│   ├── auth.js               # Verifies active session (req.session.user)
│   └── requireAdmin.js       # Admin role validator middleware
├── models/
│   ├── User.js               # User model
│   ├── Product.js            # Product model with category index
│   └── Order.js              # Order model
├── routes/
│   ├── auth.js               # Register, Login, Logout (destroy session), /me routes
│   ├── products.js           # Session-protected Product routes
│   └── orders.js             # Session-protected Order routes
├── .env                      # Environment file
├── package.json              # Dependencies
├── README.md                 # Technical documentation
└── server.js                 # Express server & session configuration
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory (`InventoryHub-Session/.env`):

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/inventoryhub_session
SESSION_SECRET=your_super_secret_session_key_change_in_production
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Local or cloud MongoDB instance

### Installation

1. Navigate to the project directory:
   ```bash
   cd InventoryHub-Session
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your `.env` settings.

4. Run the server:
   - **Development**: `npm run dev`
   - **Production**: `npm start`

5. Verify server connection:
   ```bash
   curl http://localhost:5000/
   # Output: {"message":"InventoryHub Session API is running","version":"1.0.0"}
   ```

---

## 📡 API Reference

### Authentication Routes (`/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new user |
| `POST` | `/auth/login` | Public | Authenticates credentials and initializes `req.session.user` |
| `POST` | `/auth/logout` | Authenticated | Destroys current server session via `req.session.destroy()` |
| `GET` | `/auth/me` | Authenticated | Returns logged-in user profile from session |

---

### Product Routes (`/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | Authenticated | List products (Query params: `category`, `q`, `page`, `limit`) |
| `POST` | `/products` | Admin Only | Create a new product |
| `PATCH` | `/products/:id` | Admin Only | Update an existing product |
| `DELETE` | `/products/:id` | Admin Only | Delete a product |

---

### Order Routes (`/orders`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Authenticated | Place an order (validates & decrements stock) |
| `GET` | `/orders` | Authenticated | List current user's orders |
| `GET` | `/orders/:id` | Authenticated | Get single order details |

---

## 🧪 Testing with cURL & Cookie Jar

```bash
# 1. Register Admin User
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Session Admin","email":"admin@session.com","password":"password123","role":"admin"}'

# 2. Login & Save Session Cookie (connect.sid)
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"admin@session.com","password":"password123"}'

# 3. Check Session Status (/auth/me)
curl http://localhost:5000/auth/me -b cookies.txt

# 4. Create Product using Session Cookie
curl -X POST http://localhost:5000/products \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"name":"Desk Mat","sku":"MAT-DSK-01","price":19.99,"stock":100,"category":"Office"}'

# 5. List Products
curl "http://localhost:5000/products" -b cookies.txt

# 6. Logout and Destroy Session
curl -X POST http://localhost:5000/auth/logout -b cookies.txt
```
