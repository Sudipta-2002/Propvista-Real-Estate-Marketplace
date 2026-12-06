# PropVista — Multi-Role Real Estate Marketplace Platform (MERN)

A full-stack **Multi-Role Real Estate Marketplace Platform** connecting 5 distinct seller types (`Individual Owner`, `Individual Agent`, `Agency`, `Channel Partner`, `Builder`) with `Buyers`, governed by `Admin` and `Super Admin` approval workflows. Built with **MongoDB, Express.js, React.js (Vite), Node.js, Tailwind CSS, JWT RBAC, and Cloudinary**.


## Live Project Link:

https://propvista-real-estate-marketplace-f.vercel.app/
---

## Key Features & Architecture

### 1. 8 Platform Roles & Strict Backend RBAC
- **Admin Roles (`Super Admin`, `Admin`)**: Auto-approved. Review and approve/reject pending seller registrations and pending property listings before they go live on the public marketplace.
- **Seller Roles (`Individual Owner`, `Individual Agent`, `Agency`, `Channel Partner`, `Builder`)**: Register with `approvalStatus: 'Pending'`. Enforced at the backend (`requireApprovedSeller` middleware) so unapproved sellers cannot publish or manage live listings.
- **Agency Multi-Agent Structure**: An approved `Agency` can create sub-agents (`Individual Agent` accounts linked via `agencyId`) and assign specific properties and leads to them. Sub-agents only see and manage their assigned properties, leads, and site visits.
- **Buyer**: Auto-approved. Browse approved listings, filter/search, send inquiries (creating Leads), schedule site visits, and submit verified reviews.

### 2. Core Workflows & Business Logic
- **Cloudinary Image Pipeline (`multer` + `cloudinary.uploader.upload_stream`)**: Uploaded property images are streamed directly to Cloudinary inside the isolated `real_estate_marketplace/properties` folder. Base64 image payloads are strictly rejected so MongoDB only stores clean HTTPS image URLs.
- **Double-Booking Prevention (`409 Conflict`)**: Before confirming any `SiteVisit`, the backend checks MongoDB to ensure no other `Confirmed` visit exists for the same `propertyId` OR the same `assignedAgentId` / `sellerId` on the exact same `visitDate` (`YYYY-MM-DD`) and `timeSlot`.
- **Lead Status Pipeline**: Buyer inquiries create `Lead` records tracked across `New` → `Contacted` → `Visit Scheduled` → `Negotiation` → `Closed`.
- **Verified Reviews**: Buyers can only submit a rating (`1–5`) and review for a property if they have a `Completed` `SiteVisit` for that property.
- **Live Role-Based Dashboard Stats**: `/api/dashboard/stats` computes real-time counts from MongoDB tailored to each user's role.

---

## Project Structure

```text
├── backend/
│   ├── config/          # MongoDB connection & Cloudinary upload helper
│   ├── controllers/     # Auth, Admin, Agency, Property, Visit, Lead, Review, Dashboard
│   ├── middleware/      # JWT protect, authorizeRoles, requireApprovedSeller, Multer, Error
│   ├── models/          # User, Property, SiteVisit, Lead, Review
│   ├── routes/          # Modular Express REST API routes
│   ├── seed/            # seedData.js (all 8 roles + demo listings, leads, visits, reviews)
│   ├── .env.example
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/         # Axios instance with JWT interceptor
    │   ├── components/  # Navbar, ProtectedRoute, PropertyCard
    │   ├── context/     # AuthContext
    │   ├── pages/       # Home, PropertyDetail, Login, Register, Dashboard, AdminPanel
    │   └── utils/       # INR formatters, role/status badges, slot constants
    └── package.json
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** connection URI (Atlas or local)
- **Cloudinary** account credentials for property image uploads

### 1. Backend Setup
```bash
cd backend
npm install
```

Create a `backend/.env` file based on `backend/.env.example` (do **not** commit `.env`):
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/real_estate_marketplace?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLIENT_URL=http://localhost:5173
```

Seed the database with sample users for all 8 roles, properties, leads, site visits, and reviews:
```bash
npm run seed
```

Start the backend API server:
```bash
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## Sample Test Credentials (All 8 Roles)

All seeded accounts share the common password: **`Password@123`**

| Role | Email | Phone (10-digit) | Password | Status / Notes |
| --- | --- | --- | --- | --- |
| **Super Admin** | `superadmin@marketplace.com` | `9830010001` | `Password@123` | Auto-approved |
| **Admin** | `admin@marketplace.com` | `9830010002` | `Password@123` | Auto-approved |
| **Individual Owner** | `owner@marketplace.com` | `9830010003` | `Password@123` | Approved seller |
| **Individual Agent** | `agent@marketplace.com` | `9830010004` | `Password@123` | Approved independent agent |
| **Agency** | `agency@marketplace.com` | `9830010005` | `Password@123` | Approved (`Skyline Realty Group`) |
| **Agency Sub-Agent 1** | `subagent1@marketplace.com` | `9830010009` | `Password@123` | Linked to `Skyline Realty Group` |
| **Agency Sub-Agent 2** | `subagent2@marketplace.com` | `9830010010` | `Password@123` | Linked to `Skyline Realty Group` |
| **Channel Partner** | `partner@marketplace.com` | `9830010006` | `Password@123` | Approved seller |
| **Builder** | `builder@marketplace.com` | `9830010007` | `Password@123` | Approved seller |
| **Buyer** | `buyer@marketplace.com` | `9830010008` | `Password@123` | Auto-approved (has completed & pending visits) |
| **Pending Builder** | `pending.builder@marketplace.com` | `9830010012` | `Password@123` | Pending Admin approval (for testing approval queue) |

---

## API Overview

| Module | Endpoints |
| --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Properties** | `GET /api/properties` (public search/filter), `GET /api/properties/:id`, `GET /api/properties/my/listings`, `POST /api/properties` (Cloudinary multipart), `PUT /api/properties/:id`, `DELETE /api/properties/:id` |
| **Admin** | `GET /api/admin/sellers`, `PATCH /api/admin/sellers/:id/approval`, `GET /api/admin/properties`, `PATCH /api/admin/properties/:id/approval` |
| **Agency** | `GET /api/agency/agents`, `POST /api/agency/agents`, `PATCH /api/agency/assign-property`, `PATCH /api/agency/assign-lead` |
| **Site Visits** | `GET /api/visits`, `POST /api/visits`, `PATCH /api/visits/:id/status` (with 409 double-booking guard) |
| **Leads** | `GET /api/leads`, `POST /api/leads`, `PATCH /api/leads/:id/status` |
| **Reviews** | `GET /api/reviews/property/:propertyId`, `GET /api/reviews/eligibility/:propertyId`, `POST /api/reviews` |
| **Dashboard** | `GET /api/dashboard/stats` |

---

## Notes & Scope
- All core features (8-role RBAC, Cloudinary uploads, admin approvals, agency sub-agents, lead pipeline, double-booking prevention, verified reviews, live dashboard KPIs) are implemented and connected end-to-end.
- Email/SMS notifications for approvals or site visits are surfaced via in-app UI banners and toast notifications (external SMTP/SMS gateways are intentionally omitted for local setup simplicity).
