import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/zones
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const forceRefresh = request.nextUrl.searchParams.get('refresh') === '1'

    // Stricter rate limit for refresh operations (max 5 per minute)
    if (forceRefresh) {
      const refreshRateLimit = getRateLimitResponse(request, 5, 60000, 'zones-refresh')
      if (refreshRateLimit) return refreshRateLimit
    }
    const { zones, source, isStaticFallback, updatedAt } =
      await jakimService.fetchZonesWithMeta({ forceRefresh })

    const groupedByState = Object.groupBy(zones, (zone) => zone.state)

    return NextResponse.json(
      {
        success: true,
        total: zones.length,
        data: zones,
        groupedByState,
        source,
        isStaticFallback,
        updatedAt,
      },
      {
        headers: {
          'Cache-Control': isStaticFallback
            ? 'public, s-maxage=300, stale-while-revalidate=3600'
            : 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mendapatkan senarai zon'
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}

