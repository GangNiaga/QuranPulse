import { NextRequest, NextResponse } from 'next/server'
import {
  buildRateLimitKey,
  rateLimit,
  rateLimitDistributed,
  type RateLimitResult,
} from './rate-limit'

// Type-safe extension: Vercel injects a validated `ip` on NextRequest at runtime.
// Declaring it here removes the need for `any` casts while keeping runtime behaviour intact.
declare module 'next/server' {
  interface NextRequest {
    ip?: string
  }
}

function extractClientIp(request: NextRequest): string {
  // Vercel provides validated IP in request.ip
  if (process.env.VERCEL && request.ip) {
    return request.ip
  }

  // Cloudflare provides real client IP
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp.trim()

  // For x-forwarded-for, use LAST IP (closest proxy, most trustworthy)
  // Using first IP allows spoofing; last IP is set by our proxy
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const ips = forwarded.split(',').map(ip => ip.trim()).filter(Boolean)
    if (ips.length > 0) {
      return ips[ips.length - 1]
    }
  }

  // Fallback to x-real-ip or unknown
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

function buildTooManyRequestsResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { success: false, error: 'Terlalu banyak permintaan. Sila cuba sebentar lagi.' },
    {
      status: 429,
      headers: {
        'Retry-After': String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(result.resetAt),
        ...(result.backend ? { 'X-RateLimit-Backend': result.backend } : {}),
      },
    }
  )
}

/**
 * Check synchronous in-memory rate limit for an incoming API request, scoped per route pathname.
 *
 * @param request    The incoming NextRequest
 * @param limit      Max requests allowed in the window (default: 30)
 * @param windowMs   Window duration in ms (default: 60000 = 1 minute)
 * @param routeKey   Optional explicit route bucket name (defaults to request pathname)
 * @returns          A NextResponse with 429 if rate-limited, or null if OK
 */
export function getRateLimitResponse(
  request: NextRequest,
  limit = 30,
  windowMs = 60000,
  routeKey?: string
): NextResponse | null {
  const ip = extractClientIp(request)
  const bucket = routeKey || `${request.nextUrl?.pathname}:${request.method}` || 'global'
  const result = rateLimit(buildRateLimitKey(bucket, ip), limit, windowMs)

  if (!result.success) {
    return buildTooManyRequestsResponse(result)
  }

  return null
}

/**
 * Distributed sliding-window rate limit check (Upstash Redis REST when configured,
 * automatic safe in-memory fallback otherwise). Recommended for cost-bearing AI endpoints.
 */
export async function getDistributedRateLimitResponse(
  request: NextRequest,
  limit = 30,
  windowMs = 60000,
  routeKey?: string
): Promise<NextResponse | null> {
  const ip = extractClientIp(request)
  const bucket = routeKey || `${request.nextUrl?.pathname}:${request.method}` || 'global'
  const result = await rateLimitDistributed(buildRateLimitKey(bucket, ip), limit, windowMs)

  if (!result.success) {
    return buildTooManyRequestsResponse(result)
  }

  return null
}

/**
 * Seconds until the next midnight in Asia/Kuala_Lumpur (UTC+08:00, no DST).
 * Used for `Retry-After` on daily quotas so clients retry when the quota actually resets.
 */
export function secondsUntilNextMytMidnight(nowMs: number = Date.now()): number {
  const DAY_MS = 86_400_000
  const MYT_OFFSET_MS = 8 * 3_600_000
  const mytNow = nowMs + MYT_OFFSET_MS
  const nextMidnightUtcMs = Math.floor(mytNow / DAY_MS) * DAY_MS + DAY_MS - MYT_OFFSET_MS
  return Math.max(60, Math.ceil((nextMidnightUtcMs - nowMs) / 1000))
}

/**
 * Distributed daily per-IP quota (resets at midnight Asia/Kuala_Lumpur).
 * Uses Upstash Redis REST via `rateLimitDistributed` when configured, with
 * automatic safe in-memory fallback otherwise.
 */
export async function getDailyQuotaResponse(
  request: NextRequest,
  limit = 50,
  routeKey = 'ai-daily'
): Promise<NextResponse | null> {
  const ip = extractClientIp(request)
  const nowMs = Date.now()
  const mytDateKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date(nowMs))

  const result = await rateLimitDistributed(
    buildRateLimitKey(`${routeKey}-${mytDateKey}`, ip),
    limit,
    24 * 60 * 60 * 1000
  )

  if (!result.success) {
    return NextResponse.json(
      {
        success: false,
        error:
          'Kuota harian AI telah habis. Sila cuba lagi esok atau sokong pembangunan di Tetapan → Sokong.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(secondsUntilNextMytMidnight(nowMs)),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(result.resetAt),
          ...(result.backend ? { 'X-RateLimit-Backend': result.backend } : {}),
        },
      }
    )
  }

  return null
}

