# 🏢 InventoryHub Codebase Suite

Welcome to the **InventoryHub Repository Suite**. This repository contains **three distinct architectural implementations** of an Inventory & Order Management REST API built using **Node.js, Express.js (v5), and MongoDB (Mongoose)**. 

Each project demonstrates a different approach to authentication, session security, input validation, and threat mitigation.

---

## 🏛️ Comprehensive Architecture & Security Audit Documents

> [!IMPORTANT]
> Two dedicated enterprise technical reports are available in this repository:
> 
> 1. 👉 📄 [**Architecture Comparison Document (`ARCHITECTURE_COMPARISON.md`)**](./ARCHITECTURE_COMPARISON.md)  
>    *Contains sequence flow diagrams, state management trade-offs, and scalability analysis.*
> 
> 2. 👉 🛡️ [**Penetration Test & API Security Audit Report (`PENTEST_REPORT.md`)**](./PENTEST_REPORT.md)  
>    *Contains OWASP API Top 10 vulnerability assessments, CVSS v3.1 scores, retest matrix, and remediation code diffs.*

---

## 📁 Repository Overview & Navigation

| Project Directory | Auth Architecture | Primary Use Case | Dedicated README |
| :--- | :--- | :--- | :--- |
| 📦 [**InventoryHub-API**](./InventoryHub-API) | **Stateless JWT** via `Authorization: Bearer` header | Microservices, Mobile APIs, Single-Token Client Auth | [`InventoryHub-API/README.md`](./InventoryHub-API/README.md) |
| 🛡️ [**InventoryHub-Secure**](./InventoryHub-Secure) | **Hardened Dual JWT** in `HttpOnly` Cookies + Helmet + Rate Limit | Enterprise Web Applications, High Security Production APIs | [`InventoryHub-Secure/README.md`](./InventoryHub-Secure/README.md) |
| 🍪 [**InventoryHub-Session**](./InventoryHub-Session) | **Stateful Session** via `express-session` & server state | Monolithic Web Apps, Instant Admin Revocation Requirements | [`InventoryHub-Session/README.md`](./InventoryHub-Session/README.md) |

---

## ⚡ Quick Architectural Comparison Matrix

| Feature / Security Vector | `InventoryHub-API` | `InventoryHub-Secure` | `InventoryHub-Session` |
| :--- | :--- | :--- | :--- |
| **Authentication Strategy** | Stateless JWT | Dual-Token JWT (Access + Refresh) | Stateful Server Sessions |
| **Token / Auth Storage** | Client Header / Memory | `HttpOnly`, `SameSite=Strict` Cookie | Server Session Store + `connect.sid` Cookie |
| **Token Lifespan** | 24 Hours | 15 Min Access / 7 Day Refresh | 24 Hours (Session TTL) |
| **DDoS & Rate Limiting** | None | 100 req/15m (Global), 10 req/15m (Auth) | None |
| **Security HTTP Headers** | Basic Express defaults | Full Helmet CSP, HSTS, X-Frame-Options | Basic Express defaults |
| **Input Validation** | Manual check | `express-validator` + HTML Sanitization | Manual check |
| **Password Policy** | None enforced | Min 8 chars, Upper, Lower, Numbers | None enforced |
| **Bcrypt Hashing Rounds** | 10 Rounds | 12 Rounds | 10 Rounds |
| **Mass-Assignment Defense** | Direct body pass | Whitelisted fields on update | Direct body pass |
| **Instant Token Revocation** | ❌ No (Wait for expiry) | ⚠️ Partial (Wait 15m access token) | ✅ Yes (Destroy session instantly) |
| **Primary Attack Risk** | XSS Token Theft | CSRF (Mitigated via `SameSite=Strict`) | CSRF (Requires anti-CSRF token) |

---

## 🛠️ Global Tech Stack

- **Server Environment**: Node.js
- **Framework**: Express.js (v5.1.0)
- **Database**: MongoDB & Mongoose (v8.19.2)
- **Security Tools**: `helmet`, `express-rate-limit`, `express-validator`, `cookie-parser`, `jsonwebtoken`, `bcryptjs`, `express-session`

---

## 🚀 Quick Start Guide

Choose the codebase variant you want to run:

### Running InventoryHub-API (Stateless JWT)
```bash
cd InventoryHub-API
npm install
# Configure .env (MONGO_URI, JWT_SECRET, PORT)
npm run dev
```

### Running InventoryHub-Secure (Production Hardened)
```bash
cd InventoryHub-Secure
npm install
# Configure .env (MONGO_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, PORT)
npm run dev
```

### Running InventoryHub-Session (Stateful Session)
```bash
cd InventoryHub-Session
npm install
# Configure .env (MONGO_URI, SESSION_SECRET, PORT)
npm run dev
```

---

## 📖 Deep-Dive Documentation Links

- 🛡️ [Penetration Test & Audit Report (`PENTEST_REPORT.md`)](./PENTEST_REPORT.md)
- 📄 [Full Architecture Comparison (`ARCHITECTURE_COMPARISON.md`)](./ARCHITECTURE_COMPARISON.md)
- 📄 [InventoryHub-API Technical Documentation](./InventoryHub-API/README.md)
- 📄 [InventoryHub-Secure Technical Documentation](./InventoryHub-Secure/README.md)
- 📄 [InventoryHub-Session Technical Documentation](./InventoryHub-Session/README.md)
"# -InventoryHub-architecture-suite" 
