# PawRescue Backend Architecture & Codebase Guide

Complete documentation for the **PawRescue** backend (`server/`), built with **Node.js**, **Express**, **TypeScript**, and **Prisma (PostgreSQL)**.

---

## 1. Tech Stack & Configuration

- **Runtime & Language**: Node.js (`"type": "module"`), TypeScript `^7.0.2`
- **Web Framework**: Express `^4.21.2`
- **Database & ORM**: PostgreSQL with Prisma (`@prisma/client` `^6.2.1`)
- **Security & Auth**: `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `dotenv`

### NPM Scripts (`server/package.json`)
| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `tsx watch src/index.ts` | Start development server with hot reload |
| `build` | `tsc` | Compile TypeScript into `dist/` |
| `start` | `node dist/index.js` | Run compiled production server |
| `typecheck` | `tsc --noEmit` | Run TypeScript type checks |
| `prisma:generate` | `prisma generate` | Generate Prisma Client from schema |
| `prisma:migrate` | `prisma migrate dev --name init` | Run Prisma migrations |
| `prisma:seed` | `tsx prisma/seed.ts` | Seed demo data and align sequences |

### TypeScript Config (`server/tsconfig.json`)
- `target`: `ES2022`
- `module` / `moduleResolution`: `NodeNext`
- `strict`: `true`
- `rootDir`: `./src`, `outDir`: `./dist`

### Environment Variables (`server/.env.example`)
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret key used to sign and verify 7-day JWT tokens
- `PORT`: Server port (defaults to `5000`)
- `CLIENT_URL`: Allowed CORS origin (defaults to `http://localhost:5173`)

---

## 2. Folder Structure

```text
server/
├── .env.example
├── package.json
├── tsconfig.json
├── prisma/
│   ├── schema/*.prisma
│   ├── seed.ts
│   └── manual-migrations/
│       ├── convert_all_ids_to_sequential.sql
│       └── convert_pet_ids_to_pet_numbers.sql
└── src/
    ├── index.ts              # Express app, middleware, route mounting, graceful shutdown
    ├── db.ts                 # Singleton PrismaClient instance
    ├── types.ts              # AuthUser, AuthRequest, JwtPayload interfaces
    ├── middleware/
    │   └── auth.ts           # JWT verification (`auth`) and RBAC (`allow`)
    └── routes/
        ├── auth.ts           # /api/auth
        ├── reports.ts        # /api/reports
        ├── pets.ts           # /api/pets
        ├── assignments.ts    # /api/assignments
        ├── operations.ts     # /api/medical & /api/shelters
        ├── adoptions.ts      # /api/adoptions
        ├── dashboard.ts      # /api/dashboard
        └── users.ts          # /api/users
```

---

## 3. Entry Point, Types & Middleware

### Entry Point (`src/index.ts`)
1. Loads environment variables via `dotenv`.
2. Applies `helmet()`, `cors({ origin: CLIENT_URL, credentials: true })`, and `express.json({ limit: "1mb" })`.
3. Exposes root API directory at `GET /` and health check at `GET /api/health`.
4. Applies `authLimiter` (`15` min window, max `60` requests in production or `1000` in dev) on `/api/auth`.
5. Mounts all feature routers under `/api/...`.
6. Registers a JSON 404 handler and a global error handler (`500`).
7. Starts listening on `0.0.0.0:${PORT || 5000}` and handles `SIGINT` / `SIGTERM` to close the HTTP server and disconnect Prisma cleanly.

### Database Singleton (`src/db.ts`)
Exports a single shared `prisma = new PrismaClient()` instance across all routes and middleware.

### Shared Types (`src/types.ts`)
- `AuthUser`: `{ id, name, email, role }`
- `AuthRequest`: Extends Express `Request` with `user?: AuthUser`
- `JwtPayload`: `{ id, role }`

### Authentication & RBAC (`src/middleware/auth.ts`)
- **`auth`**: Reads `Authorization: Bearer <token>`, verifies it using `JWT_SECRET`, loads the user from Prisma, and attaches `req.user`. Returns `401` if the token is missing, invalid, expired, or the user no longer exists.
- **`allow(...roles)`**: Checks whether `req.user?.role` is included in `roles` (`USER`, `VOLUNTEER`, `ADMIN`). Returns `403` if unauthorized.

---

## 4. Database & Prisma Layer (`prisma/schema/*.prisma`)

All primary keys use PostgreSQL sequences (`nextval(...)`) to generate readable prefixed IDs:

| Model | ID Prefix | Purpose & Key Relations |
| :--- | :--- | :--- |
| `User` | `USR-` | Accounts with unique `email`, `passwordHash`, `phone?`, and `role` (`USER` \| `VOLUNTEER` \| `ADMIN`). |
| `Pet` | `PET-` | Animal profiles with `species`, `breed?`, `ageMonths?`, `healthStatus`, and `status` (`IN_RESCUE` \| `IN_CARE` \| `IN_SHELTER` \| `AVAILABLE` \| `ADOPTED`). |
| `RescueReport` | `REP-` | Community emergency alerts (`animalDescription`, `location`, `urgency`, `status`) linked to `reporter` (`User`) and `pet` (`Pet?`). |
| `RescueAssignment` | `ASN-` | Dispatches linking a `RescueReport` to a `volunteer` (`User`) and optionally a `Pet`, tracking `status` and `progressNote`. |
| `MedicalRecord` | `MED-` | Clinical exams (`examination`, `diagnosis?`, `treatment?`, `visitDate`) linked to `Pet` and `recordedBy` (`User`). |
| `Shelter` | `SHL-` | Shelter facilities with `name`, `address`, `capacity`, and `phone?`. |
| `ShelterStay` | `STY-` | Tracks a `Pet`'s residency in a `Shelter` (`checkIn`, `checkOut?`, `notes?`). |
| `AdoptionApplication` | `APP-` | Applications submitted by `USER`s (`livingSituation`, `experience?`, `reason`, `status`). |
| `Adoption` | `ADP-` | Finalized adoption record with unique `applicationId` and `petId`, linking to `adopter` (`User`). |

### Seeding (`prisma/seed.ts`)
Seeds 3 demo users (`admin@pawrescue.local`, `volunteer@pawrescue.local`, `user@pawrescue.local`), 1 shelter (`Hope Animal Haven`), 3 pets (`PET-1000`–`PET-1002`), 1 verified rescue report, 1 medical record, and realigns all 9 PostgreSQL ID sequences (`setval(..., GREATEST(..., 999))`).

---

## 5. API Route Modules (`src/routes/`)

### Auth (`routes/auth.ts` → `/api/auth`)
- `POST /register` (public): Validates name, email (`EMAIL_REGEX`), and password (`>= 8` chars), hashes password with `bcryptjs` (cost `12`), creates user, returns `201` with 7-day JWT + user object.
- `POST /login` (public): Verifies email and password hash, returns JWT + user object.
- `GET /me` (`auth`): Returns `{ user: req.user }`.

### Rescue Reports (`routes/reports.ts` → `/api/reports`)
All routes require `auth`.
- `GET /`: `ADMIN` sees all reports; `VOLUNTEER` sees reports assigned to them; `USER` sees their own reports.
- `POST /`: Creates a `PENDING` rescue report (`animalDescription` and `location` required).
- `PATCH /:id/review` (`ADMIN`): Runs inside `prisma.$transaction`. Marks report `VERIFIED` or `REJECTED`. When `VERIFIED` and no `petId` is linked, pulls `nextval('pet_id_seq')`, creates a `Pet` (`IN_RESCUE`), and links it to the report.

### Pets (`routes/pets.ts` → `/api/pets`)
- `GET /` (public): Lists pets with optional `?status=` and case-insensitive `?species=` filters, including latest medical record.
- `GET /:id` (public): Returns full pet details with `medicalRecords`, `shelterStays` (with shelter), and `reports`.
- `POST /` (`auth`, `ADMIN`): Creates a pet profile (validates non-negative integer `ageMonths`).
- `PATCH /:id` (`auth`, `ADMIN`): Updates pet fields; blocks setting `status` directly to `ADOPTED` (must go through adoption approval).

### Rescue Assignments (`routes/assignments.ts` → `/api/assignments`)
All routes require `auth`.
- `GET /mine` (`VOLUNTEER`, `ADMIN`): `ADMIN` gets all assignments; `VOLUNTEER` gets their own.
- `POST /` (`ADMIN`): Assigns a `VOLUNTEER` user to a `VERIFIED` report (auto-links `report.petId` if `petId` is omitted).
- `PATCH /:id/progress` (`VOLUNTEER`, `ADMIN`): Assigned volunteer (or admin) updates status (`ASSIGNED`, `IN_PROGRESS`, `RESCUED`, `COMPLETED`, `CANCELLED`) and `progressNote`. If `RESCUED` or `COMPLETED` and `petId` exists, updates `Pet.status` to `IN_CARE`.

### Medical & Shelters (`routes/operations.ts` → `/api`)
- `GET /medical` (`auth`, `ADMIN`, `VOLUNTEER`): Lists medical records ordered by `visitDate` desc.
- `POST /medical` (`auth`, `ADMIN`, `VOLUNTEER`): Creates a `MedicalRecord` and optionally updates `Pet.healthStatus`.
- `GET /shelters` (`auth`, `ADMIN`, `VOLUNTEER`): Lists shelters with active stays (`checkOut: null`).
- `POST /shelters` (`auth`, `ADMIN`): Creates a shelter (requires positive integer `capacity`).
- `POST /shelters/stays` (`auth`, `ADMIN`): Transactional check-in; rejects if shelter is at capacity or pet already has an active stay, and sets `Pet.status` to `IN_SHELTER`.
- `PATCH /shelters/stays/:id/checkout` (`auth`, `ADMIN`): Sets `checkOut` timestamp and updates `Pet.status` to `IN_CARE`.

### Adoptions (`routes/adoptions.ts` → `/api/adoptions`)
All routes require `auth`.
- `GET /applications`: `ADMIN` sees all applications; `USER` sees their own.
- `POST /applications` (`USER`): Submits an application for an `AVAILABLE` pet; prevents duplicate `PENDING` applications (`409`).
- `PATCH /applications/:id/review` (`ADMIN`): Transactional `APPROVED` / `REJECTED` review. On `APPROVED`, verifies the pet is still `AVAILABLE`, creates an `Adoption` record, and updates `Pet.status` to `ADOPTED`.

### Dashboard (`routes/dashboard.ts` → `/api/dashboard`)
- `GET /stats` (`auth`, `ADMIN`): Runs 9 parallel `count()` queries (`reports`, `pendingReports`, `activeRescues`, `pets`, `availablePets`, `pendingApplications`, `completedAdoptions`, `users`, `volunteers`).

### Users (`routes/users.ts` → `/api/users`)
All routes require `auth` + `allow("ADMIN")`.
- `GET /`: Lists users (excluding `passwordHash`), optionally filtered by `?role=`.
- `PATCH /:id/role`: Updates a user's `Role`; prevents admins from demoting their own account.

---

## 6. Core Domain Lifecycle

1. **Report & Triage**: `USER` submits a `RescueReport` (`PENDING`) → `ADMIN` verifies it (`VERIFIED`), atomically creating a `PET-####` profile (`IN_RESCUE`).
2. **Field Rescue**: `ADMIN` creates a `RescueAssignment` for a `VOLUNTEER` → Volunteer marks progress `RESCUED` or `COMPLETED`, transitioning the pet to `IN_CARE`.
3. **Medical & Shelter Care**: `ADMIN`/`VOLUNTEER` log `MedicalRecord` checkups (updating `healthStatus`), and `ADMIN` manages `ShelterStay` check-ins (`IN_SHELTER`) and check-outs (`IN_CARE`), eventually setting the pet to `AVAILABLE`.
4. **Adoption**: `USER` submits an `AdoptionApplication` → `ADMIN` approves it inside a transaction, creating an `Adoption` record and marking the pet `ADOPTED`.
