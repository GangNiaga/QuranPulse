import { beforeEach, describe, expect, test } from 'bun:test'
import {
  buildRateLimitKey,
  rateLimit,
  resetRateLimitStore,
} from '../src/lib/rate-limit'

describe('Sliding-Window Rate Limiter', () => {
  beforeEach(() => {
    resetRateLimitStore()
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
    const statusKey = buildRateLimitKey('/api/openclaw/status', '10.0.0.1')
    const scheduleKey = buildRateLimitKey('/api/openclaw/schedule-prayer', '10.0.0.1')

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
})
