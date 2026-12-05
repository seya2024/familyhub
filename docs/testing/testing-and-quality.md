# FamilyHub — Testing and Quality Assurance Strategy

- **Document:** QA-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Quality Goals
- Prevent cross-family data leaks.
- Ensure auth/membership workflows are correct and transactional.
- Keep regressions out via CI gates.

## 2. Test Pyramid
- **Unit (most):** domain policies, services, validators, guards logic.
- **Integration:** Prisma repos, DB constraints, Redis/BullMQ, auth flows, media authorization.
- **E2E/API:** full workflows through HTTP/WebSocket.
- **Security:** IDOR/cross-tenant, token abuse, rate limits.
- **Performance:** k6 load tests.

## 3. Unit Tests
- Framework: Jest (NestJS default) / Vitest where appropriate.
- Cover: membership state transitions, invitation token validation/expiry, role permission matrix, feed pagination cursor logic, media validation rules, event timezone/recurrence helpers.
- Target: >80% for domain/application services; 100% for critical authorization policies.

## 4. Integration Tests
- Real PostgreSQL (test container/docker service), Redis.
- Test Prisma migrations apply cleanly.
- Test unique/FK/RLS constraints.
- Test transaction rollback on partial failures (ownership transfer, invite accept+approve).

## 5. E2E / API Tests
- Supertest for REST; Socket.IO client for realtime.
- Critical flows:
  - register/verify/login/refresh/logout/reset
  - create family, invite, accept, approve, active access
  - post/comment/reaction
  - media upload-url/complete/download-url authZ
  - album/memory CRUD
  - event create/RSVP/calendar
  - messaging send/receive/read
  - admin moderation/report actions

## 6. Security Tests (mandatory)
| Case | Expected |
|---|---|
| Non-member accesses family resource | 403/404, no data leak |
| Active member of family A accesses family B resource | denied |
| Removed/suspended member accesses family | denied |
| Expired/reused invitation token | rejected |
| Reused refresh token | session chain revoked + audit |
| Tampered/expired JWT | 401 |
| Upload invalid signature/oversize | rejected |
| Unauthorized media download URL request | denied |
| Owner removal via normal endpoint | denied |
| WebSocket join other family's conversation | denied |

## 7. Performance Tests (k6)
- Scenarios: feed read, post create, comment create, notification list, media upload-url, message send.
- Metrics: p50/p95/p99 latency, throughput, error rate, DB/Redis resource usage.
- Baseline targets: P95 < 300ms ordinary reads; error rate < 1% under target load.

## 8. Frontend Testing
- Angular: unit/component tests (Jest/Karma per setup decision), form validation tests, route guard UX tests.
- E2E web: Playwright/Cypress for critical flows (login, family switch, feed post, invitation).

## 9. CI Quality Gates
- Lint + typecheck must pass.
- Unit + integration tests must pass.
- Build must pass.
- Migration check must pass.
- Security scan threshold enforced.

## 10. Test Data & Safety
- Isolated test DB/schema; reset between suites.
- No production data in tests.
- Factories/fixtures for users/families/memberships.
