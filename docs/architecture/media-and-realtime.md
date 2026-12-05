# FamilyHub — Media Storage/Processing & Realtime Architecture

- **Document:** MRT-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Media Storage & Processing

### 1.1 Components
- S3-compatible object storage: MinIO (dev), AWS S3 (prod).
- PostgreSQL: `media_assets` metadata.
- BullMQ worker: image/video processing.
- CDN (prod): authorized media delivery.

### 1.2 Upload Flow (Direct-to-Storage)
1. Client requests upload intent: `POST /families/:familyId/media/upload-url` with filename, mime, size, purpose.
2. API authenticates + authorizes active membership + validates limits/type.
3. API creates `media_assets` row (`pending`) with generated object key: `families/{familyId}/{yyyy}/{mm}/{assetId}/{uuid}.{ext}`.
4. API returns signed PUT URL (short TTL, e.g. 5 min), required headers, assetId.
5. Client uploads bytes directly to MinIO/S3.
6. Client calls `POST /media/:mediaId/complete`.
7. API verifies object exists, size/type match; sets `uploaded`; enqueues `media.process`.
8. Worker downloads/processes:
   - Image: validate signature, strip unsafe metadata (config), generate thumbnails (small/medium/large), optimize.
   - Video: validate, extract metadata, generate poster thumbnail, transcode to MP4/HLS as needed (v1 MP4 baseline).
9. Worker updates asset `ready` + variants metadata; on failure `failed` with safe error.

### 1.3 Download Flow
1. Client requests metadata or download URL.
2. API authorizes family membership for asset's family.
3. API returns signed GET URL (short TTL) or CDN signed URL.

### 1.4 Validation/Security
- Allowlist MIME/types: images (jpeg/png/webp/heic), videos (mp4/mov/webm) as configured.
- Verify magic bytes/signature, not just extension.
- Size limits configurable by env/purpose.
- Random keys; never trust client path.
- Private bucket; no public listing.
- Optional malware scan queue step.
- EXIF handling policy documented.

### 1.5 Processing Decisions
| Decision | Why | Alternatives | Pros | Cons | Security | Scalability |
|---|---|---|---|---|---|---|
| Direct signed upload | Avoid API bottleneck | API proxy upload | Fast, scalable | More states | Scoped signed URL | Excellent |
| Async worker processing | CPU/IO heavy | Sync in request | Non-blocking | Eventual readiness | Isolated processing | Horizontal workers |
| MinIO dev/S3 prod | S3-compatible local/prod parity | Local disk | Portable | MinIO ops | Private bucket controls | S3 scales |
| Store metadata in Postgres | Query/authZ/audit | Metadata in object store only | Strong integrity | Extra table | AuthZ easy | Indexed queries |

### 1.6 Lifecycle
- Soft delete marks asset deleted; worker deletes objects after retention grace period.
- Orphan pending uploads cleaned by scheduled job.

## 2. Real-Time Communication

### 2.1 Technology
Socket.IO with Redis adapter.

### 2.2 Use Cases
- New messages / message status / read receipts.
- New notification indicator.
- Family activity updates (lightweight).
- Typing indicator (ephemeral).

### 2.3 Connection/Auth
- Client connects to `/realtime` with JWT access token.
- Gateway verifies token on handshake; disconnects unauthorized.
- Reconnect uses fresh/valid token.

### 2.4 Rooms & Authorization
- `user:{userId}` personal room (server-joined after auth).
- `family:{familyId}` joined only after active membership check.
- `conversation:{conversationId}` joined only after conversation member check.
- Every inbound event validates authorization again (no trust in previously joined room).

### 2.5 Events
| Direction | Event | Payload (minimal) |
|---|---|---|
| S->C | notification.created | notificationId, type, familyId?, createdAt |
| S->C | message.created | conversationId, messageId, senderId, createdAt |
| S->C | message.read | conversationId, messageId/userId, readAt |
| C->S | message.send | conversationId, body/attachments temp refs |
| C->S | message.read | conversationId, messageId |
| C->S | typing | conversationId, isTyping |

### 2.6 Reliability/Scale
- Redis adapter for horizontal API instances.
- No durable delivery guarantee via socket alone; clients fetch source of truth via REST.
- Notifications/messages persisted in DB before emit.
- Rate limit socket events (typing/send).

### 2.7 Security
- Auth required; no anonymous sockets.
- No cross-family room access.
- Payload validation.
- CORS restricted.
- Audit/security logs for anomalous patterns.
