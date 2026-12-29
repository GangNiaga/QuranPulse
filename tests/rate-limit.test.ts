import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  buildRateLimitKey,
  isUpstashConfigured,
  rateLimit,
  rateLimitDistributed,
  resetRateLimitStore,
} from '../src/lib/rate-limit'

describe('Sliding-Window Rate Limiter', () => {
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN

  beforeEach(() => {
    resetRateLimitStore()
    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  afterEach(() => {
    if (originalUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = originalUrl
    else delete process.env.UPSTASH_REDIS_REST_URL
    if (originalToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = originalToken
    else delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  test('allows requests up to limit and blocks subsequent ones', () => {
    const key = buildRateLimitKey('/api/asr', '127.0.0.1')
    const r1 = rateLimit(key, 3, 10_000)
    const r2 = rateLimit(key, 3, 10_000)
    const r3 = rateLimit(key, 3, 10_000)
    const r4 = rateLimit(key, 3, 10_000)

    expect(r1.success).toBe(true)
    expect(r1.remaining).toBe(2)
    expect(r2.success).toBe(true)
    expect(r2.remaining).toBe(1)
    expect(r3.success).toBe(true)
    expect(r3.remaining).toBe(0)
    expect(r4.success).toBe(false)
    expect(r4.remaining).toBe(0)
    expect(r4.resetAt).toBeGreaterThan(Date.now())
  })

  test('route-prefix isolation prevents one route from starving another', () => {
    const statusKey = buildRateLimitKey('/api/jakim/solat', '10.0.0.1')
    const scheduleKey = buildRateLimitKey('/api/ustaz-ai', '10.0.0.1')

    expect(statusKey).not.toBe(scheduleKey)

    for (let i = 0; i < 5; i++) {
      expect(rateLimit(statusKey, 5, 10_000).success).toBe(true)
    }
    expect(rateLimit(statusKey, 5, 10_000).success).toBe(false)

    // Separate route for the same IP must still have full quota
    const otherRoute = rateLimit(scheduleKey, 2, 10_000)
    expect(otherRoute.success).toBe(true)
    expect(otherRoute.remaining).toBe(1)
  })

  test('sliding window releases capacity once oldest hit expires', () => {
    const originalNow = Date.now
    let now = 1_700_000_000_000
    Date.now = () => now
    try {
      const key = buildRateLimitKey('/api/ustaz-ai', '192.168.1.5')
      expect(rateLimit(key, 2, 100).success).toBe(true) // hit @ t=0

      now += 60
      expect(rateLimit(key, 2, 100).success).toBe(true) // hit @ t=60
      expect(rateLimit(key, 2, 100).success).toBe(false) // blocked @ t=60

      // At t=110, hit @ t=0 expired (110 - 100 = 10 > 0), hit @ t=60 still active
      now += 50
      const reopened = rateLimit(key, 2, 100)
      expect(reopened.success).toBe(true)
      expect(reopened.remaining).toBe(0)
      expect(rateLimit(key, 2, 100).success).toBe(false)
    } finally {
      Date.now = originalNow
    }
  })

  test('buildRateLimitKey normalizes empty route/client safely', () => {
    expect(buildRateLimitKey('  ', '  ')).toBe('global:unknown')
    expect(buildRateLimitKey(' /api/tts ', ' ::1 ')).toBe('/api/tts:::1')
  })

  test('rateLimitDistributed uses in-memory fallback when Upstash env vars are unset', async () => {
    expect(isUpstashConfigured()).toBe(false)
    const key = buildRateLimitKey('/api/ustaz-ai', '10.20.0.1')
    const r1 = await rateLimitDistributed(key, 2, 60_000)
    const r2 = await rateLimitDistributed(key, 2, 60_000)
    const r3 = await rateLimitDistributed(key, 2, 60_000)

    expect(r1.success).toBe(true)
    expect(r1.backend).toBe('memory')
    expect(r2.success).toBe(true)
    expect(r3.success).toBe(false)
    expect(r3.backend).toBe('memory')
  })

  test('rateLimitDistributed calls Upstash REST pipeline when configured and enforces limit', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io'
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token-placeholder'
    expect(isUpstashConfigured()).toBe(true)

    const now = Date.now()
    const calls: Array<{ url: string; body: unknown }> = []
    let currentCount = 0

    const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const parsedBody = JSON.parse(String(init?.body || '[]')) as unknown[][]
      calls.push({ url, body: parsedBody })

      if (parsedBody[0]?.[0] === 'ZREM') {
        return new Response(JSON.stringify([{ result: 1 }]), { status: 200 })
      }

      currentCount += 1
      return new Response(
        JSON.stringify([
          { result: 0 },
          { result: 1 },
          { result: currentCount },
          { result: 1 },
          { result: ['member-1', String(now)] },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as typeof fetch

    const key = buildRateLimitKey('/api/ustaz-ai', '10.20.0.2')
    const r1 = await rateLimitDistributed(key, 2, 60_000, mockFetch)
    const r2 = await rateLimitDistributed(key, 2, 60_000, mockFetch)
    const r3 = await rateLimitDistributed(key, 2, 60_000, mockFetch)

    expect(r1.success).toBe(true)
    expect(r1.remaining).toBe(1)
    expect(r1.backend).toBe('upstash')

    expect(r2.success).toBe(true)
    expect(r2.remaining).toBe(0)
    expect(r2.backend).toBe('upstash')

    expect(r3.success).toBe(false)
    expect(r3.remaining).toBe(0)
    expect(r3.backend).toBe('upstash')
    expect(calls.some((c) => c.url === 'https://example-redis.upstash.io/pipeline')).toBe(true)
  })

  test('rateLimitDistributed safely falls back to in-memory when Upstash request fails', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io'
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token-placeholder'

    const failingFetch = (async () => {
      throw new Error('Upstash network unreachable')
    }) as unknown as typeof fetch

    const key = buildRateLimitKey('/api/tts', '10.20.0.3')
    const res = await rateLimitDistributed(key, 2, 60_000, failingFetch)
    expect(res.success).toBe(true)
    expect(res.backend).toBe('memory')
  })
})
