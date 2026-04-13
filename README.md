# mern-mysql-auth-crud

A full-stack web application built with React, Node.js, Express, and MySQL. Features JWT-based authentication with password reset via email, and full CRUD functionality for user-owned items.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Axios, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MySQL 8+ |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Email | Nodemailer (Gmail SMTP) |

---

## Project Structure

```
mern-mysql-auth-crud/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── itemController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── itemRoutes.js
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js
│   │   │   ├── authApi.js
│   │   │   └── itemApi.js
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ForgotPassword.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── PublicRoute.jsx
│   │   │   ├── Register.jsx
│   │   │   └── ResetPassword.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
├── screenshots/
├── database.sql
└── README.md
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MySQL](https://dev.mysql.com/downloads/) 8 or higher
- A Gmail account with an [App Password](https://myaccount.google.com/apppasswords) (for password reset emails)

---

## 1. MySQL Setup

Open your MySQL client or MySQL Workbench and run:

```sql
source /path/to/mern-mysql-auth-crud/database.sql
```

Or paste the contents of `database.sql` directly. This will:
- Create the `mern_auth_db` database
- Create the `users` table (with reset token fields)
- Create the `items` table (with status enum and foreign key)

---

## 2. Backend Setup

```bash
cd backend
npm install
```

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=mern_auth_db
JWT_SECRET=your_strong_secret_key
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_gmail_app_password
FRONTEND_URL=http://localhost:5173
```

Start the development server:

```bash
npm run dev
```

Backend runs on **http://localhost:5000**

---

## 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173**

The `frontend/.env` is pre-configured:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## API Endpoints

### Auth — `/api/auth`

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Login and receive JWT |
| POST | `/api/auth/forgot-password` | No | Send password reset email |
| POST | `/api/auth/reset-password/:token` | No | Reset password with token |
| GET | `/api/auth/me` | Yes | Get logged-in user profile |

### Items — `/api/items`

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/items` | Yes | Get all items for current user |
| GET | `/api/items/stats` | Yes | Get item counts by status |
| GET | `/api/items/:id` | Yes | Get a single item |
| POST | `/api/items` | Yes | Create a new item |
| PUT | `/api/items/:id` | Yes | Update an item |
| DELETE | `/api/items/:id` | Yes | Delete an item |

> All protected routes require `Authorization: Bearer <token>` header.

---

## Features

- **JWT Authentication** — secure login/register with token stored in localStorage
- **Session Restore** — on page refresh, token is validated via `/api/auth/me`
- **Password Reset** — forgot password flow sends a time-limited reset link via email
- **Protected Routes** — unauthenticated users are redirected to `/login`
- **Public Routes** — authenticated users are redirected away from auth pages
- **Item CRUD** — create, read, update, delete items with title, description, and status
- **Item Status** — items can be `active`, `pending`, or `completed`
- **Stats Dashboard** — live count of items by status
- **Ownership Enforcement** — all item queries are scoped to `user_id` at the database level
- **Centralized Error Handling** — Express error middleware returns consistent `{ success, message }` responses
- **Tailwind CSS UI** — clean, responsive card-based layout with loading spinners and alerts

---

## Screenshots

> Add screenshots to the `screenshots/` folder and link them here.

```
screenshots/
├── login.png
├── register.png
├── dashboard.png
└── forgot-password.png
```

---

## .gitignore

Make sure the following are in your `.gitignore` files before pushing to a repository.

**`backend/.gitignore`** (already created):
```
node_modules
.env
```

**Add a root-level `.gitignore`** if needed:
```
node_modules
.env
frontend/node_modules
backend/node_modules
```

> Never commit `.env` files — they contain secrets. Use `.env.example` as the safe template to commit instead.
