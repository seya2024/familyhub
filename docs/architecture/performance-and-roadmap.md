# FamilyHub — Performance, Scalability, and Phased Roadmap

- **Document:** PERF-ROAD-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Performance & Scalability Strategy

### 1.1 Targets (initial, validate by measurement)
- Availability 99.9%.
- P95 < 300 ms for ordinary API reads.
- P95 < 500 ms for ordinary writes (excluding media upload/processing).
- Error rate < 1% under planned load.

### 1.2 Design Choices
| Area | Strategy |
|---|---|
| API | Stateless NestJS instances behind LB; horizontal scale |
| DB | PostgreSQL indexes, cursor pagination, connection pooling, query plans reviewed |
| Cache | Redis for hot reads (feed first page, membership context), rate limits, Socket.IO adapter |
| Media | Direct signed upload, async processing, CDN, thumbnails/transcodes |
| Async | BullMQ workers for media/email/push/reminders/exports; retries + DLQ |
| Realtime | Socket.IO + Redis adapter; DB as source of truth |
| Feed | Cursor pagination `(family_id, published_at, id)`; no full load; denormalized counters carefully |

### 1.3 Query/Indexing Rules
- All family list queries scoped by `family_id`.
- Composite indexes for cursor sort.
- Avoid N+1 (Prisma `include/select` discipline, dataloader-style batching where needed).
- EXPLAIN ANALYZE for feed/messages/events queries before release.

### 1.4 Caching Policy
- Cache only non-sensitive or member-scoped data with tenant-aware keys (`family:{id}:...`).
- Invalidate on writes (post created, membership changed, event updated).
- Do not cache authorization decisions globally.

### 1.5 Capacity/Scale Path
- Phase A (v1): single region, 2+ API instances, 1+ worker, managed Postgres/Redis.
- Phase B: add read replica for heavy reads, CDN, more workers.
- Phase C: partition hot tables by family/time only if measured; extract media/notifications workers/services if needed.

## 2. Phased Implementation Roadmap

### Phase 1 — Requirements & Architecture (current)
**Deliverables:** PRD, SRS, SAD, DDD/boundaries, ERD/DB design, API spec, security/multi-tenant/auth, Angular architecture, NestJS architecture, media/realtime, infra/CI/CD, testing, performance, roadmap.
**Exit criteria:** explicit approval.

### Phase 2 — Project Foundation
- Create monorepo (`apps/backend`, `apps/web`, `apps/worker`, `packages/*`).
- Configure TS/ESLint/Prettier/Husky/commitlint.
- NestJS app + Prisma + PostgreSQL + Redis + Docker Compose.
- Angular app shell.
- Health checks, env validation, base CI.
**Exit:** apps boot locally; CI green.

### Phase 3 — Identity & Security
- Register/login/logout/refresh rotation.
- Email verification, password reset.
- Session/device management.
- Guards, rate limiting, audit base.
**Exit:** auth E2E + security tests pass.

### Phase 4 — Family, Membership, Invitations
- Family CRUD/archive.
- Membership roles/status machine.
- Invitations create/accept/approve/reject/cancel/resend.
- Ownership transfer.
**Exit:** tenant isolation tests pass for family/membership.

### Phase 5 — Social Feed
- Posts/comments/reactions/reports.
- Cursor pagination, pinned posts.
**Exit:** feed E2E + cross-family tests pass.

### Phase 6 — Media, Albums, Memories
- Signed uploads, processing worker, thumbnails/transcode.
- Albums and memories timelines.
**Exit:** media authZ + processing tests pass.

### Phase 7 — Events & Calendar
- Events CRUD, RSVP, reminders, calendar views.
**Exit:** timezone/reminder tests pass.

### Phase 8 — Messaging & Notifications
- Conversations/messages REST + Socket.IO.
- Notification center + async email dispatch.
**Exit:** realtime authZ tests pass.

### Phase 9 — Angular Web Completion
- Full web UX for all v1 features.
- Responsive/a11y polish.
**Exit:** web E2E critical flows pass.

### Phase 10 — Production Readiness
- Security hardening/pentest fixes.
- k6 load tests, DB tuning.
- Monitoring/alerts/runbooks.
- Backup/restore drill.
- Staging/prod deployment.
**Exit:** release checklist green.

## 3. Milestone Risks
- RLS complexity: start with app-level checks + tests; add RLS defense-in-depth incrementally.
- Media processing cost: quotas and worker autoscaling.
- Realtime scaling: Redis adapter and load tests before launch.

## 4. Definition of Done (per feature)
- Code + migration + OpenAPI + tests + audit/security checks + docs updated + reviewed.
