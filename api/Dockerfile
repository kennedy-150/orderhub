# Multi-stage build for the OrderHub API. Build from the repository root:
#   docker build -f api/Dockerfile -t orderhub-api .

# ---- deps: install the whole workspace (needed for the shared package) ----
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY api/package.json api/
COPY web/package.json web/
COPY api/prisma api/prisma
RUN npm ci --workspace @orderhub/api --workspace @orderhub/shared --include-workspace-root --ignore-scripts \
 && npx --workspace @orderhub/api prisma generate

# ---- build: bundle the API (shared code is inlined by tsup) ----
FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY api api
RUN npm run build -w @orderhub/api

# ---- runtime: production deps only ----
FROM node:22-alpine AS runtime
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY api/package.json api/
COPY web/package.json web/
COPY api/prisma api/prisma
RUN npm ci --workspace @orderhub/api --omit=dev --ignore-scripts \
 && npx --yes prisma@6.19.3 generate --schema api/prisma/schema.prisma \
 && npm cache clean --force
COPY --from=build /app/api/dist api/dist
RUN mkdir -p api/uploads && chown -R node:node api/uploads
USER node
WORKDIR /app/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://localhost:3000/health || exit 1
# Apply pending migrations (non-destructive), then start.
CMD ["sh", "-c", "npx --yes prisma@6.19.3 migrate deploy && node dist/server.js"]
