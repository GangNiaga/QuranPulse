/**
 * Sliding window rate limiter with distributed Upstash Redis REST support
 * and automatic safe in-memory fallback when Upstash env vars are unset
 * or temporarily unreachable.
 *
 * Zero extra npm dependencies — uses standard Fetch API against Upstash REST.
 */

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetAt: number
  backend?: 'upstash' | 'memory'
}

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
 * Reset internal in-memory rate limit store (primarily for unit tests).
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

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '')
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  if (!url || !token) return null
  return { url, token }
}

/**
 * Returns true when both Upstash Redis REST environment variables are configured.
 */
export function isUpstashConfigured(): boolean {
  return getUpstashConfig() !== null
}

/**
 * Synchronous in-memory sliding-window rate limit check.
 *
 * @param key       Identifier for the client/route (prefer `buildRateLimitKey(route, ip)`)
 * @param limit     Maximum number of requests allowed in the window
 * @param windowMs  Window duration in milliseconds
 * @returns         Object with `success`, `remaining`, `resetAt`, and `backend: 'memory'`
 */
export function rateLimit(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000
): RateLimitResult {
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
      backend: 'memory',
    }
  }

  active.push(now)
  store.set(key, active)

  const oldest = active[0] ?? now
  return {
    success: true,
    remaining: Math.max(0, limit - active.length),
    resetAt: oldest + windowMs,
    backend: 'memory',
  }
}

interface UpstashCommandResponse {
  result?: unknown
  error?: string
}

/**
 * Distributed sliding-window rate limit backed by Upstash Redis REST (`/pipeline`).
 * Safely falls back to in-memory `rateLimit()` whenever Upstash env vars are unset
 * or if the Upstash request fails/times out.
 */
export async function rateLimitDistributed(
  key: string,
  limit: number = 30,
  windowMs: number = 60_000,
  fetchImpl: typeof fetch = fetch
): Promise<RateLimitResult> {
  const upstash = getUpstashConfig()
  if (!upstash) {
    return rateLimit(key, limit, windowMs)
  }

  const now = Date.now()
  const cutoff = now - windowMs
  const redisKey = `qp:rl:${key}`
  const member = `${now}-${Math.random().toString(36).slice(2, 10)}`

  try {
    const pipeline = [
      ['ZREMRANGEBYSCORE', redisKey, '0', String(cutoff)],
      ['ZADD', redisKey, String(now), member],
      ['ZCARD', redisKey],
      ['PEXPIRE', redisKey, String(windowMs)],
      ['ZRANGE', redisKey, '0', '0', 'WITHSCORES'],
    ]

    const res = await fetchImpl(`${upstash.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
      signal: AbortSignal.timeout(3000),
    })

    if (!res.ok) {
      return rateLimit(key, limit, windowMs)
    }

    const payload = (await res.json()) as unknown
    if (!Array.isArray(payload) || payload.length < 5) {
      return rateLimit(key, limit, windowMs)
    }

    const items = payload as UpstashCommandResponse[]
    if (items.some((item) => item && typeof item.error === 'string' && item.error.length > 0)) {
      return rateLimit(key, limit, windowMs)
    }

    const count = Number(items[2]?.result)
    if (!Number.isFinite(count)) {
      return rateLimit(key, limit, windowMs)
    }

    const zrangeResult = items[4]?.result
    let oldestScore = now
    if (Array.isArray(zrangeResult) && zrangeResult.length >= 2) {
      const parsedScore = Number(zrangeResult[1])
      if (Number.isFinite(parsedScore)) {
        oldestScore = parsedScore
      }
    }

    if (count > limit) {
      // Remove the rejected provisional hit so blocked bursts do not extend the window
      void fetchImpl(`${upstash.url}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstash.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['ZREM', redisKey, member]]),
        signal: AbortSignal.timeout(1500),
      }).catch(() => {
        // Non-fatal cleanup error
      })

      return {
        success: false,
        remaining: 0,
        resetAt: oldestScore + windowMs,
        backend: 'upstash',
      }
    }

    return {
      success: true,
      remaining: Math.max(0, limit - count),
      resetAt: oldestScore + windowMs,
      backend: 'upstash',
    }
  } catch {
    return rateLimit(key, limit, windowMs)
  }
}
