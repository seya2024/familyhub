# FamilyHub — Software Requirements Specification (SRS)

- **Document:** SRS-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04
- **Status:** Proposed — Phase 1
- **Scope:** NestJS backend + Angular web frontend (mobile deferred; API mobile-ready)

## 1. Introduction
### 1.1 Purpose
This SRS defines functional and non-functional requirements for FamilyHub v1. It is the implementation contract for Phase 2+ and the basis for test planning.

### 1.2 System Context
FamilyHub is a private, invitation-only family community. Components (v1): Angular SPA, NestJS API (REST + Socket.IO), PostgreSQL, Redis, BullMQ workers, S3-compatible object storage (MinIO dev), Nginx, observability stack. Frontends consume only documented APIs.

### 1.3 Definitions
- **Family space / family:** independent logical tenant.
- **Member:** user with a membership record in a family.
- **Active member:** membership status `Active`; only active members access family resources.
- **Owner:** family creator/owner role; protected from ordinary removal.
- **Resource:** family-owned entity (post, comment, media, album, memory, event, conversation, message, notification, etc.).

## 2. User Classes
| Class | Description |
|---|---|
| Guest (unauthenticated) | Can register, login, verify, accept invitation token flow entry, reset password. No family data access. |
| Authenticated user | Has account; may create/join families; sees only own families/resources. |
| Family Member | Active member; read/write per role and resource permissions. |
| Family Moderator | Member + moderation actions (report handling, content moderation as configured). |
| Family Administrator | Manages members/invitations/settings/content within family. |
| Family Owner | Full family control; ownership transfer; destructive family actions; cannot be removed by ordinary member management. |
| Platform Administrator | Platform operations/moderation/config; permission-controlled, audited; no default unrestricted private family content access. |

## 3. Functional Requirements

### 3.1 Identity and Authentication (FR-AUTH)
- FR-AUTH-001: Register with email/phone + password; validate uniqueness and password policy.
- FR-AUTH-002: Verify email and/or phone via OTP/token.
- FR-AUTH-003: Login with verified credentials; issue short-lived access JWT + rotating refresh token.
- FR-AUTH-004: Refresh endpoint rotates refresh token; old refresh token invalidated (reuse detection revokes session family as configured).
- FR-AUTH-005: Logout revokes current session/refresh token.
- FR-AUTH-006: Password recovery/reset via secure expiring token/OTP.
- FR-AUTH-007: Sessions are server-tracked (id, user, device, issued/expiry/revoked metadata).
- FR-AUTH-008: Device registration for push notifications (deferred delivery until mobile; token storage still supported).
- FR-AUTH-009: Account deactivation and deletion (soft-delete/grace-period then anonymization/hard-delete per policy; default: 30-day grace, then anonymize personal data, retain non-personal audit references).
- FR-AUTH-010: Rate limit auth endpoints; brute-force lockout/backoff.
- FR-AUTH-011: Passwords hashed with Argon2id; never stored/logged in plaintext.
- FR-AUTH-012: Optional MFA (feature-flagged; v1 design supports TOTP later, not required for initial release).

### 3.2 User Management (FR-USER)
- FR-USER-001: View/update own profile (display name, avatar, bio, contact details).
- FR-USER-002: Manage account preferences, privacy preferences, notification preferences.
- FR-USER-003: View own memberships/families.
- FR-USER-004: Data export request (v1: JSON export of own data; async job).

### 3.3 Family Management (FR-FAMILY)
- FR-FAMILY-001: Authenticated user can create a family space (name required; description/profile/cover optional).
- FR-FAMILY-002: Creator becomes Owner and Active member.
- FR-FAMILY-003: Owner/Admin can update family details/settings.
- FR-FAMILY-004: Owner can archive or delete family (soft delete/archive default; destructive action audited/confirmed).
- FR-FAMILY-005: User can list only families where they have membership.
- FR-FAMILY-006: Family settings include privacy defaults (family-only), join/approval policy, moderation settings.
- FR-FAMILY-007: No public family discovery endpoint.

### 3.4 Invitations (FR-INVITE)
- FR-INVITE-001: Owner/Admin/authorized role can invite by email or phone.
- FR-INVITE-002: System can generate secure invitation link/token.
- FR-INVITE-003: Invitation tokens are cryptographically random, stored hashed, single-use, expiring (default 7 days, configurable).
- FR-INVITE-004: Invitee can accept or reject invitation.
- FR-INVITE-005: Inviter/admin can cancel/resend invitation; resend revokes prior token.
- FR-INVITE-006: Prevent duplicate active invitations for same family+target.
- FR-INVITE-007: Record invitation history/audit.
- FR-INVITE-008: Acceptance creates/updates membership to `Pending approval` (or configured policy) before `Active`.

### 3.5 Membership (FR-MEMBER)
- FR-MEMBER-001: Roles: Owner, Administrator, Moderator, Member.
- FR-MEMBER-002: Statuses: Invited, Pending approval, Active, Rejected, Suspended, Removed.
- FR-MEMBER-003: Default workflow: Invitation sent → Invitation accepted → Administrative approval → Active.
- FR-MEMBER-004: Only Active members access family resources.
- FR-MEMBER-005: Owner/Admin can approve/reject pending members.
- FR-MEMBER-006: Owner/Admin can suspend/remove members (Owner protected).
- FR-MEMBER-007: Owner/Admin can assign/change roles; Owner role transfer is explicit, audited, transactional.
- FR-MEMBER-008: Member listing shows role/status (limited fields per privacy).
- FR-MEMBER-009: Membership history retained for audit.

### 3.6 Social Feed (FR-FEED)
- FR-FEED-001: Active member can create text/photo/video/multi-media post in family.
- FR-FEED-002: Author (or moderator/admin per policy) can edit/delete post.
- FR-FEED-003: Family announcements and pinned posts (admin/owner/moderator).
- FR-FEED-004: Post visibility is family-only.
- FR-FEED-005: Like/unlike and typed reactions (extensible set: like, love, celebrate, support).
- FR-FEED-006: Comments and nested replies (max depth 2 in UI; stored as parent_id).
- FR-FEED-007: Report post/comment; moderation queue.
- FR-FEED-008: Feed uses cursor-based pagination; no full-timeline load.
- FR-FEED-009: Feed ordered by created_at desc with pinned posts prioritized.

### 3.7 Media (FR-MEDIA)
- FR-MEDIA-001: Authorized member requests upload URL; backend validates type/size/context and returns short-lived signed upload URL.
- FR-MEDIA-002: Client uploads directly to S3/MinIO; backend completes/confirm upload.
- FR-MEDIA-003: Validate MIME type, extension, magic bytes/signature, size limits (image default 10 MB, video default 500 MB; configurable).
- FR-MEDIA-004: Image processing: orientation fix, resize variants, thumbnails, optimized web format.
- FR-MEDIA-005: Video processing: transcode to web-friendly format, thumbnail/poster, metadata extraction.
- FR-MEDIA-006: Media access requires authorized family membership; downloads via signed URLs.
- FR-MEDIA-007: Media deletion removes access and schedules object deletion.
- FR-MEDIA-008: Track storage usage per family/user.

### 3.8 Albums (FR-ALBUM)
- FR-ALBUM-001: Create/edit/delete album in family.
- FR-ALBUM-002: Add/remove photos/media; set cover image.
- FR-ALBUM-003: Album description, date/timeline metadata.
- FR-ALBUM-004: Album permissions follow family membership/role policy.

### 3.9 Memories (FR-MEMORY)
- FR-MEMORY-001: Create/edit/delete memory with title, description, date, location (optional), media.
- FR-MEMORY-002: Support milestones/anniversaries/important events categories.
- FR-MEMORY-003: Timeline and year filters.
- FR-MEMORY-004: Comments on memories (family-only).
- FR-MEMORY-005: Memory sharing within family only.

### 3.10 Events and Calendar (FR-EVENT)
- FR-EVENT-001: Create/edit/delete family event.
- FR-EVENT-002: Fields: title, description, start/end, timezone, location, cover/media, visibility (family), recurrence rule (optional).
- FR-EVENT-003: Invite/target audience within family; RSVP (going/maybe/declined/not responded).
- FR-EVENT-004: Attendance tracking and event reminders.
- FR-EVENT-005: Shared family calendar view (month/week/day/agenda).
- FR-EVENT-006: Post-event photos/memories link.
- FR-EVENT-007: Store timestamps in UTC; preserve event timezone for display.

### 3.11 Messaging (FR-MSG)
- FR-MSG-001: Private 1:1 conversation between active family members (family-scoped context).
- FR-MSG-002: Family group conversation.
- FR-MSG-003: Send text/media attachments.
- FR-MSG-004: Message status (sent/delivered/read) and read receipts.
- FR-MSG-005: Message history with cursor pagination.
- FR-MSG-006: Real-time delivery via Socket.IO; fallback to REST fetch.
- FR-MSG-007: Server validates conversation membership and family membership before any send/read.

### 3.12 Notifications (FR-NOTIF)
- FR-NOTIF-001: Create in-app notifications for invitation, approval, post, comment, reaction, message, event, reminder, announcement.
- FR-NOTIF-002: Deliver email/push asynchronously via BullMQ (push delivery active when device tokens/mobile enabled; in-app/email in v1 web scope).
- FR-NOTIF-003: User notification preferences per category/channel.
- FR-NOTIF-004: Mark read/unread; unread count.
- FR-NOTIF-005: Notification payloads contain no secrets and minimal private content.

### 3.13 Administration (FR-ADMIN)
- FR-ADMIN-001: Platform admin dashboard (users, families, reports, storage, jobs/health summaries).
- FR-ADMIN-002: Manage abuse reports and content moderation actions.
- FR-ADMIN-003: Restrict/suspend user accounts (audited).
- FR-ADMIN-004: View audit history (permission-controlled).
- FR-ADMIN-005: Platform admin cannot access private family content by default; break-glass/content access requires explicit permission, reason, and audit record.

### 3.14 Audit (FR-AUDIT)
- FR-AUDIT-001: Record login/logout, invitation operations, membership approval/role changes/removal, ownership transfer, admin actions, account deletion, security events.
- FR-AUDIT-002: Audit records include actor, action, target type/id, family_id (when applicable), timestamp, IP/device metadata (safe subset), outcome.
- FR-AUDIT-003: No plaintext passwords/tokens/secrets in audit logs.

## 4. External Interface Requirements
### 4.1 Web UI
Angular SPA, responsive (desktop/tablet/mobile browser), accessible forms/navigation, light/dark theme.

### 4.2 API
REST JSON over HTTPS, base `/api/v1`. OpenAPI 3.x documented. Standard error envelope. Cursor pagination.

### 4.3 Real-time
Socket.IO over WSS, authenticated handshake, family/conversation room authorization.

### 4.4 Storage
S3-compatible object storage (MinIO dev, AWS S3 prod). PostgreSQL primary DB. Redis cache/queues.

## 5. Non-Functional Requirements
- NFR-SEC-001: Argon2id password hashing.
- NFR-SEC-002: Access token TTL <= 15 min; refresh token rotation; reuse detection.
- NFR-SEC-003: RBAC + resource-level + family-tenant authorization on every request.
- NFR-SEC-004: Rate limiting (auth stricter), brute-force protection, CORS allowlist, security headers.
- NFR-SEC-005: Input validation on all DTOs; output encoding; ORM parameterization.
- NFR-SEC-006: Private media buckets; signed URLs; MIME/signature validation.
- NFR-PERF-001: P95 < 300 ms for ordinary read APIs under target load (excluding large uploads).
- NFR-PERF-002: Cursor pagination default 20, max 100.
- NFR-PERF-003: Media processing/notification/email/reminder jobs async.
- NFR-SCALE-001: Stateless API; horizontal scale; Redis adapter for Socket.IO.
- NFR-AVAIL-001: 99.9% availability target; health/readiness endpoints.
- NFR-REL-001: Transactional multi-step workflows (invitation accept+membership, ownership transfer).
- NFR-OBS-001: Structured logs, traces, metrics; correlation IDs.
- NFR-MAINT-001: Strict TypeScript, ESLint/Prettier, >80% unit coverage for domain/services, integration tests for critical flows.
- NFR-PRIV-001: Data export/deletion; retention policy; audited admin access.

## 6. Data Requirements
- UUID primary keys. Timestamps in UTC (`created_at`, `updated_at`); soft delete (`deleted_at`) where appropriate.
- Referential integrity with FK constraints. Unique constraints for membership (user_id,family_id), invitation tokens, refresh token hashes, etc.
- Indexes for family-scoped list queries and cursor pagination (`family_id, created_at, id`).

## 7. Acceptance Criteria (v1)
- All FR-AUTH/FR-FAMILY/FR-INVITE/FR-MEMBER flows pass E2E tests.
- Cross-family access tests fail closed for posts/comments/albums/memories/events/messages/media.
- File upload rejects invalid type/oversize/malformed signature.
- Feed/messages use cursor pagination.
- Audit records created for all security-sensitive actions.
- CI passes lint/typecheck/unit/integration/build.
- Backup/restore drill documented and executed in staging.
