FROM node:22-alpine
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile=false && pnpm --filter @ledgerpulse/db generate
CMD ["pnpm","--filter","@ledgerpulse/worker","dev"]
