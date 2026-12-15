# ResolveIT

Complaint Registration and Resolution Tracking System built with React, Express, Prisma/MySQL.

## Setup

1. Install MySQL and create an empty database named `resolveit`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`, `JWT_SECRET`, SMTP and optional AI/SMS variables.
3. Backend:

```powershell
cd server
npm install
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

4. Frontend:

```powershell
cd client
npm install
npm run dev
```

Open http://localhost:5173. API runs on http://localhost:4000.

## Demo accounts

All demo passwords: `Password@123`

- Admin: `admin@resolveit.local`
- Higher authority: `authority@resolveit.local`
- Water officer: `water.officer@resolveit.local`
- Roads officer: `roads.officer@resolveit.local`
- Complainant: `user@resolveit.local`

## Innovative features demo

- AI: open New Complaint, type a description such as “There is a live wire near the hostel,” and click Suggest category.
- Duplicate heatmap: submit nearby complaints in the same category. Open the Hotspot Map to inspect priority markers and location density. Duplicate checking uses 200 m and 0.6 TF-IDF/cosine similarity by default.

## API

- `POST /api/auth/register|login`, `GET /api/auth/me`
- `GET|POST|PUT|DELETE /api/users|departments|categories`
- `POST|GET /api/complaints`, `GET /api/complaints/:id`, status/assignment/comment/feedback/reopen endpoints
- `GET /api/track/:complaintCode`
- `POST /api/ai/classify`, `POST /api/complaints/check-duplicates`
- `POST /api/clusters/:id/support`
- `GET /api/map/complaints`, dashboard, exports and notifications

Send `Authorization: Bearer <token>` for protected endpoints.
