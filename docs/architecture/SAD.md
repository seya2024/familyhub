# FamilyHub — System Architecture Document (SAD)

- **Document:** SAD-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04
- **Status:** Proposed — Phase 1
- **Scope:** NestJS backend + Angular web (mobile deferred; same API)

## 1. Architecture Goals
1. **Security/privacy first** — family data is private; tenant isolation is non-negotiable.
2. **Modular monolith** — simple to build/operate now, extractable later.
3. **API-first** — Angular (and future mobile) consume the same documented contracts.
4. **Async-heavy work off request path** — media/notifications/reminders never block API.
5. **Observable and operable** — logs/metrics/traces/health from day 1.
6. **Testable** — domain/application logic isolated from frameworks.

## 2. System Context (C4 Level 1)
```mermaid
flowchart LR
  U[Family Member / Admin] -->|HTTPS| WEB[Angular Web SPA]
  WEB -->|REST /api/v1 + WSS Socket.IO| API[NestJS API]
  API --> PG[(PostgreSQL)]
  API --> REDIS[(Redis)]
  API --> S3[(MinIO/S3 Private Bucket)]
  API --> Q[BullMQ Jobs]
  Q --> REDIS
  WORKER[NestJS Worker Process] --> Q
  WORKER --> PG
  WORKER --> S3
  WORKER --> EMAIL[Email Provider]
  WORKER --> PUSH[Push Provider]
  API --> OTEL[OpenTelemetry Collector]
  WORKER --> OTEL
  OTEL --> PROM[Prometheus/Grafana]
  NGINX[Nginx Reverse Proxy/CDN edge] --> WEB
  NGINX --> API
  NGINX --> S3
```

## 3. Container/Runtime View (C4 Level 2)
| Container | Tech | Responsibility |
|---|---|---|
| `familyhub-web` | Angular SPA (static build served by Nginx) | Web UI, routing, forms, API consumption. No business logic authority. |
| `familyhub-backend` | NestJS (Express adapter initially) | REST API, auth, authorization, domain orchestration, Socket.IO gateway, OpenAPI. |
| `familyhub-worker` | NestJS standalone worker (same codebase, worker bootstrap) | BullMQ processors: media processing, notifications, emails, reminders, exports, cleanup. |
| `postgres` | PostgreSQL 16+ | Primary relational data, RLS policies. |
| `redis` | Redis 7+ | Cache, BullMQ backend, Socket.IO adapter, rate-limit/session support. |
| `minio` | MinIO (dev) / S3 (prod) | Private media objects. |
| `nginx` | Nginx | TLS termination, reverse proxy, static SPA, request limits. |
| `otel/prometheus/grafana` | Observability stack | Metrics/traces/dashboards/alerts. |

## 4. Architectural Style
### 4.1 Modular Monolith (chosen)
- **Why:** Single deployable backend keeps transactions, debugging, and local dev simple while domain boundaries are still evolving. Team/product scope does not justify distributed-system overhead.
- **Alternatives:** Microservices; serverless functions.
- **Pros:** Simple ops, strong consistency/transactions, lower latency, easier refactor, shared types/contracts.
- **Cons:** Requires discipline to enforce boundaries; one deployable unit.
- **Security implication:** Centralized authZ/audit easier to enforce consistently.
- **Scalability implication:** Scale horizontally by running multiple API/worker instances; extract high-load modules later (media, notifications, messaging) behind interfaces.

### 4.2 Domain-Driven Design + Clean Architecture
- **Domain layer:** entities, value objects, aggregates, domain services, domain events, policies. No Nest/HTTP/Prisma imports.
- **Application layer:** use cases/commands/queries, DTO mapping, transaction boundaries, authorization checks orchestration, ports (interfaces).
- **Infrastructure layer:** Prisma repositories, S3 client, Redis, email/SMS/push adapters, BullMQ, Socket.IO adapters.
- **Presentation layer:** Nest controllers, guards, pipes, interceptors, WebSocket gateways; Angular components/services.

Dependency rule: Presentation -> Application -> Domain. Infrastructure implements Application ports.

### 4.3 API-first
REST is the primary contract. OpenAPI generated from DTOs/decorators and published. Angular uses generated/typed client contracts from `packages/api-contracts`.

## 5. Backend Module (Bounded Context) Design
```mermaid
flowchart TB
  subgraph API[NestJS Modular Monolith]
    AUTH[Identity & Auth]
    USER[User]
    FAMILY[Family]
    INVITE[Invitation]
    MEMBER[Membership]
    FEED[Social Feed]
    MEDIA[Media]
    ALBUM[Albums]
    MEMORY[Memories]
    EVENT[Events & Calendar]
    MSG[Messaging]
    NOTIF[Notifications]
    ADMIN[Administration]
    AUDIT[Audit]
  end
  AUTH --> USER
  AUTH --> AUDIT
  FAMILY --> MEMBER
  INVITE --> MEMBER
  INVITE --> NOTIF
  MEMBER --> AUDIT
  FEED --> MEDIA
  FEED --> MEMBER
  FEED --> AUDIT
  ALBUM --> MEDIA
  ALBUM --> MEMBER
  MEMORY --> MEDIA
  MEMORY --> MEMBER
  EVENT --> MEMBER
  EVENT --> NOTIF
  MSG --> MEMBER
  MSG --> MEDIA
  MSG --> NOTIF
  ADMIN --> AUDIT
  NOTIF --> AUDIT
```

### 5.1 Module Responsibilities and Boundaries
| Module | Owns | Depends on | Public interface |
|---|---|---|---|
| Identity/Auth | users auth, credentials, sessions, tokens, verification, password reset | User, Audit, Redis | AuthService, JwtStrategy, guards |
| User | profile/preferences/settings | Auth (identity) | UserService/ProfileService |
| Family | family aggregate/settings/ownership | Membership, Audit | FamilyService |
| Invitation | invitation lifecycle/tokens | Family, Membership, Notification, Audit | InvitationService |
| Membership | roles/status/authorization context | Family, Audit | MembershipService, FamilyAccessPolicy |
| Social Feed | posts/comments/reactions/reports | Membership, Media, Audit, Notification | FeedService/PostService |
| Media | upload URLs, assets, processing, signed access | Membership, Storage(S3), Queue, Audit | MediaService |
| Albums | albums and album-media links | Media, Membership | AlbumService |
| Memories | memories/timeline/milestones | Media, Membership | MemoryService |
| Events | events/calendar/RSVP/reminders | Membership, Notification, Media | EventService |
| Messaging | conversations/messages/receipts | Membership, Media, Notification, Realtime | MessagingService |
| Notifications | in-app + dispatch jobs | Queue, User prefs | NotificationService |
| Administration | reports/moderation/platform ops | Audit, Membership, User/Family read models | AdminService |
| Audit | immutable audit records | none (sink) | AuditService |

### 5.2 Boundary Rules
- No module reaches into another module's Prisma tables directly; use service/port interfaces.
- Cross-module communication: synchronous service calls for command validation; domain events for side effects (notifications, audit, cache invalidation).
- `family_id` is required on all family-owned aggregates. Repositories expose family-scoped methods (e.g., `findPostByIdForFamily`).

## 6. Domain-Driven Design
### 6.1 Bounded Contexts
Identity, FamilyMembership, SocialContent, MediaAsset, MemoryTimeline, EventsCalendar, Messaging, Notification, Administration/Audit.

### 6.2 Aggregates (key)
- **User** (root): profile, preferences, sessions/devices.
- **Family** (root): settings, ownership; references members.
- **FamilyMembership** (root): userId, familyId, role, status, history.
- **Invitation** (root): familyId, target, tokenHash, expiry, status.
- **Post** (root): familyId, authorMemberId, content, media refs, comments/reactions policies.
- **Comment** (root/child by query): postId, parentId, author.
- **Album** (root): familyId, media attachments.
- **Memory** (root): familyId, date, media attachments.
- **Event** (root): familyId, schedule/timezone, attendees/RSVP.
- **Conversation** (root): family scope/type, members, messages.
- **MediaAsset** (root): owner, familyId, storage key, status, variants.
- **Notification** (root): recipient, type, payload ref, read state.

### 6.3 Domain Events (examples)
`UserRegistered`, `InvitationCreated`, `InvitationAccepted`, `MembershipApproved`, `MemberRoleChanged`, `PostCreated`, `CommentAdded`, `ReactionAdded`, `MediaProcessingCompleted`, `EventReminderDue`, `MessageSent`, `OwnershipTransferred`.

Events are handled in-process initially (transactional outbox pattern for reliability when needed) and dispatch async side effects via BullMQ.

## 7. Backend (NestJS) Architecture
### 7.1 Request Lifecycle
`Nginx -> NestJS -> ValidationPipe -> AuthGuard(JWT) -> FamilyContextGuard/PermissionGuard -> Controller -> Application Service/UseCase -> Domain Policy -> Repository(Prisma) -> PostgreSQL`.

### 7.2 Key Technical Decisions
| Decision | Why | Alternatives | Pros | Cons | Security | Scalability |
|---|---|---|---|---|---|---|
| NestJS modular monolith | Fits DDD, DI, guards, Swagger, workers | Express-only, microservices | Structure, testability, one deploy | Needs discipline | Central guards/policies | Horizontal instances |
| Express adapter first | Mature ecosystem, Socket.IO integration | Fastify first | Lower risk | Slightly less perf than Fastify | Well-known hardening | Adequate; Fastify option later |
| Prisma ORM | Typed schema/migrations/client | TypeORM, Knex | DX, migrations, type safety | Raw SQL needed for some RLS/complex cases | Parameterized queries | Pooling via PgBouncer/prisma |
| PostgreSQL | Relational integrity, RLS, JSONB when needed | MongoDB | Strong constraints/transactions | Schema migrations | RLS/constraints | Read replicas later |
| JWT access + rotating refresh | Stateless API + revocable sessions | Server-only sessions | Scales horizontally | Token handling complexity | Short TTL + rotation/reuse detection | No sticky sessions |
| Redis + BullMQ | Reliable async jobs | In-process queues, RabbitMQ | Simple stack, retries/DLQ | Redis dependency | No sensitive payloads in jobs | Worker horizontal scale |
| S3/MinIO signed direct upload | Large media off API | Upload through API | No API bottleneck | More flow complexity | Signed, scoped, short TTL | Scales with object store |
| Socket.IO + Redis adapter | Real-time messaging/notifications | SSE, raw WS | Rooms, fallback, ecosystem | Stateful connections | Auth handshake + room authZ | Redis adapter + sticky or stateless pubsub |

### 7.3 API Error Contract
```json
{ "error": { "code": "FAMILY_ACCESS_DENIED", "message": "...", "details": [], "traceId": "..." } }
```
HTTP status mapping: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found (or hidden), 409 conflict, 429 rate-limited, 500 internal.

## 8. Angular Web Architecture
### 8.1 Structure
```text
apps/web/src/app/
  core/            (auth, interceptors, guards, api client, config, error handling)
  shared/          (ui components, pipes, directives, utilities)
  features/
    auth/ families/ members/ invitations/ feed/ media/ albums/
    memories/ events/ messaging/ notifications/ profile/ admin/
```

### 8.2 State and Data Flow
- **Server state:** Angular services + RxJS; TanStack Query-like pattern not native, so use dedicated query services or `@tanstack/angular-query` if approved; default to RxJS services with caching signals.
- **Client/UI state:** Angular Signals for local/component state.
- **Forms:** Reactive Forms + schema validation (Zod via adapter or class validators mirrored).
- **Routing:** lazy-loaded standalone feature routes; route guards for UX only.
- **HTTP:** `HttpClient` with interceptors (auth token attach/refresh, error mapping, correlation ID).

### 8.3 Security in Web
- Access token in memory; refresh via HttpOnly secure cookie or protected refresh flow (decision: HttpOnly SameSite cookie for web refresh token; access token in memory). 
- CSRF protection for cookie-based refresh endpoint.
- Route guards are UX only; backend enforces all authorization.

## 9. Real-Time Architecture
- Socket.IO namespace `/realtime`.
- Handshake auth: JWT access token.
- Rooms: `user:{userId}`, `family:{familyId}`, `conversation:{conversationId}`.
- Join family/conversation room only after MembershipService authorization.
- Events: `message.created`, `message.read`, `notification.created`, `event.updated`, `typing` (limited).
- Scale: Redis adapter; stateless API nodes; connection rate limits.

## 10. Media Architecture
- Upload flow: client requests upload intent -> API validates authZ + family membership + file metadata -> API creates `MediaAsset(status=pending)` + signed PUT URL -> client uploads to S3/MinIO -> client calls complete -> API enqueues processing -> worker validates object, extracts metadata, generates thumbnails/transcodes -> updates asset to `ready`/`failed`.
- Downloads: signed GET URLs after authorization; CDN in prod.
- Never proxy large binary through NestJS.

## 11. Observability
- OpenTelemetry SDK in API/worker: HTTP spans, DB spans, queue spans.
- Prometheus metrics: request count/latency/errors, queue depth/failures, WS connections, media processing time.
- Structured JSON logs with `traceId`, `requestId`, `userId`, `familyId` (when authorized context).
- Centralized error monitoring (Sentry-compatible or OpenTelemetry exporter).

## 12. Deployment Architecture
```mermaid
flowchart TB
  Internet --> NGINX[Nginx / TLS]
  NGINX --> WEB[Angular static files]
  NGINX --> API1[NestJS API instance 1]
  NGINX --> API2[NestJS API instance N]
  API1 --> PG[(PostgreSQL Primary)]
  API2 --> PG
  API1 --> REDIS[(Redis)]
  API2 --> REDIS
  WORKER1[Worker 1] --> REDIS
  WORKER1 --> PG
  WORKER1 --> S3[(MinIO/S3)]
  API1 --> S3
  PG --> BACKUP[Backups/WAL]
```

## 13. Key Risks
- Tenant isolation bug -> mitigated by family-scoped repositories, guards, RLS option, tests.
- Media processing backlog -> queue metrics, autoscaled workers, DLQ.
- Refresh token theft/reuse -> rotation, reuse detection, revoke session family.

## 14. Approval Notes
This SAD is the Phase 1 baseline. Implementation starts only after explicit approval. ADRs will be added under `docs/architecture/adr/` during Phase 2+.
