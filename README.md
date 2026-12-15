# ShiftPlanner – Employee Shift Roster & Swap Requests (MERN + TypeScript)

```
shiftplanner/
├── backend/    Express + Mongoose + JWT   (routes → controllers → services → models)
└── frontend/   React + Vite + TypeScript  (lucide-react icons, Axios)
```

## Run it locally

**Prerequisites:** Node 18+ and MongoDB (local `mongod`, `docker compose up -d`, or a free MongoDB Atlas cluster).

```bash
# 1. install everything (root + backend + frontend)
npm run install:all

# 2. MongoDB connection – backend/.env is already included and points to
#    mongodb://127.0.0.1:27017/shiftplanner. For Atlas, put your connection string in MONGODB_URI.

# 3. load demo data (manager, 4 employees, a published roster, one open swap)
npm run seed

# 4. start API (http://localhost:5000) and web app (http://localhost:5173) together
npm run dev
```

Or run them separately: `cd backend && npm run dev` and `cd frontend && npm run dev`.

**Demo logins** (after seeding)

| Role     | Email                        | Password       |
|----------|------------------------------|----------------|
| Manager  | manager@shiftplanner.com     | Manager@123    |
| Employee | alice / bob / carol / dave @shiftplanner.com | Employee@123 |

## How the swap flow works

1. Employee (e.g. Alice) opens the roster and clicks the swap icon on her own future shift, picks a colleague (optionally one of their shifts in exchange).
2. Colleague (Bob) opens **Swaps** and accepts or declines → status `pending_manager` or `declined`.
3. Manager opens **Swaps** and approves or rejects. **Only on approval** are the shifts reassigned (inside a MongoDB transaction).
4. The roster page always reads current ownership, so approved swaps show up immediately (tagged "swapped").

## Business rules (enforced in `backend/src/services`)

| Rule | Where |
|------|-------|
| Swap takes effect only after colleague **and** manager approve | `swapService.respondToSwap` / `decideSwap` (manager can't approve while `pending_colleague`) |
| No overlapping shifts for one employee on the same day | `shiftService.assertNoOverlap` – used on create, edit, drag-and-drop, swap request, and again at swap approval |
| Other checks | no self-swap, own shift only, no past shifts, one open swap per shift, shifts must be inside the roster's week, shifts with an open swap can't be moved/deleted, roster must be published for swaps |

Violations return a clear message, e.g. `409 {"message":"Bob already has an overlapping shift on 2026-12-18 (14:00-22:00)"}`.

## Features
- Manager: create weekly roster, **drag-and-drop calendar** (drag shift templates onto a cell, or drag shifts between employees/days), publish roster, manage employees
- Employee: view published roster, request swap, accept/decline requests, cancel own request
- **Hours & overtime report** per week (limit per employee, overtime highlighted) and an **audit log**
- JWT auth + role middleware, Mongoose indexes on frequent queries

## REST API (all under `/api`, JWT `Authorization: Bearer <token>`)

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| POST | /auth/login, /auth/register* | public | *register only works on an empty DB (first manager) |
| GET | /auth/me | any | current user |
| GET / POST / PATCH | /employees, /employees/:id | any / manager | list, create, update |
| GET / POST | /rosters | any / manager | list, create (`weekStart` must be a Monday) |
| GET | /rosters/week/:weekStart | any | roster + shifts (employees see published only) |
| PATCH | /rosters/:id/status | manager | publish / back to draft |
| POST / PATCH / DELETE | /shifts, /shifts/:id | manager | create, edit/reassign, delete |
| POST / GET | /swaps | any | request, list (employees see their own) |
| PATCH | /swaps/:id/respond `{accept}` | colleague | accept/decline |
| PATCH | /swaps/:id/decision `{approve,note}` | manager | final approval |
| PATCH | /swaps/:id/cancel | requester | cancel |
| GET | /reports/hours?weekStart= , /reports/audit | manager | hours/overtime, audit log |

## Demo script (normal + rule-violation cases)
1. Log in as **alice**, swap her Friday morning shift → see **Swaps** (sample request already seeded from Alice to Bob).
2. Log in as **manager**, open the request while it's still pending Bob → it can't be approved yet.
3. Log in as **bob**, accept. Back as **manager**, approve → roster now shows the shift under Bob.
4. As manager, drag a shift onto a cell where that employee already has an overlapping shift → error banner.
5. Try to move a shift that has an open swap → rejected.

## Deploy
**Backend → Render** (Web Service, root directory `backend`)
- Build: `npm install && npm run build`   Start: `npm start`
- Env: `MONGODB_URI` (Atlas), `JWT_SECRET`, `CLIENT_ORIGIN=https://<your-app>.vercel.app`
- In Atlas allow Render's IPs (Network Access → `0.0.0.0/0` for a demo). Atlas is a replica set, so real transactions are used.

**Frontend → Vercel** (root directory `frontend`, framework Vite)
- Env: `VITE_API_URL=https://<your-service>.onrender.com/api`
- `vercel.json` already rewrites all routes to `index.html`.
- Seed production data once from your machine: set `MONGODB_URI` to the Atlas string and run `npm run seed` (note: seeding wipes the collections).

## Notes
- Passwords are hashed with `bcryptjs` (pure JS drop-in for `bcrypt`, avoids native build problems on Windows/Render).
- Against a standalone local `mongod` (no replica set) the approval step automatically falls back to non-transactional writes.
- Overnight shifts (end time past midnight) are not supported; a shift must end the same day.
- Next steps: Jest + Supertest tests, Socket.io live updates, Redis caching, Docker/CI.
