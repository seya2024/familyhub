# FamilyHub — Infrastructure, Deployment, and CI/CD

- **Document:** OPS-001
- **Version:** 0.1 (Draft for approval)
- **Date:** 2026-12-04

## 1. Environments
- **dev:** local Docker Compose, MinIO, Mailpit, debug logging.
- **staging:** production-like, real TLS, masked/synthetic data, load/security testing.
- **prod:** hardened, monitored, backups enabled.

## 2. Docker Compose (dev target)
Services:
- `nginx` (reverse proxy)
- `web` (Angular build or dev server in dev profile)
- `api` (NestJS)
- `worker` (NestJS worker)
- `postgres`
- `redis`
- `minio` + `minio-init`
- `otel-collector` (optional dev)
- `prometheus` / `grafana` (optional dev)

## 3. Production Topology
- Nginx/managed LB terminates TLS.
- Static Angular assets served by Nginx/CDN.
- Multiple stateless API instances behind LB.
- Worker instances scaled separately.
- Managed PostgreSQL (or hardened VM) with backups/PITR.
- Managed Redis.
- S3/MinIO production object storage (S3 preferred in prod).
- CDN for static/media.

## 4. Networking/Security
- Only Nginx public.
- Postgres/Redis/MinIO private network.
- DB not exposed publicly.
- Secrets via env/secret manager.
- Least-privilege IAM for S3.

## 5. Backups & DR
- Postgres daily full backup + WAL archiving/PITR.
- MinIO/S3 bucket versioning/lifecycle (as needed).
- Restore drill quarterly (staging).
- Targets (initial): RPO <= 24h (PITR better), RTO <= 4h. Validate with drills.

## 6. CI/CD (GitHub Actions)
### 6.1 PR Pipeline
1. Checkout/install (pnpm).
2. Lint (ESLint).
3. Type check (tsc).
4. Unit tests.
5. Integration tests (Postgres/Redis services).
6. Build (backend/web).
7. Security scan (npm audit/Trivy/CodeQL as configured).

### 6.2 Main/Release Pipeline
- All PR checks.
- Build Docker images.
- Tag/push images.
- Run migration in controlled step (staging first).
- Deploy staging.
- Smoke/E2E tests.
- Manual approval for production.
- Deploy prod.
- Post-deploy health checks.

### 6.3 Rules
- No deploy on failed tests.
- No untested migrations.
- No production secrets in repo.
- Conventional commits; PR review required.

## 7. Observability
- OpenTelemetry traces from API/worker.
- Prometheus metrics scrape.
- Grafana dashboards: API latency/errors, DB, Redis, queue depth, worker failures, WS connections.
- Alerts: high 5xx, p95 latency, queue backlog, DB connection saturation, disk/storage, job failures.

## 8. Runbooks (Phase 10)
- deploy/rollback
- DB migration/rollback
- restore from backup
- stuck queue/DLQ handling
- incident response
- token compromise/session revocation
