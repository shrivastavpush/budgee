# Budgee - Personal Finance Management Application

<div align="center">

![Budgee Logo](budgee.png)

[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

A modern, secure, and intuitive personal finance management application that helps users track their income, expenses, and financial goals.

[Live Demo](https://budgee-rho.vercel.app) · [Report Bug](https://github.com/shrivastavpush/budgee/issues) · [Request Feature](https://github.com/shrivastavpush/budgee/issues)

</div>

## 📋 Table of Contents

- [About The Project](#-about-the-project)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Installation](#-installation)
- [API Documentation](#-api-documentation)
- [Contributing](#-contributing)
- [Authors](#-authors)

## 🎯 About The Project

Budgee is a comprehensive personal finance management application designed to help users take control of their financial life. Built with modern technologies and best practices, it offers a secure and intuitive platform for managing financial transactions, tracking expenses, and visualizing financial data through interactive dashboards.

### Key Highlights

- 🔒 **Secure Authentication**: JWT-based authentication system
- 📱 **Responsive Design**: Works seamlessly across all devices
- 📊 **Data Visualization**: Interactive charts and graphs
- 💾 **Data Export**: Excel export functionality
- ₹ **INR First**: Indian Rupee formatting (lakh/crore grouping) and paise-accurate amounts

## ✨ Features

### Core Features

- 🔐 **Secure User Authentication**
  - Short-lived JWT access tokens with an httpOnly refresh cookie
  - Protected routes
  - Secure password handling (bcrypt)
- 👤 **Profile Management**
  - Custom profile image upload
  - User information management
- 💰 **Income Management**
  - Add, edit, and delete income entries
  - Categorize income sources
  - Daily overview chart across your whole history window
- 💸 **Expense Tracking**
  - Category-based expense tracking
  - Custom categories support
  - Expense analytics
- 📊 **Interactive Dashboard**
  - Bar Charts for Monthly Comparisons
  - Pie Charts for Category Distribution
  - Line Charts for Trend Analysis
- 📥 **Data Export**
  - Excel export for income
  - Excel export for expenses
  - Optional From/To date range for exports

## 🛠️ Tech Stack

### Frontend

- **Framework**: React.js with Vite
- **Styling**: Tailwind CSS
- **State Management**: React Context API
- **Data Visualization**: Recharts
- **HTTP Client**: Axios
- **Routing**: React Router v7
- **UI Components**: React Icons, Custom Components
- **Formatting**: `Intl` (en-IN) for INR amounts and dates
- **Authentication**: JWT access token + httpOnly refresh cookie

### Backend

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (15-min access token, 7-day refresh cookie)
- **File Upload**: Multer, ImageKit
- **Data Export**: XLSX
- **Security**: Helmet (CSP), CORS allowlist, rate limiting (optional Redis store), mongo-sanitize, hpp
- **Environment**: dotenv

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or higher (22 recommended)
- MongoDB 6 or higher
- npm 9 or higher

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/shrivastavpush/budgee.git
   cd budgee
   ```

2. **Backend Setup**

   ```bash
   cd backend
   npm install
   ```

   Create `.env` file:

   ```
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=a_random_string_of_at_least_32_characters
   CLIENT_URL=http://localhost:5173
   PORT=8000
   IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
   # Optional
   # NODE_ENV=production        (required in production for the refresh cookie)
   # JWT_REFRESH_SECRET=...     (defaults to a value derived from JWT_SECRET)
   # REDIS_URL=...              (shared rate limiting across instances)
   ```

   If you have existing data from before the INR/paise change, run `node scripts/migrate-amount-to-cents.js` once before starting the new version.

3. **Frontend Setup**

   ```bash
   cd ../frontend
   npm install
   ```

   Create `.env` file:

   ```
   VITE_BACKEND_URL=http://localhost:8000
   ```

4. **Start the Application**

   ```bash
   # Start Backend (from backend directory)
   npm run dev

   # Start Frontend (from frontend directory)
   npm run dev
   ```

## 📚 API Documentation

All routes are under `/api/v1` and, except register, login, refresh and logout, require `Authorization: Bearer <access token>`.

### Authentication Endpoints

| Method | Endpoint                    | Description                                          |
| ------ | --------------------------- | ---------------------------------------------------- |
| POST   | `/api/v1/auth/register`     | Register a new user (sets the refresh cookie)        |
| POST   | `/api/v1/auth/login`        | Authenticate user (sets the refresh cookie)          |
| POST   | `/api/v1/auth/refresh`      | Exchange the refresh cookie for a new access token   |
| POST   | `/api/v1/auth/logout`       | Clear the refresh cookie                             |
| GET    | `/api/v1/auth/getUser`      | Get user information                                 |
| POST   | `/api/v1/auth/upload-image` | Upload profile image (authenticated, JPEG/PNG, 2 MB) |

### Income Endpoints

| Method | Endpoint                       | Description                                                          |
| ------ | ------------------------------ | -------------------------------------------------------------------- |
| POST   | `/api/v1/income/add`           | Add new income                                                       |
| GET    | `/api/v1/income/get`           | List income entries (`?page=&limit=`, default 20, max 100)           |
| GET    | `/api/v1/income/overview`      | Daily totals for charts (`?days=`, default 30, max 365)              |
| PATCH  | `/api/v1/income/:id`           | Update income entry                                                  |
| DELETE | `/api/v1/income/:id`           | Delete income entry                                                  |
| GET    | `/api/v1/income/downloadexcel` | Download income as Excel (optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`) |

### Expense Endpoints

| Method | Endpoint                        | Description                                                           |
| ------ | ------------------------------- | --------------------------------------------------------------------- |
| POST   | `/api/v1/expense/add`           | Add new expense                                                       |
| GET    | `/api/v1/expense/get`           | List expense entries (`?page=&limit=`, default 20, max 100)           |
| GET    | `/api/v1/expense/overview`      | Daily totals for charts (`?days=`, default 30, max 365)               |
| PATCH  | `/api/v1/expense/:id`           | Update expense entry                                                  |
| DELETE | `/api/v1/expense/:id`           | Delete expense entry                                                  |
| GET    | `/api/v1/expense/downloadexcel` | Download expenses as Excel (optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`) |

### Other Endpoints

| Method | Endpoint            | Description                                                         |
| ------ | ------------------- | ------------------------------------------------------------------- |
| GET    | `/api/v1/dashboard` | Totals, 30-day expenses, 60-day income and recent transactions      |
| GET    | `/health`           | Liveness and database check (503 when the database is unreachable) |

Amounts are decimal rupees in the API (`amount`, e.g. `1234.56`) and stored as integer paise. Responses include `currency: "INR"`.

## 🗂️ Project Structure

```
backend/   server.js and src/ (app, config, middleware, modules/{auth,income,expense,transactions,dashboard}, utils, jobs)
frontend/  src/ (app, features/{auth,dashboard,income,expense,landing,theme}, shared/{charts,layouts,ui,utils})
docs/      engineering notes: backend and frontend changes, known gaps and roadmaps
```

See [docs/backend-changes-and-roadmap.md](docs/backend-changes-and-roadmap.md) and [docs/frontend-improvements.md](docs/frontend-improvements.md) for details.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Write meaningful commit messages
- Update documentation as needed
- Test your changes thoroughly

## 👥 Authors

**Pushpendra Shrivastav** - [GitHub](https://github.com/shrivastavpush)
