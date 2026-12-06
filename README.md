# StorePulse — Store Rating Management System

A full-stack **Store Rating Management System** built with **React**, **React Router**, **Axios**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MySQL** (`mysql2`). Features unified JWT authentication, bcrypt password hashing, role-based access control across three dashboards (System Administrator, Normal User, and Store Owner), and dynamic SQL rating aggregation.

---

## Architecture & Project Structure

```text
.
├── backend/
│   ├── config/
│   │   ├── db.ts              # MySQL2 connection pool + local SQLite fallback
│   │   └── env.ts             # Environment variable loader
│   ├── controllers/
│   │   ├── adminController.ts # Admin stats, user/store management, owner details
│   │   ├── authController.ts  # Register, login, logout, profile, password update
│   │   ├── ownerController.ts # Store owner scoped analytics & rater list
│   │   └── userController.ts  # Store directory search & rating upsert
│   ├── middleware/
│   │   ├── authMiddleware.ts  # JWT verification & role authorization guards
│   │   └── errorMiddleware.ts # Centralized API error handling
│   ├── models/
│   │   ├── ratingModel.ts     # Transactional rating upsert & aggregation queries
│   │   ├── storeModel.ts      # Store queries with dynamic AVG(rating) SQL joins
│   │   └── userModel.ts       # User queries with filtering & sorting
│   ├── routes/
│   │   ├── adminRoutes.ts
│   │   ├── authRoutes.ts
│   │   ├── ownerRoutes.ts
│   │   └── userRoutes.ts
│   ├── utils/
│   │   ├── appError.ts
│   │   └── jwt.ts             # JWT sign/verify + logout revocation tracking
│   └── validators/
│       └── validators.ts      # express-validator chains matching UI rules
├── database/
│   ├── schema.sql             # Normalized MySQL 8.0+ DDL (users, stores, ratings)
│   └── seed.sql               # Sample seed data with bcrypt password hashes
├── src/
│   ├── components/
│   │   ├── admin/             # AddUserModal, AddStoreModal, UserDetailsModal
│   │   ├── ConfirmDialog.tsx
│   │   ├── SortableHeader.tsx
│   │   └── StarRating.tsx
│   ├── context/
│   │   ├── AuthContext.tsx    # In-memory JWT & user session state
│   │   └── ToastContext.tsx
│   ├── layouts/
│   │   └── DashboardLayout.tsx
│   ├── pages/
│   │   ├── AdminDashboardPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── OwnerDashboardPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── UpdatePasswordPage.tsx
│   │   └── UserDashboardPage.tsx
│   ├── routes/
│   │   └── ProtectedRoute.tsx
│   ├── services/
│   │   └── api.ts             # Axios client with Bearer interceptor
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   └── validation.ts      # Shared client-side form validators
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts                  # Express + Vite full-stack server entrypoint
├── package.json
└── .env.example
```

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **System Administrator** | `admin@storepulse.io` | `Admin@1234` |
| **Normal User** | `ananya.user@storepulse.io` | `User@12345` |
| **Store Owner** | `vikram.owner@storepulse.io` | `Owner@1234` |

*(Additional seeded accounts: `meenakshi.owner@storepulse.io` / `Owner@1234`, `rohan.user@storepulse.io` / `User@12345`, `siddharth.user@storepulse.io` / `User@12345`)*

---

## Validation Rules (Frontend & Backend)

- **Name**: 20 to 60 characters
- **Email**: Standard valid email format, unique across users/stores
- **Address**: Required, maximum 400 characters
- **Password**: 8 to 16 characters, at least 1 uppercase letter, at least 1 special character
- **Rating**: Integer from 1 to 5 (enforced via unique `(user_id, store_id)` constraint so updates never create duplicates)

---

## Installation & MySQL Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure MySQL Database

Ensure MySQL 8.0+ is running, then import the schema and seed data:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and populate your MySQL credentials:

```bash
cp .env.example .env
```

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=store_rating_system
```

*(If `DB_HOST` is left blank during local development without a MySQL server running, the backend automatically initializes an embedded SQLite database with the identical relational schema and seeded demo accounts.)*

### 4. Run the Application

**Development mode (Express API + Vite HMR/middleware on port 3000):**
```bash
npm run dev
```

**Production build & start:**
```bash
npm run build
npm start
```

---

## REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a Normal User account
- `POST /api/auth/login` — Authenticate any role and issue JWT
- `POST /api/auth/logout` — Revoke active JWT (Authenticated)
- `GET /api/auth/me` — Fetch current user profile (Authenticated)
- `PUT /api/auth/password` — Update password after verifying current password (Authenticated)

### System Administrator (`/api/admin`) — *Requires `admin` role*
- `GET /api/admin/dashboard` — Total users, total stores, total ratings, role counts
- `GET /api/admin/users` — List users with `name`, `email`, `address`, `role`, `search`, `sortBy`, `sortOrder`
- `POST /api/admin/users` — Create `admin`, `store_owner`, or `user` account
- `GET /api/admin/users/:id` — Inspect user details (includes owned stores & ratings for `store_owner`)
- `GET /api/admin/store-owners` — List Store Owners for store assignment
- `GET /api/admin/stores` — List stores with filtering, sorting, and SQL average ratings
- `POST /api/admin/stores` — Register a new store and assign an owner

### Normal User (`/api/user`) — *Requires `user` role*
- `GET /api/user/stores` — List/search stores with dynamic overall rating & user's submitted rating
- `POST /api/user/ratings` — Submit a 1–5 rating for a store
- `PUT /api/user/ratings` — Modify previously submitted rating for a store

### Store Owner (`/api/owner`) — *Requires `store_owner` role*
- `GET /api/owner/dashboard` — Scoped store average rating, total ratings count, and rater breakdown
