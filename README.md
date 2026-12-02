# E-Retail Management System

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** retail inventory, sales, purchase restock, reporting, and role-based access control (RBAC) platform featuring a tactile 3D-inspired UI built with **React**, **Vite**, and **Tailwind CSS v4**.

## Key Features

- **Authentication & RBAC:** Cookie-secured JWT sessions with role-based navigation and route/action permissions for `admin`, `seller`, `purchaser`, and `auditor`.
- **Executive Overview:** Role-aware dashboard with live KPI aggregates, inventory valuation metrics, operational health indicators, and recent transactions.
- **Products & Inventory:** SKU catalog management, retail and cost pricing, stock levels, search, and low-stock filtering.
- **Sales & Refunds:** Multi-item invoice creation, payment method tracking, invoice filtering, and full/stock-restoring refunds.
- **Purchases & Restock:** Supplier purchase batch recording, batch unit cost calculation, and purchase order cancellations.
- **Reports & Analytics:** Consolidated cashflow, revenue vs. purchase outflow, payment method breakdowns, and valuation summaries.
- **Users & RBAC (`admin`):** Team account provisioning, dynamic role assignment, and active/disabled status toggles.

## Tech Stack

- **Frontend:** React, Vite, React Router, Axios (`withCredentials: true`), Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express.js, MongoDB / Mongoose, JWT & HTTP-only Cookies
- **Typography & UI:** `Inter` & `Plus Jakarta Sans` with a custom 3D elevated card, well, and button system

## Project Structure

```text
E-Retail-Management-System/
├── backend/                # Express REST API, auth, RBAC, models, controllers, routes
├── frontend/               # Vite + React 3D UI workspace
│   └── src/
│       ├── api/            # Axios client configuration
│       ├── components/     # DashboardLayout & shared UI components
│       ├── context/        # AuthContext session & role state
│       └── pages/          # Login, Overview, Products, Sales, Purchases, Reports, Users
├── .env.example            # Environment variable template
└── README.md
```

Local Setup & Run Instructions

1. Clone & Configure Environment

git clone https://github.com/ArsalanMohazam/E-Retail-Management-System.git
cd E-Retail-Management-System
cp .env.example .env

2. Start Backend Server (:5000)

cd backend
npm install
npm run dev

3. Start Frontend Dev Server (:3000)

Open a second terminal in frontend/:

cd frontend
npm install
npm run dev

Open http://localhost:3000 in your browser.

4. Production Build Check

cd frontend
npm run build

Living Documentation Note

This README.md and .env.example are maintained iteratively alongside feature updates, schema/endpoint changes, and deployment workflows.
