# FamilyHub — Product Requirements Document (PRD)

- **Document:** PRD-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04
- **Status:** Proposed — Phase 1 (no implementation)
- **Product:** FamilyHub
- **Scope decision (user):** **NestJS backend (API) + Angular web frontend only for now. React Native/Expo mobile app is deferred** until backend + web are finished. Architecture keeps mobile as a future client of the same API.

## 1. Purpose
FamilyHub is a private, invitation-only digital family community platform. It gives families a secure digital home to communicate, share memories, organize events, and maintain relationships across generations and locations. This PRD defines what FamilyHub must deliver for an initial production-ready release (v1) and the constraints that shape design and engineering.

## 2. Product Vision
A trusted, warm, simple digital home for families. FamilyHub is **not** a public social network. Every family space is independent, private by default, and accessible only to invited/approved members. The platform prioritizes privacy, trust, usability, reliability, and long-term sustainability.

## 3. Goals and Success Criteria
| Goal | Success criteria (v1) |
|---|---|
| Private family spaces | A user can create a family space; only active members can access its resources; zero cross-family data access in security tests. |
| Safe onboarding | Invitation-only join flow: invite → accept → admin approval → active membership; expired/reused tokens rejected. |
| Shared family life | Members can post, comment/react, share photos/videos/albums, record memories, and run a shared calendar/events. |
| Communication | Member-to-member and family-group messaging with real-time delivery and authorized access. |
| Multi-family support | A user can belong to multiple families with different roles and switch context without logout. |
| Production readiness | 99.9% availability target, P95 < 300 ms for ordinary reads (validated), audited security-sensitive actions, tested backup/restore. |
| Platform trust | Private-by-default media, no public family discovery/feed, audited admin access, account deletion/export. |

## 4. Target Users and Personas
| Persona | Description | Key needs |
|---|---|---|
| Family Owner/Creator | Creates the family space; often the organizer | Easy setup, invite relatives, control membership/roles, ownership transfer |
| Family Administrator | Helps manage members/content | Approve members, moderate posts, manage events/invitations |
| Family Member (adult) | Active participant | View/post/share, message, RSVP, get notified, switch families |
| Family Contributor (elder/remote) | Shares history/memories | Simple upload, memory timeline, low-friction access, readable UI |
| Platform Administrator | Operates the platform | Abuse reports, moderation, system health; **no default unrestricted access to private family content** |

## 5. Scope (v1)
### 5.1 In scope
- Web app (Angular) and NestJS REST+WebSocket API. **Mobile app (React Native + Expo) is deferred** to a later phase; the API/contracts must remain mobile-ready.
- Identity: registration, email/phone verification, OTP, login/logout, password recovery/reset, JWT access + rotating refresh tokens, sessions/devices, account deactivation/deletion.
- User profiles/preferences (display name, avatar, bio, contact, privacy/notification settings).
- Family spaces: create/update/archive/delete (per rules), profile/cover, settings, ownership; multi-family membership.
- Invitations: email/phone/link, secure hashed single-use expiring tokens, resend/cancel/revoke, history, duplicate prevention.
- Membership: roles (Owner/Admin/Moderator/Member), statuses (Invited/Pending/Active/Rejected/Suspended/Removed), approval workflow, role changes, removal/suspension, ownership transfer, history.
- Social feed: text/photo/video posts, multi-attachment, announcements, pinned posts, visibility (family-scoped), edit/delete, likes/reactions, comments/nested replies, reporting/moderation, cursor pagination.
- Media: private object storage (S3/MinIO), direct-to-storage signed uploads, validation, image processing/thumbnails, video transcoding, metadata, authorized access/deletion, storage tracking.
- Albums: create/edit/delete, add/remove photos, cover/description, permissions, timelines.
- Memories: historical media, descriptions/dates, milestones/anniversaries, year/timeline views, comments, family-only sharing.
- Events/calendar: create/edit/delete, timezone-aware, locations, invitations/RSVP/attendance, reminders, recurring events, shared family calendar, event photos/post-event memories.
- Messaging: 1:1 and family group conversations, text/media attachments, status/read receipts, history, real-time delivery via Socket.IO, membership-authorized.
- Notifications: in-app/push/email for invites, approvals, posts/comments/reactions, messages, events/reminders/announcements; async delivery.
- Administration: platform dashboard, user/family management, abuse reports/content moderation, account restrictions, storage/analytics, audit history, system config; permission-controlled audited access.
- Audit logging for security-sensitive actions (no secrets/tokens/plaintext passwords).
- Observability, CI/CD, backups/restore, Dockerized environments.

### 5.2 Out of scope (v1)
- Public social network features (public profiles, public discovery, public feed, follower graph).
- End-to-end encrypted messaging (evaluate post-v1; v1 uses authorized private transport/storage).
- Live video/voice calls/streaming.
- Marketplace/payments/subscriptions (architecture should not block future billing).
- AI-generated content/moderation beyond basic extensibility hooks.
- Third-party social login (can be added later; v1 uses first-party identity).
- Public family pages / SEO-indexed family content.

## 6. Functional Requirements (summary)
Detailed functional requirements are in `SRS.md`. High-level capabilities:
- **FR-AUTH:** Register, verify, login/logout, refresh rotation, reset password, manage sessions/devices.
- **FR-USER:** Manage profile, preferences, privacy, notifications.
- **FR-FAMILY:** CRUD/archive family spaces; settings; ownership.
- **FR-INVITE:** Create/manage secure invitations; accept/reject/cancel/resend.
- **FR-MEMBER:** Approve/reject/suspend/remove members; assign roles; transfer ownership; list/history.
- **FR-FEED:** Post/edit/delete; media attachments; reactions/comments/replies; report/moderate; paginate.
- **FR-MEDIA:** Authorized upload/download; process images/video; thumbnails; metadata; delete.
- **FR-ALBUM:** Album CRUD; manage album media.
- **FR-MEMORY:** Memory CRUD; timeline/year/milestone views.
- **FR-EVENT:** Event CRUD; calendar; RSVP; reminders; recurring; timezone-aware.
- **FR-MSG:** Conversations/messages; real-time; receipts; attachments.
- **FR-NOTIF:** Multi-channel notifications; preferences; async delivery.
- **FR-ADMIN:** Moderation, reports, user/family admin, analytics, config, audited access.
- **FR-AUDIT:** Immutable security-sensitive audit records.

## 7. Non-Functional Requirements (summary)
- **Security:** Argon2id passwords; short-lived access tokens; rotating refresh tokens; RBAC + resource/family authorization; tenant isolation; private media; rate limiting; OWASP-aligned controls.
- **Privacy:** Family-only by default; no public discovery; data export/deletion; retention policies; audited admin access.
- **Performance:** P95 < 300 ms ordinary API reads; cursor pagination; no full-timeline loads; heavy work async.
- **Scalability:** Stateless API, horizontal scaling, Redis, pooling, CDN, background workers; modular monolith extractable later.
- **Availability/Reliability:** 99.9% target; health/readiness checks; retries/DLQ; backups; defined RPO/RTO.
- **Observability:** OpenTelemetry traces/metrics/logs, Prometheus/Grafana, centralized error monitoring.
- **Maintainability:** DDD modular monolith, strict TS, tests, OpenAPI, migrations, ADRs.
- **Accessibility/UX:** Responsive, accessible forms/components, clear navigation, warm family-oriented design.

## 8. Constraints and Assumptions
### Constraints
- Stack is fixed (React Native+Expo TS, NestJS TS, Angular TS, PostgreSQL/Prisma, Redis/BullMQ, MinIO/S3, Nginx, Docker, GitHub Actions, OTel/Prometheus/Grafana).
- NestJS is the single source of business logic and authorization; frontends never access DB directly.
- Modular monolith first; no premature microservices.
- Private family resources; no public family discovery.

### Assumptions
- Email/SMS/push providers are configurable external services (adapters behind interfaces).
- v1 targets single primary region with backup/restore; multi-region is future.
- "Millions of users" is a design target validated by measurement/load testing, not day-1 capacity.
- Legal/compliance review (GDPR/local privacy terms) will be completed before public launch.

## 9. Dependencies
- PostgreSQL, Redis, S3-compatible object storage (MinIO dev / S3 prod).
- Email provider (SMTP/API), SMS/OTP provider, push notification provider (FCM/APNs via Expo).
- CDN for media delivery (prod).
- Domain, TLS certificates, DNS.

## 10. Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Cross-family data leak | Critical privacy breach | Tenant-aware queries, backend family-context resolution, RLS where appropriate, automated IDOR/cross-tenant tests for every resource type |
| Media cost/perf | Slow UX, high cost | Direct signed uploads, async transcoding/thumbnails, CDN, quotas, lifecycle policies |
| Auth/token abuse | Account takeover | Argon2id, short-lived JWT, rotating refresh tokens, revocation, rate limits, brute-force protection, audit |
| Complex membership states | Incorrect access | Explicit state machine, transactional transitions, audit history, tests |
| Real-time scale | Dropped messages/notifications | Socket.IO with Redis adapter, authorized rooms, queue-backed notifications, idempotent handlers |
| Scope creep | Delayed v1 | Phase-gated roadmap, ADRs, explicit out-of-scope list |

## 11. Release Milestones (proposed)
- Phase 1: Requirements/architecture approval (this deliverable).
- Phase 2-3: Foundation + identity/security.
- Phase 4: Family/membership/invitations.
- Phase 5-8: Feed/media/memories/events/messaging/notifications.
- Phase 9: Mobile + web app integration.
- Phase 10: Hardening, load/security testing, production readiness.

## 12. Open Questions (for approval)
1. v1 launch regions/languages/localization requirements?
2. Email/SMS/push vendors (SES/SendGrid/Twilio/etc.) and budget constraints?
3. Data residency/retention/legal requirements (GDPR/CCPA/local)?
4. Should family Owner be a single role or transferable to multiple owners?
5. Maximum family size / media quota per family for v1?
6. Content moderation SLA and admin operating model?
7. Is MFA required in v1 or feature-flagged post-v1?
8. "Account deletion" = hard delete, soft delete + grace period, or anonymization?

## 13. Approval
PRD approval is required before Phase 2 implementation begins. Architecture decisions are detailed in companion Phase 1 documents.
