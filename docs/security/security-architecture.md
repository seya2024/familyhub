# FamilyHub — Security, Multi-Tenant, AuthN/AuthZ Architecture

- **Document:** SEC-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Security Principles
- Deny by default; least privilege.
- Backend is the security authority. Frontend guards are UX only.
- Never trust client-supplied `familyId`/role/ownership claims.
- Private by default; family-only access.
- Defense in depth: validation + authZ + tenant scoping + DB constraints + optional RLS + audit.

## 2. Multi-Tenant Model
### 2.1 Tenant = Family Space
Each family is an independent logical tenant. Users may belong to many families with different roles.

### 2.2 Tenant Resolution
For family-scoped endpoints (`/families/:familyId/...`):
1. Authenticate user (JWT).
2. Resolve `familyId` from route/resource.
3. Load membership for (`userId`, `familyId`).
4. Require membership status `Active` (except invitation acceptance/preview flows designed otherwise).
5. Evaluate role/permission policy.
6. Execute repository query scoped by `family_id`.

For resource-scoped endpoints (`/posts/:postId`):
1. Load resource by id.
2. Resolve its `family_id`.
3. Perform membership/role check for that family.
4. Return 404/403 per policy (prefer 404 for existence hiding on unauthorized cross-tenant access where safe).

### 2.3 Data Isolation Controls
| Control | Purpose |
|---|---|
| `family_id` on all family-owned tables | Tenant partition key |
| Composite indexes include `family_id` | Prevent accidental unscoped scans; performance |
| Repository API requires family scope | Developer guardrail |
| Service-level authorization | Primary enforcement |
| PostgreSQL RLS (phase 2 defense-in-depth) | DB-level backstop |
| Automated cross-family tests | Regression detection |

### 2.4 PostgreSQL RLS (design)
- Enable RLS on family-owned tables.
- App transaction sets `SET LOCAL app.current_user_id = '<uuid>'`; `SET LOCAL app.current_family_ids`/single family context as needed.
- Policy example concept: row visible when exists active membership for row.family_id and current user.
- Migrations create policies; service role used only for controlled system jobs.

## 3. Authentication Architecture
### 3.1 Credentials
- Password hashing: **Argon2id** (`@node-rs/argon2` or equivalent). Parameters tuned and documented (memory/iterations/parallelism).
- Password policy: min 10 chars, breached-password check optional, rate-limited attempts.
- No plaintext passwords in logs/audit/events.

### 3.2 Tokens
| Token | Format | TTL | Storage |
|---|---|---|---|
| Access token | JWT (signed, `aud/iss/sub/jti`) | 15 min | Web: memory; Mobile future: secure store |
| Refresh token | Opaque random string | 30 days (rolling) | Web: HttpOnly, Secure, SameSite=Lax cookie, path `/api/v1/auth`; Mobile future: SecureStore |
| Email verify / reset / invitation | Opaque random, stored hashed (SHA-256) | verify 24h, reset 30m, invite 7d | DB hash only |

### 3.3 Refresh Rotation & Reuse Detection
- Each refresh token belongs to `token_family_id` (session chain).
- On refresh: validate not revoked/expired; revoke current token; issue new refresh+access; link `replaced_by_session_id`.
- If revoked/already-rotated token is presented (reuse): revoke all tokens in same token family, audit security event, force re-login.

### 3.4 Sessions
- `user_sessions` stores refresh token hash, device metadata, expiry, revocation.
- Logout revokes session; logout-all revokes all active sessions.
- Admin/account deletion revokes sessions.

### 3.5 Verification / Recovery
- Email/phone verification OTP/token single-use, hashed, expiring, rate-limited.
- Password reset token single-use, hashed, short expiry, invalidates existing reset tokens.
- Reset revokes active sessions (configurable; default revoke all).

## 4. Authorization (RBAC + Resource)
### 4.1 Roles
Platform: `platform_admin` (separate from family roles).
Family: `owner`, `admin`, `moderator`, `member`.

### 4.2 Permission Matrix (summary)
| Action | Owner | Admin | Moderator | Member |
|---|---|---:|---:|---:|
| View family content | Y | Y | Y | Y |
| Update family settings | Y | Y | N | N |
| Invite/manage invitations | Y | Y | N | N |
| Approve members | Y | Y | N | N |
| Change roles | Y | Y (limited) | N | N |
| Remove/suspend member | Y | Y (not owner/admin rules) | N | N |
| Transfer ownership | Y | N | N | N |
| Create post/comment/media | Y | Y | Y | Y |
| Moderate/delete others' content | Y | Y | Y | N |
| Pin announcement | Y | Y | Y (config) | N |
| Manage events | Y | Y | Y (config) | creator/member (config) |

### 4.3 Enforcement
- Nest guards: `JwtAuthGuard`, `FamilyMembershipGuard`, `RolesGuard`, `PermissionsGuard`.
- Policy services per module for resource ownership (author can edit own post/comment within policy).
- All checks server-side.

## 5. Application Security Controls
- **Validation:** global ValidationPipe `whitelist: true`, `forbidNonWhitelisted: true`, transform.
- **SQL injection:** Prisma parameterized queries; raw SQL only reviewed/parameterized.
- **XSS:** Angular escaping by default; sanitize rich text if introduced; CSP headers.
- **CSRF:** refresh endpoint protected by SameSite cookie + CSRF token for cookie-authenticated flows.
- **CORS:** allowlist configured origins only (web domain, local dev).
- **Headers:** Helmet (HSTS, noSniff, frameguard, referrer policy, CSP as applicable).
- **Rate limiting:** Redis-backed rate limiter; stricter for auth/invite/password reset/upload-url.
- **Brute force:** login attempt counters/temporary lockout.
- **File upload:** size/MIME/ext/signature validation; random object keys; no executable serving.
- **Secrets:** env vars/secret manager; never committed; rotated.
- **Dependency scanning:** npm audit/Snyk/GitHub Dependabot; CI blocks critical vulns.

## 6. Media Security
- Private buckets (no public ACL).
- Signed upload URLs (short TTL, content-type/size constraints).
- Signed download URLs after authZ.
- Object keys not user-controlled; include family/media UUID.
- Malware scan hook in processing pipeline (ClamAV/SaaS) when enabled.
- EXIF stripping policy for shared images (configurable).

## 7. Audit & Monitoring
- Audit events: auth, membership/role changes, invitations, ownership transfer, admin actions, deletions, security anomalies.
- No secrets/tokens/passwords/OTP values in logs.
- Security alerts: refresh reuse, excessive login failures, rate-limit spikes, unauthorized access attempts.

## 8. Privacy Controls
- Family-only default visibility.
- No public discovery/search of private families.
- Account deletion/export endpoints.
- Data retention policy (configurable).
- Admin access to private content disabled by default; break-glass requires permission + reason + audit.

## 9. Threats & Mitigations (key)
| Threat | Mitigation |
|---|---|
| IDOR/cross-family access | Family-scoped queries, membership guard, RLS defense-in-depth, tests |
| Token theft/replay | Short access TTL, rotating refresh, reuse detection, HTTPS, HttpOnly cookie |
| Invite token leakage | Hashed storage, single-use, expiry, revocation |
| Malicious upload | Signature/MIME/size checks, private bucket, async scan/transcode |
| Brute force | Rate limits, lockout, Argon2id |
| Privilege escalation | Server-side RBAC/policy, owner protection, audited role changes |
| WebSocket unauthorized room join | Auth handshake, membership check per room/action |

## 10. Security Testing Requirements
- Automated tests for every resource type cross-family access (posts, comments, albums, memories, events, messages, media, notifications).
- Auth tests: expired/invalid/reused refresh token, revoked session, password reset token reuse.
- Authorization tests: role matrix, owner protection, non-member access.
- Input tests: DTO validation, upload signature spoofing, oversized payload.
- ZAP/baseline scan in staging before release.
