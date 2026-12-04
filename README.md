# PawRescue — Pet Rescue, Shelter & Adoption Management Platform

**PawRescue** is a full-stack **TypeScript** platform built to coordinate companion animal rescues, field volunteer dispatches, veterinary medical care, shelter occupancy, and pet adoptions within a unified role-based workspace.

---

## Table of Contents

- [Overview & Core Workflow](#overview--core-workflow)
- [Key Features & Role Capabilities](#key-features--role-capabilities)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema & Sequential Identifiers](#database-schema--sequential-identifiers)
- [Getting Started](#getting-started)
- [Demo Accounts](#demo-accounts)
- [API Reference](#api-reference)
- [Security & Production Notes](#security--production-notes)

---

## Overview & Core Workflow

PawRescue connects community members, field rescue volunteers, and shelter administrators around an end-to-end animal welfare lifecycle:

```text
Community Report (PENDING)
        │  [Admin Verification]
        ▼
  Pet Intake Profile Created (PET-#### • IN_RESCUE)
        │  [Admin Dispatches Volunteer]
        ▼
Field Rescue Assignment (ASSIGNED → IN_PROGRESS → RESCUED / COMPLETED)
        │  [Auto-transitions Pet → IN_CARE]
        ▼
Medical Exams & Shelter Housing (MED-#### / SHL-#### • IN_SHELTER / IN_CARE)
        │  [Marked AVAILABLE for Adoption]
        ▼
Adoption Application (APP-####) → [Admin Transaction Approval] → Adopted (ADP-#### • ADOPTED)
```

---

## Key Features & Role Capabilities

### Role-Based Access Control (RBAC)
| Role | Capabilities |
| :--- | :--- |
| **Community User (`USER`)** | Submit emergency rescue reports with urgency & location, track submitted reports, browse adoptable pets (`AVAILABLE`), and submit/track adoption applications. |
| **Rescue Volunteer (`VOLUNTEER`)** | View assigned rescue operations, update field milestones (`IN_PROGRESS`, `RESCUED`, `COMPLETED`) with notes, log veterinary medical checkups, and view shelter occupancy. |
| **Administrator (`ADMIN`)** | Full analytics overview with interactive charts, triage/verify community rescue reports (auto-generating pet profiles), dispatch volunteers, manage pet profiles, oversee shelters & check-ins/check-outs, approve/reject adoption applications transactionally, and manage user roles. |

### Frontend Experience
- **Light & Dark Theme Support**: Smooth theme switching persisted in local storage (`ThemeContext`) alongside a dedicated light-mode authentication experience.
- **Interactive Analytics Dashboard**: KPI metric cards with count-up animations and Recharts visualizations (rescue & intake trends, species distribution).
- **Rich UI & Animations**: Built with Radix UI primitives, Tailwind CSS, Phosphor Icons, and GSAP page/card transitions.
- **Filtering & Search**: Real-time filtering across pets (by species, status, keyword), rescue reports (by urgency, keyword), and structured modal workflows.

### Backend Reliability & Data Integrity
- **PostgreSQL Transactions**: Atomic operations for report verification + pet creation, shelter check-in capacity enforcement, and adoption approval + pet status transition.
- **Readable Sequential IDs**: Database-generated prefixed IDs (`USR-`, `PET-`, `REP-`, `ASN-`, `MED-`, `SHL-`, `STY-`, `APP-`, `ADP-`) across all models.
- **Validation & Safety Guards**: Prevents duplicate pending adoption applications, blocks double shelter check-ins or exceeding capacity, blocks direct `ADOPTED` status overrides outside the adoption workflow, and prevents admins from demoting themselves.

---

## Tech Stack

### Frontend (`client/`)
- **Core**: React 18, TypeScript, Vite 6
- **Styling & UI**: Tailwind CSS 3, `tailwindcss-animate`, `class-variance-authority`, Radix UI (`dialog`, `select`, `tabs`, `avatar`, `progress`, `separator`, `slot`), Phosphor Icons
- **Charts & Motion**: Recharts, GSAP

### Backend (`server/`)
- **Core**: Node.js (ESM), Express 4, TypeScript (`NodeNext`)
- **Database**: PostgreSQL, Prisma ORM (`@prisma/client` / `prisma`)
- **Security**: `helmet`, `cors`, `express-rate-limit`, `bcryptjs` (cost 12), `jsonwebtoken` (7-day JWT)

---

## Project Structure

```text
pawrescue/
├── package.json                  # Root orchestration scripts (dev, build, typecheck, db:*)
├── .gitignore                    # Protects .env files, node_modules, builds, logs, DB dumps
├── client/                       # React + TypeScript + Vite frontend
│   ├── index.html
│   ├── vite.config.ts            # Vite bundler config + /api proxy to :5000
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx & App.tsx    # App bootstrap & hash-based role routing
│       ├── api.ts                # Fetch wrapper with Bearer JWT injection
│       ├── types/index.ts        # Shared frontend domain types
│       ├── context/              # AuthContext, ThemeContext
│       ├── lib/                  # useLoad, useNotice hooks & cn utility
│       ├── components/           # Layout, SidebarNav, UI primitives & Radix ui/*
│       └── pages/                # Auth, Dashboard, Pets, Reports, Operations, Applications, Medical, Shelters, UserManagement
└── server/                       # Express + TypeScript + Prisma backend
    ├── README.md                 # Detailed backend architecture & API guide
    ├── .env.example              # Environment template
    ├── tsconfig.json
    ├── prisma/
    │   ├── schema.prisma         # PostgreSQL models, enums & sequence-backed IDs
    │   ├── seed.ts               # Demo accounts, shelter, pets, report & sequence sync
    │   └── manual-migrations/    # SQL scripts for migrating legacy IDs to sequential IDs
    └── src/
        ├── index.ts              # Express app, Helmet/CORS/rate-limiter & graceful shutdown
        ├── db.ts                 # Singleton PrismaClient
        ├── types.ts              # AuthUser, AuthRequest, JwtPayload
        ├── middleware/auth.ts    # JWT auth & allow(...roles) middleware
        └── routes/               # auth, reports, pets, assignments, operations, adoptions, dashboard, users
```

> For a deep dive into backend internals, see [`server/README.md`](./server/README.md).

---

## Database Schema & Sequential Identifiers

All primary keys use PostgreSQL sequences (`nextval(...)`) so every entity shares a consistent, human-readable ID across the database, API responses, and UI:

| Model | Prefix | Description |
| :--- | :--- | :--- |
| `User` | `USR-` | Community users, volunteers, and administrators (`role`: `USER`, `VOLUNTEER`, `ADMIN`) |
| `Pet` | `PET-` | Animal profiles (`PET-1000`, `PET-1001`, ...) tracking species, breed, age, `healthStatus`, and `status` |
| `RescueReport` | `REP-` | Community emergency reports (`urgency`: `LOW`, `MEDIUM`, `HIGH`; `status`: `PENDING`, `VERIFIED`, `REJECTED`) |
| `RescueAssignment` | `ASN-` | Volunteer dispatch records (`ASSIGNED`, `IN_PROGRESS`, `RESCUED`, `COMPLETED`, `CANCELLED`) |
| `MedicalRecord` | `MED-` | Clinical examinations, diagnoses, and prescribed treatments |
| `Shelter` | `SHL-` | Partner animal shelters with facility `capacity` |
| `ShelterStay` | `STY-` | Active and historical pet shelter stays (`checkIn`, `checkOut`) |
| `AdoptionApplication` | `APP-` | Adopter applications (`PENDING`, `APPROVED`, `REJECTED`) |
| `Adoption` | `ADP-` | Finalized adoption records enforcing one completed adoption per pet |

---

## Getting Started

### Prerequisites
- **Node.js** `20+`
- **PostgreSQL** `14+`

### 1. Configure Environment
Create a PostgreSQL database (e.g., `pawrescue`), then copy the example environment file:
```bash
cp server/.env.example server/.env
```
Update `server/.env` with your PostgreSQL connection string and a strong JWT secret:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/pawrescue?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

### 2. Install, Migrate, Seed & Run
From the project root:
```bash
npm run install:all
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```
- **Frontend**: `http://localhost:5173` (proxies `/api` requests to `http://127.0.0.1:5000`)
- **Backend API**: `http://localhost:5000` (health check at `/api/health`)

### 3. Typecheck & Production Build
```bash
npm run typecheck   # Runs tsc --noEmit on both server and client
npm run build       # Compiles server TypeScript to server/dist and bundles client to client/dist
```

### Existing Databases (Manual ID Migration)
If upgrading a legacy database created before sequential string IDs were introduced, back up the database first and apply the SQL scripts in `server/prisma/manual-migrations/`:
- `convert_pet_ids_to_pet_numbers.sql`
- `convert_all_ids_to_sequential.sql`

---

## Demo Accounts

Available after running `npm run db:seed` (also accessible via one-click demo buttons on the sign-in page):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@pawrescue.local` | `Admin123!` |
| **Volunteer** | `volunteer@pawrescue.local` | `Volunteer123!` |
| **User** | `user@pawrescue.local` | `User123!` |

---

## API Reference

All protected routes require `Authorization: Bearer <token>`.

| Module | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | API health status check |
| **Auth** | `POST /api/auth/register` | Public | Register a new `USER` account |
| | `POST /api/auth/login` | Public | Authenticate and receive a 7-day JWT |
| | `GET /api/auth/me` | Authenticated | Return current authenticated user |
| **Reports** | `GET /api/reports` | Authenticated | List reports (scoped by role) |
| | `POST /api/reports` | Authenticated | Submit a new rescue report |
| | `PATCH /api/reports/:id/review` | `ADMIN` | Verify (auto-creates `Pet`) or reject a report |
| **Pets** | `GET /api/pets` | Public | List pets (supports `?status=` and `?species=`) |
| | `GET /api/pets/:id` | Public | Get pet details with medical, shelter & report history |
| | `POST /api/pets` | `ADMIN` | Create a new pet profile |
| | `PATCH /api/pets/:id` | `ADMIN` | Update pet details or care/health status |
| **Assignments** | `GET /api/assignments/mine` | `VOLUNTEER`, `ADMIN` | View assigned rescue operations (all for Admin) |
| | `POST /api/assignments` | `ADMIN` | Dispatch a volunteer to a verified report |
| | `PATCH /api/assignments/:id/progress` | `VOLUNTEER`, `ADMIN` | Update operation milestone & field notes |
| **Medical** | `GET /api/medical` | `ADMIN`, `VOLUNTEER` | List veterinary clinical records |
| | `POST /api/medical` | `ADMIN`, `VOLUNTEER` | Log a clinical exam & optionally update pet health |
| **Shelters** | `GET /api/shelters` | `ADMIN`, `VOLUNTEER` | List shelters with active resident stays |
| | `POST /api/shelters` | `ADMIN` | Register a new shelter facility |
| | `POST /api/shelters/stays` | `ADMIN` | Check a pet into a shelter (enforces capacity) |
| | `PATCH /api/shelters/stays/:id/checkout` | `ADMIN` | Check a pet out of a shelter |
| **Adoptions** | `GET /api/adoptions/applications` | Authenticated | List adoption applications (scoped by role) |
| | `POST /api/adoptions/applications` | `USER` | Apply to adopt an `AVAILABLE` pet |
| | `PATCH /api/adoptions/applications/:id/review` | `ADMIN` | Approve (transactionally marks `ADOPTED`) or reject |
| **Dashboard** | `GET /api/dashboard/stats` | `ADMIN` | Aggregate platform counts across all modules |
| **Users** | `GET /api/users` | `ADMIN` | List accounts (supports `?role=` filter) |
| | `PATCH /api/users/:id/role` | `ADMIN` | Update a user's role (`USER`, `VOLUNTEER`, `ADMIN`) |

---

## Security & Production Notes

- **Secrets**: Never commit `.env` files or real credentials. Always rotate `JWT_SECRET` and remove/change demo credentials before deploying.
- **HTTP & Auth Hardening**: Express uses `helmet()`, strict CORS (`CLIENT_URL`), a `1mb` JSON payload limit, and rate limiting on `/api/auth` (`60` requests per 15 minutes in production).
- **Production Deployment**: Deploy behind HTTPS/TLS, configure automated PostgreSQL backups, and consider adding email verification and pet image storage if extending beyond the current scope.
