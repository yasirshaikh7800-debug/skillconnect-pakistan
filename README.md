# Sunrise Public School — School Management Website

A complete school website with a public site, an admin console and a parent portal.

- **Frontend:** HTML, CSS and vanilla JavaScript with **Bootstrap 5** (`frontend/`)
- **Backend:** **Node.js + Express + MongoDB (Mongoose)** (`backend/`)
- The Express server serves both the API (`/api/*`) and the static frontend, so everything runs on
  one origin at <http://localhost:3000>.

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Home: school name, logo placeholder, navigation, highlights |
| `admission.html` | Online admission form (saves an application, returns an application number) |
| `fees.html` | Fee structure for everyone + the signed-in parent's vouchers and dues |
| `attendance.html` | Attendance percentage and recent daily records for parents |
| `result.html` | Exam results with subject marks, percentage and grade |
| `contact.html` | Contact details and an enquiry form that lands in the admin inbox |
| `parent-login.html` | Parent sign-in with **application number + phone number** |
| `admin-login.html` | Staff sign-in with **username + password** |
| `admin-dashboard.html` | Stats, admission approvals, student list and message inbox |

## Demo accounts

| Role | Credentials |
| --- | --- |
| Admin | `admin` / `Admin@123` |
| Parent | application `A-2024-001`, phone `0300-1234567` |
| Parent | application `A-2024-002`, phone `0321-9876543` |

The admin account and demo students are created by the seed script. Change the admin password
before using the site for real.

## Backend structure

```
backend/
├── server.js                 # Express app: API routes + static frontend
├── seed.js                   # Demo data (idempotent)
├── config/db.js              # MongoDB connection with retries
├── models/                   # Mongoose schemas
│   ├── Admin.js  Student.js  Fee.js
│   ├── Attendance.js  Result.js
│   └── Admission.js  ContactMessage.js
├── controllers/              # Business logic per feature
│   ├── authController.js     # admin + parent login
│   ├── parentController.js   # profile, fees, attendance, results
│   ├── adminController.js    # dashboard stats, student list
│   ├── admissionController.js
│   └── contactController.js
├── routes/                   # Express routers (public + role-protected)
├── middleware/
│   ├── auth.js               # JWT sign / verify / role guard
│   └── error.js              # JSON 404 + central error handler
└── .env.example              # All environment variables, documented
```

## API

| Method | Route | Access |
| --- | --- | --- |
| POST | `/api/auth/admin/login` | public |
| POST | `/api/auth/parent/login` | public |
| POST | `/api/admissions` | public |
| GET / PATCH | `/api/admissions`, `/api/admissions/:id/status` | admin |
| POST | `/api/contact` | public |
| GET | `/api/contact` | admin |
| GET | `/api/parent/profile`, `/fees`, `/attendance`, `/results` | parent |
| GET | `/api/admin/stats`, `/api/admin/students` | admin |
| GET | `/api/health` | public |

Protected routes expect `Authorization: Bearer <token>`.

## Running locally (without Docker)

1. Start MongoDB (local install or Atlas cluster).
2. `cd backend && cp .env.example .env` and set `MONGODB_URI` and a long `JWT_SECRET`.
3. `npm install && npm run seed && npm run dev`.
4. Open <http://localhost:3000>.

## Running in the Base44 sandbox

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

This starts MongoDB, runs the seed, then starts the Express server on port 3000 with `--watch`.
`JWT_SECRET` is supplied as a platform secret (`/run/base44/app.env`), not committed to the repo.

## Notes

- Passwords are hashed with bcrypt; logins return a JWT stored in `localStorage`.
- Approving an admission automatically creates the student record, which unlocks that family's
  parent portal login.
- The unrelated `apps/` folder in this repository (the previous SkillConnect project) is not part of
  this app and is not started by the sandbox compose file.
