# Deployment, Edge Security & Scaling Guide

This guide covers the **external cloud/infrastructure controls** that cannot be activated by local source code alone. All application-level code (headers, compression, Argon2id, RBAC, caching with Redis + LRU fallback, idempotency, circuit breaker, job queue, timeouts, tracing, structured logging, health checks, WebP conversion, backup & load-test scripts, CI workflow) is already implemented in this repository.

---

## 1–4. DDoS Protection, WAF, Free SSL + Edge Caching & Hidden Origin IP
Use **Cloudflare Free Plan** in front of your custom domain:
1. Point your domain's nameservers to Cloudflare.
2. Create DNS records for your frontend (Vercel) and API (`api.yourdomain.com` → Render / VPS) with the **Orange Cloud (Proxied)** enabled — this hides your origin server IP from public DNS lookups.
3. Under **SSL/TLS**, choose **Full (strict)** to enable free managed HTTPS + origin encryption.
4. Under **Security → WAF**, enable **Managed Rules** and add a rate-limiting rule for `/api/auth/*` and `/api/public/contact`.
5. Under **Security → DDoS / Bot Fight Mode**, leave DDoS protection ON and enable Bot Fight Mode.
6. Under **Caching → Cache Rules**, cache static assets (`/assets/*`, `/images/*`) with long TTLs and bypass `/api/admin/*` and `/api/auth/*`.
7. Restrict your origin firewall (VPS / Nginx) so only Cloudflare IP ranges can reach port `443` (prevents bypassing Cloudflare).

---

## 10.1 Redis Caching (Production)
- Create a free Redis instance (e.g., **Upstash Redis** or Render Redis).
- Set `REDIS_URL=rediss://...` in `backend/.env` / Render Environment Variables.
- The backend automatically connects to Redis and falls back safely to the bounded in-memory LRU cache via a circuit breaker if Redis is unavailable.

---

## 12.1 Automatic Rollback
- **Frontend (Vercel):** Every deployment creates an immutable URL. Use **Instant Rollback** in Vercel Dashboard, or re-promote the previous green deployment if smoke checks fail.
- **Backend (Render):** Enable **Health Check Path = `/api/health/ready`**. Render will not route live traffic to a new deploy unless MongoDB connects and readiness returns `200`. Pair with GitHub Actions [ci.yml](file:///d:/CREATIVE/Full_Stack/Portfolio/.github/workflows/ci.yml) so broken PRs cannot merge.

---

## 12.4 Automatic Backups
- Run local/scheduled JSON snapshots anytime via `npm --prefix backend run backup` (excludes admin credentials and active session tokens; rotates newest 7 snapshots).
- For production, enable **MongoDB Atlas Continuous Cloud Backups** (or scheduled daily snapshots) and test restores periodically.

---

## 12.5 OpenTelemetry Distributed Tracing
- The backend already emits W3C `traceparent` + `X-Request-Id` headers on every request.
- To export traces to Jaeger / Grafana Tempo / Datadog / Honeycomb, install `@opentelemetry/sdk-node` and `@opentelemetry/auto-instrumentations-node` in `backend/` and set `OTEL_EXPORTER_OTLP_ENDPOINT`.

---

## 14.2–14.3 Horizontal Scaling & Load Balancing
- Run multiple Node.js instances behind [infra/nginx.conf.example](file:///d:/CREATIVE/Full_Stack/Portfolio/infra/nginx.conf.example) or managed Render/Kubernetes autoscaling.
- Auth (`AdminSession`), idempotency (`IdempotencyKey`), and cache (when `REDIS_URL` is set) are all **stateless / shared across instances**.
- **Important for `/uploads`:** Before scaling beyond 1 instance, move uploaded images and resumes from local disk (`backend/uploads`) to shared object storage (Cloudflare R2, AWS S3, or Cloudinary).

---

## Running Verification Scripts
```powershell
# All unit, integration & defensive security tests
npm --prefix backend test

# Convert public JPG/PNG images to WebP copies
npm --prefix backend run images:webp

# Local concurrency load test (localhost only)
npm --prefix backend run loadtest

# Database JSON snapshot backup
npm --prefix backend run backup
```
