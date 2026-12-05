# FamilyHub — NestJS Backend Architecture

- **Document:** BE-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Stack
NestJS + TypeScript (strict), Express adapter initially (Fastify evaluatable), Prisma, PostgreSQL, Redis, BullMQ, Socket.IO, Swagger/OpenAPI, JWT/Argon2id.

## 2. Project Structure
```text
apps/backend/
  src/
    main.ts
    app.module.ts
    config/
    common/
      decorators/ guards/ interceptors/ filters/ pipes/ dto/ utils/
    modules/
      auth/
      users/
      families/
      invitations/
      memberships/
      feed/
      media/
      albums/
      memories/
      events/
      messaging/
      notifications/
      admin/
      audit/
    infrastructure/
      prisma/
      redis/
      storage/
      queue/
      mail/
      sms/
      realtime/
      observability/
  prisma/
    schema.prisma
    migrations/
  test/
apps/worker/
  src/ (BullMQ processors; can share backend modules/packages)
```

## 3. Module Internal Pattern
```text
modules/<name>/
  domain/          (entities, value objects, policies, events)
  application/     (use-cases/commands/queries, ports, dto mappers)
  infrastructure/  (prisma repository, adapters)
  presentation/    (controller, gateway, dtos)
  <name>.module.ts
```

## 4. Cross-Cutting Concerns
- **Validation:** global `ValidationPipe` (whitelist, forbidNonWhitelisted, transform).
- **Auth:** `JwtAccessGuard` global with `@Public()` decorator.
- **Family context:** `FamilyMembershipGuard` reads family from route/resource; attaches `FamilyContext` to request.
- **Errors:** global exception filter -> standard error envelope + traceId.
- **Logging:** structured logger (pino) with requestId/traceId/userId/familyId.
- **Transactions:** Prisma `$transaction` for multi-step workflows.
- **Events:** domain event emitter + outbox table for critical side effects (phase 2+ hardening).

## 5. Authorization Guards
- `JwtAccessGuard` — validates access token.
- `FamilyMembershipGuard` — verifies active membership in resolved family.
- `FamilyRolesGuard` — checks role permissions.
- `ResourceOwnerOrRoleGuard` — author/moderator/admin policies.

## 6. Media/Queue Design
- API enqueues jobs: `media.process`, `notification.dispatch`, `email.send`, `invitation.reminder`, `event.reminder`, `export.user-data`, `cleanup.expired`.
- Worker processes with concurrency limits, retries, exponential backoff, dead-letter queue.
- Job payloads contain IDs only (no secrets/large blobs).

## 7. Realtime Gateway
- `RealtimeGateway` (Socket.IO) authenticates handshake JWT.
- Uses Redis adapter for multi-instance.
- Room join handlers authorize via MembershipService.

## 8. Configuration
- `@nestjs/config` with schema validation (Zod/Joi).
- Env-specific: dev/staging/prod. No secrets in code.

## 9. Health/Readiness
- `/health/live` (process up), `/health/ready` (DB/Redis/storage checks).
- Metrics endpoint protected/internal.

## 10. Key Decisions
| Decision | Why | Alternatives | Pros | Cons | Security | Scalability |
|---|---|---|---|---|---|---|
| NestJS | DI/modules/guards/Swagger ecosystem | Express raw | Structure/testability | Learning curve | Centralized controls | Good |
| Prisma | Type-safe migrations | TypeORM/Knex | Safe schema evolution | Some complex SQL limits | Parameterized | Pooling |
| BullMQ | Redis-backed jobs/retries | RabbitMQ/SQS | Simple, fits Redis | Redis dependency | IDs-only payloads | Horizontal workers |
| Express adapter first | Stability with ecosystem | Fastify | Lower risk | Slightly less perf | Mature | Fastify later if needed |
| Modular monolith | Product stage fit | Microservices | Simpler ops/transactions | Boundary discipline | Consistent authZ | Extract later |
