FROM node:22-alpine AS build
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile=false && pnpm --filter @ledgerpulse/db generate && pnpm --filter @ledgerpulse/api typecheck
FROM node:22-alpine
WORKDIR /app
COPY --from=build /app .
EXPOSE 3001
CMD ["pnpm","--filter","@ledgerpulse/api","dev"]
