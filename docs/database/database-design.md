# FamilyHub — Database Design (PostgreSQL + Prisma)

- **Document:** DB-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04
- **Status:** Proposed — Phase 1

## 1. Principles
- PostgreSQL 16+ as primary relational DB; Prisma for schema/migrations/client.
- UUID primary keys (`uuid`), generated in app (`uuidv7` preferred for index locality) or DB (`gen_random_uuid()`); decision: app-generated UUIDv7.
- Timestamps UTC: `created_at`, `updated_at`; soft delete via `deleted_at` where appropriate.
- Every family-owned table includes `family_id` (tenant key) with FK to `families`.
- No large binaries in DB; media stored in S3/MinIO, DB stores metadata/keys.
- Cursor pagination index pattern: `(family_id, created_at DESC, id DESC)` for family feeds/lists.

## 2. ERD (logical)
```mermaid
erDiagram
  users ||--o| user_profiles : has
  users ||--o{ user_sessions : has
  users ||--o{ device_tokens : has
  users ||--o{ family_memberships : joins
  users ||--o{ notifications : receives
  users ||--o{ audit_logs : acts

  families ||--o{ family_memberships : contains
  families ||--o{ family_invitations : has
  families ||--o{ posts : contains
  families ||--o{ media_assets : owns
  families ||--o{ albums : contains
  families ||--o{ memories : contains
  families ||--o{ family_events : contains
  families ||--o{ conversations : contains
  families ||--o{ audit_logs : scopes

  family_memberships ||--o{ posts : authors
  posts ||--o{ post_media : attaches
  media_assets ||--o{ post_media : referenced
  posts ||--o{ comments : has
  comments ||--o{ comments : replies
  posts ||--o{ reactions : has
  comments ||--o{ reactions : has

  albums ||--o{ album_media : contains
  media_assets ||--o{ album_media : referenced
  memories ||--o{ memory_media : contains
  media_assets ||--o{ memory_media : referenced
  memories ||--o{ comments : has

  family_events ||--o{ event_attendees : has
  family_memberships ||--o{ event_attendees : responds

  conversations ||--o{ conversation_members : has
  family_memberships ||--o{ conversation_members : participates
  conversations ||--o{ messages : has
  messages ||--o{ message_media : attaches
  media_assets ||--o{ message_media : referenced

  family_invitations }o--|| users : invited_user_optional
```

## 3. Core Tables (detailed)

### 3.1 Identity
**users**
- `id uuid PK`
- `email citext UNIQUE NULL` (nullable if phone-first; at least one contact required)
- `phone varchar(32) UNIQUE NULL`
- `password_hash text NOT NULL`
- `email_verified_at timestamptz NULL`
- `phone_verified_at timestamptz NULL`
- `status varchar(16) NOT NULL DEFAULT 'active'` (`active|deactivated|deleted_pending|deleted`)
- `is_platform_admin boolean NOT NULL DEFAULT false` (bootstrap only; normal admin via roles/permissions)
- `last_login_at timestamptz NULL`
- `created_at/updated_at/deleted_at`
- indexes: unique email/phone, status.

**user_profiles**
- `user_id uuid PK/FK users.id`
- `display_name varchar(100) NOT NULL`
- `avatar_media_id uuid NULL FK media_assets.id`
- `bio text NULL`
- `locale varchar(16) DEFAULT 'en'`
- `timezone varchar(64) DEFAULT 'UTC'`
- `privacy_json jsonb NOT NULL DEFAULT '{}'`
- `notification_prefs_json jsonb NOT NULL DEFAULT '{}'`

**user_sessions**
- `id uuid PK`
- `user_id uuid FK users.id indexed`
- `refresh_token_hash char(64) UNIQUE NOT NULL` (SHA-256 hash)
- `token_family_id uuid NOT NULL indexed` (reuse detection)
- `device_id varchar(128) NULL`
- `device_name varchar(128) NULL`
- `ip inet NULL`, `user_agent text NULL`
- `expires_at timestamptz NOT NULL indexed`
- `revoked_at timestamptz NULL`
- `replaced_by_session_id uuid NULL`
- `created_at`

**device_tokens** (for future push/mobile; stored now)
- `id uuid PK`, `user_id uuid FK`, `platform varchar(16)`, `token text`, `last_seen_at`, `revoked_at`.

### 3.2 Family & Membership
**families**
- `id uuid PK`
- `name varchar(120) NOT NULL`
- `slug varchar(140) UNIQUE NULL` (internal; not public discovery)
- `description text NULL`
- `profile_media_id uuid NULL`, `cover_media_id uuid NULL`
- `created_by uuid FK users.id`
- `owner_membership_id uuid NULL` (set after membership creation; FK deferred)
- `settings_json jsonb NOT NULL DEFAULT '{}'`
- `status varchar(16) NOT NULL DEFAULT 'active'` (`active|archived|deleted`)
- `created_at/updated_at/deleted_at`

**family_memberships**
- `id uuid PK`
- `family_id uuid FK families.id NOT NULL`
- `user_id uuid FK users.id NOT NULL`
- `role varchar(16) NOT NULL` (`owner|admin|moderator|member`)
- `status varchar(24) NOT NULL` (`invited|pending_approval|active|rejected|suspended|removed`)
- `invited_by_membership_id uuid NULL`
- `approved_by_membership_id uuid NULL`
- `joined_at timestamptz NULL`
- `suspended_at timestamptz NULL`, `removed_at timestamptz NULL`
- `created_at/updated_at`
- UNIQUE `(family_id, user_id)`
- indexes: `(family_id, status)`, `(user_id, status)`, `(family_id, role)`.

**family_invitations**
- `id uuid PK`
- `family_id uuid FK NOT NULL`
- `invited_by_membership_id uuid FK NOT NULL`
- `target_email citext NULL`, `target_phone varchar(32) NULL`
- `target_user_id uuid NULL FK users.id`
- `role varchar(16) NOT NULL DEFAULT 'member'`
- `token_hash char(64) UNIQUE NOT NULL`
- `status varchar(16) NOT NULL` (`pending|accepted|rejected|cancelled|expired|revoked`)
- `expires_at timestamptz NOT NULL`
- `accepted_at/rejected_at/cancelled_at/revoked_at timestamptz NULL`
- `created_at/updated_at`
- indexes: `(family_id, status)`, `(family_id, target_email)`, `(family_id, target_phone)`.

**membership_history** (audit-friendly state changes)
- `id uuid PK`, `family_id`, `membership_id`, `actor_membership_id`, `from_status`, `to_status`, `from_role`, `to_role`, `reason`, `created_at`.

### 3.3 Social
**posts**
- `id uuid PK`, `family_id uuid FK NOT NULL`, `author_membership_id uuid FK NOT NULL`
- `type varchar(16) NOT NULL` (`text|photo|video|mixed|announcement`)
- `body text NULL`
- `visibility varchar(16) NOT NULL DEFAULT 'family'`
- `is_pinned boolean NOT NULL DEFAULT false`
- `pinned_at timestamptz NULL`
- `comment_count int NOT NULL DEFAULT 0` (denormalized counter, updated transactionally)
- `reaction_count int NOT NULL DEFAULT 0`
- `published_at timestamptz NOT NULL DEFAULT now()`
- `edited_at timestamptz NULL`, `deleted_at timestamptz NULL`
- `created_at/updated_at`
- indexes: `(family_id, is_pinned DESC, published_at DESC, id DESC)`, `(family_id, author_membership_id, published_at DESC)`.

**post_media**: `post_id`, `media_asset_id`, `family_id`, `sort_order`, UNIQUE(post_id,media_asset_id).

**comments**
- `id uuid PK`, `family_id uuid FK`, `post_id uuid FK`, `memory_id uuid NULL FK`
- `author_membership_id uuid FK`, `parent_comment_id uuid NULL FK comments.id`
- `body text NOT NULL`, `edited_at`, `deleted_at`, `created_at/updated_at`
- index `(post_id, created_at, id)`, `(parent_comment_id)`.

**reactions**
- `id uuid PK`, `family_id uuid FK`, `target_type varchar(16)` (`post|comment`), `target_id uuid`
- `member_id uuid FK family_memberships.id`, `type varchar(16)` (`like|love|celebrate|support`)
- `created_at`
- UNIQUE `(target_type, target_id, member_id)`.

### 3.4 Media
**media_assets**
- `id uuid PK`, `family_id uuid FK NOT NULL`, `owner_membership_id uuid FK NOT NULL`
- `purpose varchar(24)` (`post|album|memory|event|avatar|message|cover`)
- `storage_key text NOT NULL`, `bucket varchar(128) NOT NULL`
- `original_filename varchar(255)`, `mime_type varchar(128)`, `size_bytes bigint`
- `width int NULL`, `height int NULL`, `duration_seconds numeric NULL`
- `checksum_sha256 char(64) NULL`
- `status varchar(16) NOT NULL` (`pending|uploaded|processing|ready|failed|deleted`)
- `variants_json jsonb NOT NULL DEFAULT '[]'` (thumbnail/preview/transcoded keys)
- `error_message text NULL`
- `created_at/updated_at/deleted_at`
- indexes: `(family_id, created_at DESC, id DESC)`, `(family_id, owner_membership_id)`, status.

### 3.5 Albums & Memories
**albums**: id, family_id, created_by_membership_id, title, description, cover_media_id, event_date, created_at/updated_at/deleted_at.
**album_media**: album_id, media_asset_id, family_id, sort_order, caption.

**memories**
- id, family_id, created_by_membership_id, title, description, memory_date date, location, category (`milestone|anniversary|historical|other`), created_at/updated_at/deleted_at.
**memory_media**: memory_id, media_asset_id, family_id, sort_order.

### 3.6 Events
**family_events**
- id, family_id, created_by_membership_id, title, description, location
- `start_at_utc timestamptz NOT NULL`, `end_at_utc timestamptz NOT NULL`
- `timezone varchar(64) NOT NULL`
- `recurrence_rule text NULL` (RFC 5545 RRULE)
- `recurrence_parent_id uuid NULL`
- `cover_media_id uuid NULL`, status (`scheduled|cancelled|completed`), created_at/updated_at/deleted_at.
- index `(family_id, start_at_utc, id)`.

**event_attendees**
- event_id, family_id, membership_id, rsvp_status (`invited|going|maybe|declined`), responded_at, note.

### 3.7 Messaging
**conversations**: id, family_id, type (`direct|family_group`), title NULL, created_by_membership_id, last_message_at, created_at/updated_at.
**conversation_members**: conversation_id, family_id, membership_id, role (`owner|member`), joined_at, last_read_message_id, last_read_at, muted.
**messages**: id, conversation_id, family_id, sender_membership_id, body text NULL, message_type (`text|media|system`), status metadata, created_at/edited_at/deleted_at.
**message_media**: message_id, media_asset_id, family_id.

### 3.8 Notifications & Audit
**notifications**
- id, user_id, family_id NULL, type, title, body, data_json jsonb, read_at NULL, created_at.
- index `(user_id, read_at, created_at DESC)`.

**audit_logs**
- id uuid PK, family_id uuid NULL, actor_user_id uuid NULL, actor_membership_id uuid NULL
- action varchar(64) NOT NULL, target_type varchar(64), target_id uuid NULL
- outcome varchar(16) (`success|failure|denied`)
- metadata_json jsonb NOT NULL DEFAULT '{}' (no secrets)
- ip inet NULL, user_agent text NULL, trace_id varchar(64) NULL
- created_at timestamptz NOT NULL.
- indexes `(family_id, created_at DESC)`, `(actor_user_id, created_at DESC)`, `(action, created_at DESC)`.

## 4. Constraints & Integrity Rules
- FK on all relations; `ON DELETE RESTRICT` for ownership-critical refs, `CASCADE` only for safe child rows (e.g., post_media when post hard-deleted by admin job).
- UNIQUE `(family_id, user_id)` in memberships.
- UNIQUE token hash for invitations/sessions.
- CHECK constraints: status enums, event end >= start, comment target (post_id or memory_id).
- Partial unique index: one active owner membership per family (`WHERE role='owner' AND status='active'`).

## 5. Row-Level Security (RLS) Strategy
- Application sets session variable `app.current_user_id` and `app.current_family_id` per transaction (for sensitive operations).
- RLS policies on family-owned tables: allow select/write only when membership exists and is active for current user/family.
- **Phase 2 decision:** implement RLS on critical tables (memberships, posts, comments, media_assets, messages, events, memories, albums) after baseline Prisma models; keep service-level checks as primary, RLS as defense-in-depth.
- Superadmin access is explicit and audited; no blanket bypass in app role.

## 6. Migration & Operational Notes
- Prisma migrations versioned in `apps/backend/prisma/migrations`.
- Never deploy untested migrations; use expand/contract for breaking schema changes.
- Backups: daily full + WAL/PITR; restore drills in staging.
- Connection pooling: PgBouncer in prod (transaction mode where compatible).

## 7. Deletion Rules
| Entity | Default |
|---|---|
| User | Grace period -> anonymize personal fields, revoke sessions, preserve audit references |
| Family | Archive/soft delete; scheduled hard-delete job after retention window |
| Post/comment/message | Soft delete (content tombstone) |
| Media | Soft delete then async object deletion after grace period |
| Invitation/session | Expire/revoke; periodic cleanup job |
