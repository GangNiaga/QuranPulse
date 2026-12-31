# QuranPulse — production container image
# Multi-stage build with Bun (oven/bun:1-alpine) + Next.js standalone output.
#
# Stage 1 (deps)   : install dependencies (cached layer)
# Stage 2 (builder): build Next.js -> .next/standalone
# Stage 3 (runner) : lean image running the standalone server as non-root user
#
# Port mapping:
#   - Container app   : 3000 (Next.js standalone server.js, PORT env)
#   - Caddy (host)    : 81   -> localhost:3000  (Caddyfile / deploy.sh)
#   - Next.js dev     : 3001 (only for local `next dev`, not this image)

# ── Stage 1: install dependencies ────────────────────────────────────────
FROM oven/bun:1-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# ── Stage 2: build Next.js (standalone output) ───────────────────────────
FROM oven/bun:1-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN bun run build

# ── Stage 3: runner (lean production image) ──────────────────────────────
FROM oven/bun:1-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
EXPOSE 3000

# Non-root user for the standalone server
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Next.js standalone output: server.js + nested .next/
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

USER nextjs
CMD ["bun", "server.js"]

