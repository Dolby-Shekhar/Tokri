# Tokri — AI-Powered Full Stack E-Commerce Application

Tokri is a full stack e-commerce platform built with the **MERN** stack (MongoDB, Express, React, Node.js) and enhanced with AI-powered features: personalized product recommendations, natural-language product search, a shopping assistant chatbot, review sentiment analysis, and trending products.

## ✨ Features

- **Authentication** — Register, login, JWT-based sessions, password reset via email (Resend)
- **Products & Categories** — Browse, search, filter, and view product details with reviews and ratings
- **Cart & Wishlist** — Persistent cart and wishlist per user
- **Checkout & Orders** — Place orders and view order history
- **Admin Dashboard** — Manage products, categories, and orders
- **AI Features**
  - Personalized recommendations for logged-in users
  - AI-powered natural-language search
  - Chatbot shopping assistant
  - Review sentiment analysis
  - Trending products
- **Security** — Helmet, CORS, rate limiting, input validation & sanitization

## 🧱 Tech Stack

| Layer    | Technologies                                                 |
| -------- | ------------------------------------------------------------ |
| Frontend | React 18, React Router 7, Axios, Framer Motion, Vite         |
| Backend  | Node.js, Express, Mongoose, JWT, bcryptjs, express-validator |
| Database | MongoDB                                                      |
| Tooling  | Concurrently, Nodemon, Node.js built-in test runner          |

## 📁 Project Structure

```
Tokri/
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Route handlers (auth, products, cart, orders, AI...)
│   ├── middleware/      # Auth, validation, sanitization, error handling
│   ├── models/          # Mongoose schemas (User, Product, Order, Cart...)
│   ├── routes/          # API route definitions
│   ├── data/            # Database seeder
│   ├── scripts/         # Maintenance scripts (fix-images.js)
│   ├── test/            # API tests
│   └── server.js        # Express app entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, Chatbot, ProductCard, Footer...
│   │   ├── pages/       # Home, Login, Cart, Checkout, Admin...
│   │   ├── context/     # Auth, Cart, Wishlist contexts
│   │   ├── services/    # API client
│   │   └── styles/      # CSS
│   └── vite.config.js
└── package.json         # Root scripts (runs both apps concurrently)
```

## 🚀 Getting Started

### Prerequisites

- **Node.js ≥ 20.19.0**
- **MongoDB** — a local instance or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Dolby-Shekhar/Tokri.git
   cd Tokri
   ```

2. Install dependencies for all packages:

   ```bash
   npm run install-all
   ```

3. Create your environment file. Copy `.env.example` to `backend/.env` and fill in the values (never commit this file):

   ```env
   NODE_ENV=development
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/ecommerce
   JWT_SECRET=your-secret-key
   JWT_EXPIRES_IN=7d
   FRONTEND_URL=http://localhost:3000
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=strong-admin-password
   ADMIN_NAME=Admin User
   APP_URL=http://localhost:3000
   RESEND_API_KEY=your-resend-api-key
   MAIL_FROM="Tokri <no-reply@yourdomain.com>"
   ```

### Seed the Database

Populate products, categories, and an admin account:

```bash
npm run seed
```

### Maintenance

Check every product/category image URL and replace dead ones (add `--dry` via `cd backend && node scripts/fix-images.js --dry` to preview only):

```bash
npm run fix-images
```

### Run in Development

Start both the backend (port 5000) and frontend (port 3000) concurrently:

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### Production

Build the frontend and start the backend:

```bash
npm run build
npm start
```

## 🔌 API Overview

All routes are prefixed with `/api`.

| Area     | Endpoints                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Auth     | Register, login, password reset                                                                                                |
| Products | CRUD, reviews, categories                                                                                                      |
| Cart     | Add / update / remove items                                                                                                    |
| Wishlist | Add / remove items                                                                                                             |
| Orders   | Create orders, list user orders                                                                                                |
| AI       | `GET /api/ai/recommendations`, `POST /api/ai/search`, `POST /api/ai/chatbot`, `POST /api/ai/sentiment`, `GET /api/ai/trending` |

## 🧪 Testing

Backend tests use Node's built-in test runner:

```bash
cd backend
npm test
```

## ☁️ Deployment

A `render.yaml` blueprint is included for deploying to [Render](https://render.com) — connect your repo and Render will provision the service using the defined configuration.

## 📄 License

This project is for educational/portfolio purposes. Add a license of your choice before publishing.
