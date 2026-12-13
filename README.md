# PropPulse — Real Estate & Property Management Portal

A full-stack Real Estate & Property Management Portal built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** (Light & Dark mode), **Prisma ORM**, and **MySQL** (configured for Laravel Herd).

## Core Features

- **Public Property Listings (`/`, `/properties/[id]`)**: Search by keyword or city, filter by property type, bedrooms, and rent range, and submit lease inquiries.
- **Multi-Role Access (`/login`, `/register`)**: JWT `httpOnly` cookie authentication with `TENANT`, `LANDLORD`, and `ADMIN` roles plus one-click Demo Credentials.
- **Tenant Dashboard (`/dashboard/tenant`)**: Active lease & occupancy details, maintenance ticket submission & tracking, and rent invoice payments with receipt numbers.
- **Landlord / Property Manager Dashboard (`/dashboard/landlord`)**: Property CRUD & occupancy rate KPIs, lease creation/management, maintenance ticket workflow, and **automated monthly rent invoice generation** + payment ledger.

## Local Setup (Herd MySQL)

1. **Create the MySQL database**:
   ```sql
   CREATE DATABASE IF NOT EXISTS property_management_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. **Install dependencies & configure environment**:
   ```powershell
   copy .env.example .env
   npm install
   npx prisma generate
   npx prisma db push
   npm run db:seed
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Tenant** | `tenant@demo.com` | `Password123!` |
| **Landlord** | `landlord@demo.com` | `Password123!` |
| **Admin** | `admin@demo.com` | `Password123!` |
