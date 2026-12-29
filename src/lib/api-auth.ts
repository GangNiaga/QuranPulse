import { NextRequest, NextResponse } from 'next/server'
import {
  buildRateLimitKey,
  rateLimit,
  rateLimitDistributed,
  type RateLimitResult,
} from './rate-limit'

function extractClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

function buildTooManyRequestsResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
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
  const bucket = routeKey || request.nextUrl?.pathname || 'global'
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
  const bucket = routeKey || request.nextUrl?.pathname || 'global'
  const result = await rateLimitDistributed(buildRateLimitKey(bucket, ip), limit, windowMs)

  if (!result.success) {
    return buildTooManyRequestsResponse(result)
  }

  return null
}
