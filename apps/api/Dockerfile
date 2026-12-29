FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --filter @ledgerpulse/api... --frozen-lockfile=false && pnpm --filter @ledgerpulse/db generate && pnpm --filter @ledgerpulse/api typecheck
FROM node:22-alpine
WORKDIR /app
COPY --from=build /app .
RUN corepack enable
EXPOSE 3001
CMD ["sh","-c","corepack pnpm --filter @ledgerpulse/db exec prisma db push --accept-data-loss && corepack pnpm --filter @ledgerpulse/db seed && corepack pnpm --filter @ledgerpulse/api start"]
