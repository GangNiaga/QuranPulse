/**
 * In-memory sliding window rate limiter.
 *
 * Uses a Map of keys -> sorted request timestamps within `windowMs`.
 * Expired entries are pruned on access and periodically to prevent memory leaks.
 */

const store = new Map<string, number[]>()

// Cleanup expired entries every 60 seconds
let cleanupTimer: ReturnType<typeof setInterval> | null = null

function startCleanup() {
  if (cleanupTimer) return
  cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [key, timestamps] of store) {
      const last = timestamps[timestamps.length - 1]
      if (!last || last <= now - 3_600_000) {
        store.delete(key)
      }
    }
  }, 60_000)

  // Prevent the timer from keeping the process alive
  if (cleanupTimer && typeof cleanupTimer === 'object' && 'unref' in cleanupTimer) {
    cleanupTimer.unref()
  }
}

startCleanup()

/**
 * Reset internal rate limit store (primarily for unit tests).
 */
export function resetRateLimitStore(): void {
  store.clear()
}

/**
 * Build a route-scoped rate limit key so independent routes do not starve each other.
 */
export function buildRateLimitKey(routePrefix: string, clientId: string): string {
  const safeRoute = routePrefix.trim() || 'global'
  const safeClient = clientId.trim() || 'unknown'
  return `${safeRoute}:${safeClient}`
}

/**
 * Rate limit check using a true sliding-window timestamp log.
 *
 * @param key       Identifier for the client/route (prefer `buildRateLimitKey(route, ip)`)
 * @param limit     Maximum number of requests allowed in the window
 * @param windowMs  Window duration in milliseconds
 * @returns         Object with `success`, `remaining`, and `resetAt` (epoch ms when oldest hit expires)
 */
export function rateLimit(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000
): { success: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  const cutoff = now - windowMs

  const existing = store.get(key)
  const active = existing ? existing.filter((ts) => ts > cutoff) : []

  if (active.length >= limit) {
    store.set(key, active)
    const oldest = active[0] ?? now
    return {
      success: false,
      remaining: 0,
      resetAt: oldest + windowMs,
    }
  }

  active.push(now)
  store.set(key, active)

  const oldest = active[0] ?? now
  return {
    success: true,
    remaining: Math.max(0, limit - active.length),
    resetAt: oldest + windowMs,
  }
}
