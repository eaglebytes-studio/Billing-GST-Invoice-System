# LedgerPulse GST

Production-oriented multi-tenant inventory, billing, and GST invoicing platform for Indian shops, pharmacies, and distributors.

## Monorepo tree

```text
apps/web       Next.js App Router UI (POS, dashboard, inventory, reports)
apps/api       NestJS REST API (/api/v1, Swagger, auth, billing)
apps/worker    BullMQ workers (PDF, exports, alerts)
packages/db    Prisma schema and tenant-scoped repositories
packages/shared GST engine, FEFO allocator, Zod DTOs, RBAC
infra          Docker Compose, reverse proxy, CI/CD
```

```mermaid
flowchart LR
  Web[Next.js] --> API[NestJS API]
  API --> DB[(PostgreSQL + RLS)]
  API --> Redis[(Redis/BullMQ)]
  Redis --> Worker[PDF/export/alert worker]
  Worker --> Storage[(S3/R2 or dev volume)]
```

## Core guarantees

Invoice creation must use a PostgreSQL transaction at `SERIALIZABLE` isolation, lock candidate batches with `FOR UPDATE`, allocate FEFO, append immutable stock ledger rows, and persist the `Idempotency-Key` result before responding. Tenant context is mandatory in every repository query; production additionally enables PostgreSQL RLS with `set_config('app.tenant_id', ..., true)`.

The shared package contains deterministic CGST/SGST/IGST rounding and an expired-batch-safe FEFO allocator, with unit tests. Run `corepack enable`, `pnpm install`, `docker compose -f infra/docker-compose.yml up -d`, then `pnpm test`.

Demo users: `owner@ledgerpulse.local`, `inventory@ledgerpulse.local`, `cashier@ledgerpulse.local`, and `accounts@ledgerpulse.local`; password defaults to `Demo@12345`.

API routes are served at `/api/v1`: `/auth/login`, `/auth/me`, `/data/branches`, `/data/products`, `/data/batches`, `/data/customers`, `/data/suppliers`, `/data/invoices`, `/data/audit-logs`, and `/data/notifications`. Data routes require `x-tenant-id` and invoice creation additionally requires `Idempotency-Key`.

For WSL2, run Docker Desktop with WSL integration enabled, execute `docker compose -f infra/docker-compose.yml up --build`, then open `http://localhost:3000` after adding the web service or run `pnpm --filter @ledgerpulse/web dev`. For production, deploy `apps/web` to Vercel with `NEXT_PUBLIC_API_URL`; deploy `apps/api` and `apps/worker` to Railway/Render/VPS with the same PostgreSQL and Redis URLs, run `pnpm --filter @ledgerpulse/db migrate`, set HTTPS-only secrets, and smoke-test login, invoice creation, stock decrement, and PDF job processing.

## Required environment

Copy `.env.example` to `.env`. Never use demo credentials outside development. Deploy web to Vercel and API/worker to Render, Railway, Fly.io, or a VPS; run Prisma migrations before switching traffic, set HTTPS-only cookies and strict `WEB_ORIGIN`, then verify `/health`, `/ready`, login, invoice creation, and PDF download.

## Delivery roadmap

The API, worker, DB, and web apps are intentionally separate deployables. Add each app behind the contracts above; the billing service is the only component permitted to mutate stock. Integration tests should run against the Compose services and assert cross-tenant 404/403, two concurrent last-unit requests yielding one success, and idempotent replay returning the original invoice.
