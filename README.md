# FamilyHub

FamilyHub is a private, invitation-only digital family community platform.

<img width="1777" height="871" alt="image" src="https://github.com/user-attachments/assets/b46db6bc-c4ec-4076-a67c-127d5f319e2b" />
<img width="1902" height="896" alt="image" src="https://github.com/user-attachments/assets/34ce5e65-dfef-4574-8838-e1760412d86f" />
<img width="1850" height="837" alt="image" src="https://github.com/user-attachments/assets/98994df5-bb41-46e3-ac18-900771dc0457" />
<img width="1912" height="901" alt="image" src="https://github.com/user-attachments/assets/bf5a5c1c-90ff-4b5f-b8e2-a58f82cc2743" />


**Current scope:** NestJS backend API + Angular web admin console. **Mobile app is intentionally deferred** (families will use mobile later; this repo currently ships backend + web).

## Highlights

- **Private family spaces** (no public discovery) with roles/memberships and invitations
- **Auth:** email/password + JWT access token, rotating refresh session cookie, Google sign-in/sign-up (Google ID token)
- **Gmail-style sign-in loading:** button spinner → clean `/welcome` loading screen (real session/workspace initialization) → dashboard
- **Family features:** feed/posts, comments/replies/likes, reactions, media uploads, albums, memories, events/RSVP, messaging, notifications
- **Admin console (web):** dashboard, families, members, profile, notifications, chat
- **UX:** EN / Oromo / Amharic language selector (default: English), responsive layout, profile avatars, online/offline presence indicator
- **API docs:** Swagger at `/api/docs`

## Tech Stack

- **Backend:** NestJS (TypeScript), Prisma, PostgreSQL
- **Web:** Angular (standalone), TypeScript
- **Realtime:** Socket.IO gateway (authenticated chat/presence foundation)
- **Infra (dev):** Docker Compose (Postgres/Redis/MinIO)

## Project Structure

```text
apps/
  backend/   # NestJS API (/api/v1)
  web/       # Angular web admin console
docs/        # architecture/security/ops docs
infrastructure/docker/  # local dev compose
```

## Quick Start (Local)

### Prerequisites
- Node.js 20+ (Node 24 used in development)
- Docker Desktop (for Postgres/Redis/MinIO)

### 1) Start infrastructure
```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres redis minio
```

### 2) Configure backend env
Create `apps/backend/.env` (or copy from `.env.example`) and set at least:

```env
DATABASE_URL="postgresql://familyhub:familyhub@localhost:5432/familyhub?schema=public"
JWT_ACCESS_SECRET="change-me"
JWT_REFRESH_SECRET="change-me"
WEB_ORIGIN="http://localhost:4200"

# Optional: enables Google sign-in/sign-up
GOOGLE_CLIENT_ID="your-google-web-client-id.apps.googleusercontent.com"
```

> `GOOGLE_CLIENT_ID` is a public OAuth client ID (not a secret). If it is not set, the app still works with email/password and shows a “not configured” message for Google.

### 3) Run backend
```bash
cd apps/backend
npm install
npx prisma generate
npx prisma migrate dev
npm run build
node dist/main.js
```

API: `http://localhost:3000/api/v1`  
Swagger: `http://localhost:3000/api/docs`

### 4) Run web
```bash
cd apps/web
npm install
npm start
```

Web: `http://localhost:4200`

## Google Sign-In Setup (Optional)

1. Create a Google OAuth **Web application** client in Google Cloud Console.
2. Add authorized JavaScript origin: `http://localhost:4200`
3. Set `GOOGLE_CLIENT_ID` in `apps/backend/.env`
4. Restart backend

## Main API Areas

- `/api/v1/auth` - register, login, refresh, logout, me, Google auth
- `/api/v1/users` - profile, heartbeat, avatar
- `/api/v1/families` - family spaces, members, invitations, feed/content
- `/api/v1/media` - media upload/list
- `/api/v1/albums`, `/memories`, `/events`, `/messaging`, `/notifications`
- `/api/v1/admin` - platform admin endpoints

## Notes / Roadmap

This repository contains a working foundation and active feature development. Production hardening still in progress includes:

- S3/MinIO presigned binary upload flow + media processing worker
- Redis/BullMQ background jobs and real email/SMS/push delivery
- Full realtime messaging UX (Socket.IO client) and presence hardening
- Auth/security hardening (password reset, email verification, ownership transfer, audit/RLS hardening)
- Full test suite, CI/CD, observability, and production deployment manifests

## Security

- Never commit secrets (`.env` is ignored)
- Do not trust frontend authorization; backend enforces auth/role/membership checks
- Report vulnerabilities privately to the maintainers

## License

Proprietary / internal (update this section if you plan to open-source).
