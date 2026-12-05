# FamilyHub

FamilyHub is a private, invitation-only digital family community platform.

**Scope (current build):** NestJS backend API + Angular web frontend. **Mobile app is deferred** (not built).

## What's included
- Phase 1 architecture/docs in `docs/`
- Backend API (`apps/backend`, NestJS + Prisma + PostgreSQL + Redis)
- Web app (`apps/web`, Angular standalone)
- Docker dev infra (`infrastructure/docker/docker-compose.yml`)

## Implemented backend modules (v1 foundation)
- Auth: register/login/refresh/logout/me (JWT access + rotating refresh cookie/session)
- Users: profile get/update
- Families: create/list/get/update/archive (owner/admin protected)
- Memberships: list members, my families, change role, remove member
- Invitations: create/list/accept/approve/reject (hashed token, expiry)
- Feed: family feed, create/get/delete post, comments, reactions
- Media: upload-url/complete/get/list (dev signed URL flow)
- Albums: list/create/get/add media
- Memories: list/create/get
- Events: list/create/get/RSVP
- Messaging: create/list conversations, list/send messages
- Notifications: list/unread/read/read-all
- Admin: dashboard/users/families/audit (platform admin only)
- Audit service (foundation)

## Quick start (local)
### 1) Start infrastructure
```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

### 2) Backend
```bash
cd apps/backend
cp ../../.env.example .env   # or create apps/backend/.env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```
API: `http://localhost:3000/api/v1` (Swagger: `http://localhost:3000/api/docs`)

### 3) Web
```bash
cd apps/web
npm install
npm start
```
Web: `http://localhost:4200` (proxy `/api` -> `http://localhost:3000`)

## Notes
- This is a real foundation, not a mockup, but some Phase 6-10 production hardening items remain (S3 presigner/worker processing, full email/SMS delivery, full RLS policies, full E2E/security/load test suites, CI workflows, production deployment manifests).
- Mobile app is intentionally skipped per request.
