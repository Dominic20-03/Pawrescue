# PawRescue — Pet Rescue & Adoption Management System

A full-stack implementation of the supplied project report. Built with React, Express, PostgreSQL and Prisma.

## Included modules
- Registration/login with bcrypt password hashing and JWT authentication
- Role-based access: USER, VOLUNTEER, ADMIN
- Rescue report submission, verification/rejection and pet linking
- Rescue assignment and volunteer-only progress updates
- Pet profiles and adoption availability
- Medical records
- Shelter management and shelter stay history with capacity validation
- Adoption applications, decisions and transactional adoption completion
- Admin dashboard statistics

The initial release intentionally excludes pet image uploads, donations/payments, real-time notifications, mobile apps, advanced location matching, veterinarian accounts and multi-organization support, as specified in the PDF.

## Requirements
- Node.js 20+
- PostgreSQL 14+

## Setup
1. Create a PostgreSQL database, e.g. `pawrescue`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. From the project root run:
   ```bash
   npm run install:all
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
4. Open the Vite URL (normally http://localhost:5173).

API runs on http://localhost:5000. The frontend proxies `/api` requests to it.

## Demo accounts (after seeding)
- Admin: `admin@pawrescue.local` / `Admin123!`
- Volunteer: `volunteer@pawrescue.local` / `Volunteer123!`
- User: `user@pawrescue.local` / `User123!`

Change demo passwords before deploying. This is a development starter; deploy behind HTTPS, configure production secrets, backups, rate limits and email verification before public use.

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET|POST /api/reports`, `PATCH /api/reports/:id/review`
- `GET|POST /api/pets`, `GET /api/pets/:id`
- `POST /api/assignments`, `GET /api/assignments/mine`, `PATCH /api/assignments/:id/progress`
- `GET|POST /api/medical`, `GET|POST /api/shelters`, `POST /api/shelters/stays`
- `GET|POST /api/adoptions/applications`, `PATCH /api/adoptions/applications/:id/review`
- `GET /api/dashboard/stats`, `GET /api/users?role=VOLUNTEER`, `PATCH /api/users/:id/role` (admin)

All protected endpoints require `Authorization: Bearer <token>`.

## Notes on workflow
- A rescue report is created in `PENDING` state. Admin verification can create a linked pet profile; rejection closes the report.
- Admins assign verified reports to volunteer accounts. Only the assigned volunteer (or an admin) can update an assignment.
- A pet must be `AVAILABLE` before an adoption application can be submitted.
- Approving an adoption application creates the unique adoption record and changes the pet to `ADOPTED` in one PostgreSQL transaction. The database also enforces one completed adoption per pet.
- Shelter check-in checks current occupancy and prevents a pet from having two active stays.
- Administrators can view registered accounts and change a user's role from the **User accounts** workspace page.


## Pet identifiers
Pet IDs are now the single human-readable primary key (`PET-1000`, `PET-1001`, ...). The same value is used by the API, UI, and all pet foreign-key relationships. PostgreSQL generates each new ID from `pet_id_seq`.

For an existing database, back it up, then run `server/prisma/manual-migrations/convert_pet_ids_to_pet_numbers.sql` against it before starting the updated app. It converts existing Pet primary keys and relies on the foreign-key `ON UPDATE CASCADE` behavior created by Prisma. For a brand-new database, run the normal migration command to create the schema from `schema.prisma`, then seed; the demo pets use `PET-1000` through `PET-1002`. The seed synchronizes the sequence so the next created pet receives the next unused number.
