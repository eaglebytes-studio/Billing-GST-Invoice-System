FROM node:22-alpine
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile=false && pnpm --filter @ledgerpulse/web build
EXPOSE 3000
CMD ["pnpm","--filter","@ledgerpulse/web","start"]
