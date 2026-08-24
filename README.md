# Society Maintenance Tracker

A platform for apartment societies to manage maintenance complaints end to end:
residents raise complaints with photos and track their status history, admins
triage by priority and status with overdue detection, and everyone stays
informed via a notice board and email notifications.

## Screenshots

| Login | My Complaints | Notice Board |
|---|---|---|
| ![Login screen](frontend/public/login.png) | ![Resident complaint list with status and priority badges](frontend/public/complaints.png) | ![Notice board with pinned important notices](frontend/public/notice-board.png) |

## Stack

| Layer    | Choice |
|----------|--------|
| Backend  | Node.js, Express, Prisma ORM |
| Database | SQLite (file-based, zero setup) |
| Auth     | JWT (7-day expiry), bcrypt password hashing, role-based (`RESIDENT` / `ADMIN`) |
| Uploads  | Multer, disk storage, served statically from `/uploads` |
| Email    | Nodemailer — auto-provisions a free Ethereal test inbox if no SMTP env vars are set |
| Frontend | React (Vite), React Router, Axios, Recharts |

## Project layout

```
SMT/
  backend/
    prisma/schema.prisma   # data model
    prisma/seed.js         # admin + demo resident + demo data
    src/routes/            # auth, users, complaints, notices, dashboard, config
    src/middleware/auth.js # JWT verification + role guard
    src/utils/             # mailer, upload (multer), overdue-threshold config
    uploads/                # complaint photos land here
  frontend/
    src/pages/resident/    # complaint list, new complaint, complaint detail
    src/pages/admin/       # complaints, notices, dashboard
    src/context/AuthContext.jsx
```

## Running it

### 1. Backend

```bash
cd backend
npm install
npx prisma migrate dev   # creates dev.db and applies the schema (first run only)
npm run seed              # creates admin + demo resident + sample complaints/notices
npm run dev                # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173 (proxies /api and /uploads to :4000)
```

Open http://localhost:5173.

### Demo accounts (from the seed script)

| Role     | Email                   | Password     |
|----------|--------------------------|--------------|
| Admin    | admin@society.local      | admin123     |
| Resident | resident@society.local   | resident123  |

### Email

No signup required for local dev: on first send, the backend auto-creates a
free [Ethereal](https://ethereal.email) test inbox and logs the credentials
plus a **preview URL** for every email to the backend console — open that URL
to see the actual email that would have been sent. To send real email
instead, set `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` /
`MAIL_FROM` in `backend/.env`.

## Data model

- **User** — `role` (`RESIDENT` | `ADMIN`), `flatNumber`, credentials.
- **Complaint** — `category`, `description`, `photoUrl`, `status`
  (`OPEN` → `IN_PROGRESS` → `RESOLVED`, one-way — a resolved complaint is
  closed and no further status changes are accepted), `priority`
  (`LOW` / `MEDIUM` / `HIGH`), `resolvedAt`.
- **ComplaintStatusHistory** — one row per status change: `status`, `note`,
  `actorId`, `timestamp`. The initial "Complaint raised" entry is written at
  creation time, so the full lifecycle is always in one place.
- **Notice** — `title`, `content`, `important` (pins it to the top of the
  board and triggers an email blast to every resident).
- **Config** — singleton row holding the admin-configurable
  `overdueThresholdDays` used for overdue detection.

SQLite has no native enum type in Prisma, so `role` / `category` / `status` /
`priority` are plain strings validated against fixed sets in the route
handlers (see the `CATEGORIES` / `STATUSES` / `PRIORITIES` constants in
`backend/src/routes/*.js`).

### Overdue detection

A complaint is overdue when it is still `OPEN` or `IN_PROGRESS` and has been
open for `>= overdueThresholdDays` (default 5, admin-configurable from the
Dashboard page). It's computed on read (not a stored flag), so changing the
threshold takes effect immediately across the whole app. The admin complaints
list sorts overdue complaints first, then by priority (High → Low), then by
most recent.

## API summary

All endpoints except `/api/auth/*` and `/api/health` require
`Authorization: Bearer <token>`.

| Method & path | Role | Purpose |
|---|---|---|
| `POST /api/auth/register` | public | Create a resident account |
| `POST /api/auth/login` | public | Get a JWT |
| `GET /api/users/me` | any | Current user profile |
| `POST /api/complaints` | resident | Create a complaint (multipart, optional `photo` field) |
| `GET /api/complaints/mine` | resident | My complaints + full history |
| `GET /api/complaints` | admin | All complaints; query params `category`, `status`, `dateFrom`, `dateTo`; overdue-first sort |
| `GET /api/complaints/:id` | owner or admin | Single complaint + history |
| `PATCH /api/complaints/:id/status` | admin | Body `{ status, note? }` — records history, emails resident, closes on `RESOLVED` |
| `PATCH /api/complaints/:id/priority` | admin | Body `{ priority }` |
| `GET /api/notices` | any | Notice board, important-pinned-first |
| `POST /api/notices` | admin | Body `{ title, content, important? }` — emails all residents if important |
| `GET /api/dashboard` | admin | Totals by status/category + overdue count |
| `GET /api/config/overdue-threshold` | admin | Current threshold |
| `PUT /api/config/overdue-threshold` | admin | Body `{ days }` |

## What's not included

- Password reset flow (not in scope).
- Pagination on complaint/notice lists (fine at demo scale; would add
  cursor-based pagination for a real deployment).
- Real SMTP credentials (Ethereal is used out of the box for zero-setup
  local testing — see the Email section above to switch to a real provider).
