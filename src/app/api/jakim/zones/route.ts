import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/zones
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const zones = jakimService.getZones()

    const groupedByState = zones.reduce<Record<string, typeof zones>>((acc, zone) => {
      if (!acc[zone.state]) {
        acc[zone.state] = []
      }
      acc[zone.state].push(zone)
      return acc
    }, {})

    return NextResponse.json(
      {
        success: true,
        total: zones.length,
        data: zones,
        groupedByState,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch zones'
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}
