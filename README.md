# Local Farmer Market Information System — Karnataka (`RaithaSanthe / ರೈತ ಸಂತೆ`)

A full-stack bilingual (English & Kannada) agricultural marketplace and APMC market price information system built for Karnataka, India.

> **Runtime Note:** In this Node.js execution environment (Node v22), Java 17 and Maven are not pre-installed, so the live application runs as a single-command full-stack Express + `@libsql/client` (Turso Cloud or local SQLite fallback) + BCrypt + React + Chart.js web application on port `3000`. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to persist all data in Turso cloud; if `TURSO_DATABASE_URL` is unset, it automatically falls back to `./data/farmer_market.db`.

---

## Features Implemented

1. **Home Page**: Split hero with live Karnataka crop + district search bar, quick-action cards, quantitative summary strip, and featured farm harvests.
2. **Authentication & Role-Based Access Control**: Registration for Farmers & Customers, BCrypt password hashing (`bcryptjs`), session cookies (`HttpOnly; Secure; SameSite=None; Partitioned`) + Bearer token auth, and role-based route protection (`FARMER`, `CUSTOMER`, `ADMIN`).
3. **Farmer Dashboard**: Large, plain-language controls for farmers to add, edit, delete, and toggle stock availability on their own crop listings.
4. **Crop Availability & Favourites**: Card grid with search, category, Karnataka district, max price filter, sorting (`Newest`, `Price Low-High`, `Price High-Low`, `Nearest to Me`), pagination, full crop detail page with direct farmer phone/email contact, and customer favourites.
5. **Market Price Comparison**: Crop selector comparing min, modal, and max prices across Karnataka APMC yards in both a sortable table and a **Chart.js** bar chart highlighting the cheapest market.
6. **Karnataka Market Directory**: 12 seeded Karnataka APMC & regional markets with address, district, market days, timings, clickable phone numbers, and Google Maps links.
7. **Location Search (Haversine)**: "Use My Location" browser GPS button plus quick Karnataka city/district selector to sort crops and markets by great-circle distance in kilometers.
8. **Admin Dashboard**: Platform KPIs, category & district breakdowns, and full CRUD management for Users, Crop Listings, Markets, and Market Prices.
9. **Bilingual English / Kannada (`EN | ಕನ್ನಡ`) Switcher**: Instant UI translation covering navigation, forms, dashboards, categories, units, statuses, and Karnataka district names.

---

## Prerequisites & One-Command Run Steps

### Prerequisites
- **Node.js 20+**
- **npm**
- *(Optional for cloud persistence)* `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in environment / `.env`

### Run Locally (One Command)
```bash
npm install && npm run dev
```
The server automatically initializes tables and seeds all Karnataka data in Turso (when `TURSO_DATABASE_URL` is set) or falls back to `./data/farmer_market.db`, serving the app at **http://localhost:3000**.

### Production Build & Start
```bash
npm run build
npm start
```

---

## Seeded Data Overview

- **Users (9)**: 1 Admin, 5 Karnataka Farmers, 3 Customers
- **Crop Listings (28)**: Vegetables, Fruits, Grains & Millets, Pulses, Spices & Coffee, and Oilseeds across Mandya, Kolar, Haveri, Hassan, Kodagu, Mysuru, Davanagere, Kalaburagi, Belagavi, Ballari, Udupi, and Tumakuru
- **Karnataka Markets (12)**: Yeshwanthpur APMC, Kolar Tomato Market, Mysuru Bandipalya APMC, Mandya APMC, Hassan APMC, Byadagi Chilli APMC, Hubballi Amargol APMC, Belagavi APMC, Shivamogga APMC, Tumakuru APMC, Davanagere APMC, Kalaburagi Tur Dal APMC
- **Market Price Records (72)**: 9 staple crops compared across 8 markets each

---

## Test Logins

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@farmermarket.com` | `Admin@123` |
| **Farmer (Mandya)** | `ramesh.gowda@farmermarket.com` | `Farmer@123` |
| **Farmer (Kolar)** | `lakshmi.devi@farmermarket.com` | `Farmer@123` |
| **Farmer (Haveri)** | `basavaraj.patil@farmermarket.com` | `Farmer@123` |
| **Farmer (Hassan)** | `manjunath.naik@farmermarket.com` | `Farmer@123` |
| **Farmer (Kodagu)** | `kavitha.hegde@farmermarket.com` | `Farmer@123` |
| **Customer (Bengaluru)** | `ananya.rao@farmermarket.com` | `Customer@123` |
| **Customer (Mysuru)** | `karthik.sharma@farmermarket.com` | `Customer@123` |
| **Customer (Dharwad)** | `priya.kulkarni@farmermarket.com` | `Customer@123` |

---

## Verified End-to-End Test Results

Executed against live server at `http://127.0.0.1:3000`:
- `GET /api/health` → `200 OK` (`database: sqlite`, `region: Karnataka`)
- `GET /` → `200 OK` (serves application HTML)
- `GET /api/crops?limit=100&lat=12.9716&lng=77.5946&sort=distance` → `200 OK` (`total: 28`, Haversine `distance_km` sorted ascending)
- `GET /api/markets?lat=12.9716&lng=77.5946&sort=distance` → `200 OK` (`12` markets with Google Maps links)
- `GET /api/prices/compare?crop=Tomato` → `200 OK` (`8` market rows, `is_cheapest: true` on lowest modal price)
- `GET /api/admin/stats` (unauthenticated) → `401 Unauthorized`
- Farmer login + `GET /api/admin/stats` → `403 Forbidden` (RBAC verified)
- Farmer `POST /api/crops` → `201 Created`; cross-farmer `PUT /api/crops/:id` → `403 Forbidden`; owner `DELETE /api/crops/:id` → `200 OK`
- Customer login + `GET /api/favourites` → `200 OK` (`2` seeded favourites)
- Admin login + `GET /api/admin/stats` → `200 OK` (`totalUsers: 9`, `totalPrices: 72`)
- `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`) → passed with 0 errors
