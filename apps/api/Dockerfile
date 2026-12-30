FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --filter @ledgerpulse/api... --frozen-lockfile=false && pnpm --filter @ledgerpulse/db generate && pnpm --filter @ledgerpulse/api typecheck
FROM node:22-alpine
WORKDIR /app
COPY --from=build /app .
RUN corepack enable
ENV NODE_ENV=production
EXPOSE 3001
CMD ["sh","-c","corepack pnpm --filter @ledgerpulse/db exec prisma db push --accept-data-loss && NODE_ENV=production node_modules/.bin/tsx packages/db/prisma/seed.ts && NODE_ENV=production node_modules/.bin/tsx --tsconfig apps/api/tsconfig.json apps/api/src/main.ts"]
