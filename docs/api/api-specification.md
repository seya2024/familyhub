# FamilyHub — API Architecture & Endpoint Specification

- **Document:** API-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04
- **Base URL:** `/api/v1`
- **Style:** REST JSON, OpenAPI 3.x, cursor pagination
- **Auth:** Bearer JWT access token (Authorization header). Refresh token via HttpOnly secure cookie (web) / secure body token (mobile future) — see Auth doc.

## 1. Conventions
- Resource-oriented nouns, plural collections.
- IDs are UUIDs.
- Timestamps ISO-8601 UTC (`2026-12-04T12:00:00Z`).
- Pagination: cursor-based. Query: `?limit=20&cursor=<opaque>`. Response: `{ "data": [...], "page": { "nextCursor": "...", "hasMore": true } }`.
- Filtering/sorting: explicit whitelisted params (e.g., `?status=active&sort=-createdAt`).
- Standard success: `200/201/204` with JSON body (or empty for 204).
- Standard error:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [{"field":"email","message":"Invalid email"}], "traceId":"..." } }
```
- Idempotency: `Idempotency-Key` header supported for invitation send and media complete/upload-intent where useful.
- Versioning: URL `/api/v1`; breaking changes require `/api/v2`.

## 2. Authentication
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /auth/register | Register account | Public |
| POST | /auth/login | Login, issue tokens | Public |
| POST | /auth/refresh | Rotate refresh token, issue access token | Refresh cookie/token |
| POST | /auth/logout | Revoke current session | Auth |
| POST | /auth/logout-all | Revoke all sessions | Auth |
| POST | /auth/verify-email | Verify email token/OTP | Public |
| POST | /auth/verify-phone | Verify phone OTP | Public |
| POST | /auth/resend-verification | Resend verification | Public (rate-limited) |
| POST | /auth/forgot-password | Request reset token/OTP | Public |
| POST | /auth/reset-password | Reset password with token | Public |
| GET | /auth/me | Current user profile/session summary | Auth |
| GET | /auth/sessions | List active sessions | Auth |
| DELETE | /auth/sessions/:sessionId | Revoke session | Auth |

## 3. Users / Profile
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /users/me | Get own profile | Auth |
| PATCH | /users/me | Update profile | Auth |
| PATCH | /users/me/preferences | Update preferences/notifications/privacy | Auth |
| POST | /users/me/avatar/upload-url | Get avatar upload URL | Auth |
| POST | /users/me/export | Request data export (async job) | Auth |
| POST | /users/me/deactivate | Deactivate account | Auth |
| DELETE | /users/me | Request account deletion | Auth |

## 4. Families
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families | Create family space (creator becomes Owner/Active) | Auth |
| GET | /families | List my families (memberships) | Auth |
| GET | /families/:familyId | Get family details | Family member (active) |
| PATCH | /families/:familyId | Update family | Owner/Admin |
| POST | /families/:familyId/archive | Archive family | Owner |
| DELETE | /families/:familyId | Delete family (soft) | Owner |
| POST | /families/:familyId/transfer-ownership | Transfer ownership | Owner |

## 5. Invitations
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/invitations | Create invitation (email/phone/link) | Owner/Admin |
| GET | /families/:familyId/invitations | List invitations | Owner/Admin |
| POST | /families/:familyId/invitations/:invitationId/resend | Resend (revokes old token) | Owner/Admin |
| POST | /families/:familyId/invitations/:invitationId/cancel | Cancel invitation | Owner/Admin |
| GET | /invitations/:token | Preview invitation (limited public info) | Public (token) |
| POST | /invitations/:token/accept | Accept invitation | Auth |
| POST | /invitations/:token/reject | Reject invitation | Auth |
| POST | /families/:familyId/invitations/:invitationId/approve | Approve pending member | Owner/Admin |
| POST | /families/:familyId/invitations/:invitationId/reject-membership | Reject pending member | Owner/Admin |

## 6. Membership
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /families/:familyId/members | List members | Active member |
| GET | /families/:familyId/members/:memberId | Member detail | Active member |
| PATCH | /families/:familyId/members/:memberId/role | Change role | Owner/Admin (rules apply) |
| POST | /families/:familyId/members/:memberId/suspend | Suspend member | Owner/Admin |
| POST | /families/:familyId/members/:memberId/reactivate | Reactivate member | Owner/Admin |
| DELETE | /families/:familyId/members/:memberId | Remove member | Owner/Admin (not owner) |
| POST | /families/:familyId/members/me/leave | Leave family | Active member (not sole owner) |
| GET | /families/:familyId/members/:memberId/history | Membership history | Owner/Admin |

## 7. Feed / Posts
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /families/:familyId/feed | Family feed (cursor) | Active member |
| POST | /families/:familyId/posts | Create post | Active member |
| GET | /posts/:postId | Get post | Active family member |
| PATCH | /posts/:postId | Edit post | Author/Moderator/Admin |
| DELETE | /posts/:postId | Delete post | Author/Moderator/Admin |
| POST | /posts/:postId/pin | Pin/unpin | Admin/Owner/Moderator |
| POST | /posts/:postId/report | Report post | Active member |

## 8. Comments / Reactions
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /posts/:postId/comments | List comments (cursor) | Active member |
| POST | /posts/:postId/comments | Create comment/reply | Active member |
| PATCH | /comments/:commentId | Edit comment | Author/Moderator/Admin |
| DELETE | /comments/:commentId | Delete comment | Author/Moderator/Admin |
| POST | /posts/:postId/reactions | Add/replace reaction | Active member |
| DELETE | /posts/:postId/reactions | Remove reaction | Active member |
| GET | /posts/:postId/reactions | List reaction summary | Active member |

## 9. Media
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/media/upload-url | Request signed upload URL | Active member |
| POST | /media/:mediaId/complete | Confirm upload; enqueue processing | Owner of upload/member |
| GET | /media/:mediaId | Get media metadata/status | Active family member |
| GET | /media/:mediaId/download-url | Get signed download URL | Active family member |
| DELETE | /media/:mediaId | Delete media | Owner/Moderator/Admin |
| GET | /families/:familyId/media | List family media (cursor, filter type) | Active member |

## 10. Albums
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/albums | Create album | Active member |
| GET | /families/:familyId/albums | List albums | Active member |
| GET | /albums/:albumId | Album detail | Active member |
| PATCH | /albums/:albumId | Update album | Owner/Moderator/Admin |
| DELETE | /albums/:albumId | Delete album | Owner/Moderator/Admin |
| POST | /albums/:albumId/media | Add media to album | Active member (policy) |
| DELETE | /albums/:albumId/media/:mediaId | Remove media from album | Owner/Moderator/Admin |

## 11. Memories
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/memories | Create memory | Active member |
| GET | /families/:familyId/memories | List memories (filters: year/category) | Active member |
| GET | /memories/:memoryId | Memory detail | Active member |
| PATCH | /memories/:memoryId | Update memory | Author/Moderator/Admin |
| DELETE | /memories/:memoryId | Delete memory | Author/Moderator/Admin |
| GET | /families/:familyId/memories/timeline | Timeline view | Active member |

## 12. Events / Calendar
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/events | Create event | Active member (policy) |
| GET | /families/:familyId/events | List events (range/cursor) | Active member |
| GET | /families/:familyId/calendar | Calendar aggregation | Active member |
| GET | /events/:eventId | Event detail | Active member |
| PATCH | /events/:eventId | Update event | Creator/Moderator/Admin |
| DELETE | /events/:eventId | Cancel/delete event | Creator/Moderator/Admin |
| POST | /events/:eventId/rsvp | RSVP | Active member |
| GET | /events/:eventId/attendees | List attendees/RSVPs | Active member |

## 13. Messaging
| Method | Path | Description | Auth |
|---|---|---|---|
| POST | /families/:familyId/conversations | Create direct/group conversation | Active member |
| GET | /families/:familyId/conversations | List my conversations | Active member |
| GET | /conversations/:conversationId | Conversation detail | Conversation member |
| GET | /conversations/:conversationId/messages | List messages (cursor) | Conversation member |
| POST | /conversations/:conversationId/messages | Send message (REST fallback) | Conversation member |
| POST | /conversations/:conversationId/read | Mark read | Conversation member |

## 14. Notifications
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /notifications | List my notifications | Auth |
| GET | /notifications/unread-count | Unread count | Auth |
| POST | /notifications/:notificationId/read | Mark read | Auth |
| POST | /notifications/read-all | Mark all read | Auth |
| POST | /users/me/device-tokens | Register device token | Auth |
| DELETE | /users/me/device-tokens/:tokenId | Revoke device token | Auth |

## 15. Administration
| Method | Path | Description | Auth |
|---|---|---|---|
| GET | /admin/dashboard | Platform metrics summary | Platform admin |
| GET | /admin/users | List/search users | Platform admin |
| PATCH | /admin/users/:userId/status | Restrict/suspend/reactivate | Platform admin |
| GET | /admin/families | List/search families | Platform admin |
| GET | /admin/reports | List abuse reports | Platform admin |
| PATCH | /admin/reports/:reportId | Resolve report | Platform admin |
| GET | /admin/audit-logs | Query audit logs | Platform admin (audited) |

## 16. Realtime (Socket.IO)
- Namespace: `/realtime`
- Auth: access token in handshake auth.
- Client->Server: `conversation.join`, `conversation.leave`, `message.send`, `message.read`, `typing`.
- Server->Client: `message.created`, `message.updated`, `message.read`, `notification.created`, `family.activity`.
- Authorization on every join/send using MembershipService/Conversation membership.

## 17. API Security Controls
- DTO validation (`class-validator`/Zod at boundary; whitelist/forbid unknown fields).
- Rate limits per route group (auth stricter).
- Request size limits; upload URLs used for media binaries.
- Family-scoped authorization guard resolves family from resource/membership, not trusted client role claims.
- Audit logging for sensitive operations.
- OpenAPI security schemes + examples; no internal errors leaked.
