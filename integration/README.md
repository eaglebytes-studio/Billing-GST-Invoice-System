# Integration tests

`integration/test.ts` is the executable suite. It requires live `DATABASE_URL` and `REDIS_URL`, a generated Prisma client, and the migrated schema. It creates two tenants and cascades them away in `after()`.

Run with:

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis
pnpm --filter @ledgerpulse/db generate
pnpm --filter @ledgerpulse/db migrate
pnpm test:integration
```
