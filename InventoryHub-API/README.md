# 📦 InventoryHub API (Stateless JWT Version)

InventoryHub API is a clean, modern RESTful web service for managing inventory products, user authentication, and customer orders. This project demonstrates a **stateless architecture** using **JSON Web Tokens (JWT)** for secure, bearer-token-based authentication and role-based authorization.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture & Authentication Flow](#architecture--authentication-flow)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Directory Structure](#directory-structure)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
  - [Authentication Routes](#authentication-routes)
  - [Product Routes](#product-routes)
  - [Order Routes](#order-routes)
- [Data Schemas](#data-schemas)
- [Testing with cURL](#testing-with-curl)

---

## 🔍 Overview

`InventoryHub-API` provides a decoupled, backend API suitable for web apps, mobile apps, and third-party integrations. Authentication is entirely stateless: once a user logs in, the server returns a signed JWT which the client transmits in the HTTP `Authorization` header for subsequent protected requests.

---

## 🔐 Architecture & Authentication Flow

```
Client                             Server                            Database
  │                                  │                                  │
  ├─────── POST /auth/login ────────►│                                  │
  │     { email, password }          ├─────── Verify Credentials ──────►│
  │                                  │◄────── User Data & Password ─────┤
  │◄────── 200 OK + JWT Token ───────┤                                  │
  │                                  │                                  │
  ├─────── GET /products ───────────►│                                  │
  │   Authorization: Bearer <token>  ├─────── Verify JWT Signature      │
  │                                  ├─────── Query Products ──────────►│
  │◄────── 200 OK (Product List) ────┴◄────── Return Data ──────────────┤
```

---

## ✨ Key Features

- 🔑 **Stateless JWT Authentication**: Pass tokens in the `Authorization: Bearer <token>` header.
- 🛡️ **Role-Based Access Control (RBAC)**: Standard `user` role vs. privileged `admin` role for administrative endpoints.
- 📦 **Product Management**: Full CRUD capability for products, with admin protection on mutations.
- 🛒 **Smart Order Processing**:
  - Verifies item existence and checks stock levels prior to order creation.
  - Automatically decrements product stock in real time.
  - Locks product prices at order creation time to prevent retroactive price changes.
- 🔍 **Filtering & Pagination**: Efficient product searching (`q`), category filtering, and page/limit pagination on list endpoints.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js (v5.1.0)
- **Database**: MongoDB & Mongoose (v8.19.2)
- **Authentication**: `jsonwebtoken` (v9.0.2)
- **Password Security**: `bcryptjs` (v2.4.3)
- **Environment Handling**: `dotenv` (v17.2.3)
- **Dev Tooling**: `nodemon` (v3.1.9)

---

## 📁 Directory Structure

```
InventoryHub-API/
├── middleware/
│   ├── auth.js               # JWT verification middleware
│   └── requireAdmin.js       # Admin role check middleware
├── models/
│   ├── User.js               # User mongoose model (email, passwordHash, role)
│   ├── Product.js            # Product mongoose model (sku, price, stock, category)
│   └── Order.js              # Order mongoose model (user, items, total, status)
├── routes/
│   ├── auth.js               # Authentication routes (/auth/register, /auth/login)
│   ├── products.js           # Product catalog routes (/products)
│   └── orders.js             # Order placement & history routes (/orders)
├── .env                      # Environment configuration file
├── package.json              # Project dependencies & scripts
├── README.md                 # Project documentation
└── server.js                 # Express server bootstrap & MongoDB connection
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory (`InventoryHub-API/.env`):

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/inventoryhub
JWT_SECRET=your_super_secret_jwt_key_change_in_production
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Server listening port | `5000` |
| `MONGO_URI` | MongoDB connection string | Required |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | Required |

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB instance running locally or via MongoDB Atlas

### Installation

1. Navigate to the project directory:
   ```bash
   cd InventoryHub-API
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your `.env` file.

4. Start the application:
   - **Development mode** (with auto-reload):
     ```bash
     npm run dev
     ```
   - **Production mode**:
     ```bash
     npm start
     ```

5. Verify server status:
   ```bash
   curl http://localhost:5000/
   # Response: {"message":"InventoryHub API is running","version":"1.0.0"}
   ```

---

## 📡 API Reference

### Authentication Routes (`/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new user |
| `POST` | `/auth/login` | Public | Authenticate user and receive a JWT token |

#### Register Request Body
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "user"
}
```

#### Login Response
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6Ik...",
  "user": {
    "id": "66b1c2f0a8d3e91234567890",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user"
  }
}
```

---

### Product Routes (`/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | Authenticated | List products (Supports query params: `category`, `q`, `page`, `limit`) |
| `POST` | `/products` | Admin Only | Create a new product |
| `PATCH` | `/products/:id` | Admin Only | Update existing product by ID |
| `DELETE` | `/products/:id` | Admin Only | Delete product by ID |

#### Create Product Body (Admin)
```json
{
  "name": "Wireless Ergonomic Mouse",
  "sku": "MSE-ERG-001",
  "price": 49.99,
  "stock": 50,
  "category": "Peripherals"
}
```

---

### Order Routes (`/orders`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Authenticated | Create a new order |
| `GET` | `/orders` | Authenticated | List current user's orders (Supports query params: `status`, `page`, `limit`) |
| `GET` | `/orders/:id` | Authenticated | Retrieve single order details by ID |

#### Create Order Body
```json
{
  "items": [
    {
      "product": "66b1c2f0a8d3e91234567891",
      "quantity": 2
    }
  ]
}
```

---

## 🗄️ Data Schemas

### User Model
```js
{
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" }
}
```

### Product Model
```js
{
  name: { type: String, required: true },
  sku: { type: String, required: true, unique: true },
  price: { type: Number, required: true },
  stock: { type: Number, required: true, min: 0 },
  category: { type: String, default: "general" }
}
```

### Order Model
```js
{
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, required: true, min: 1 },
      price: { type: Number, required: true }
    }
  ],
  total: { type: Number, required: true, min: 0 }
}
```

---

## 🧪 Testing with cURL

```bash
# 1. Register Admin User
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin User","email":"admin@example.com","password":"adminpassword","role":"admin"}'

# 2. Login to get JWT Token
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"adminpassword"}'

# Save token from output: TOKEN="eyJhbGciOi..."

# 3. Create Product (Admin)
curl -X POST http://localhost:5000/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Mechanical Keyboard","sku":"KBD-MECH-01","price":89.99,"stock":25,"category":"Peripherals"}'

# 4. List Products (Filtered)
curl "http://localhost:5000/products?category=Peripherals&page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"

# 5. Place an Order
curl -X POST http://localhost:5000/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"items":[{"product":"PRODUCT_ID_HERE","quantity":1}]}'
```
