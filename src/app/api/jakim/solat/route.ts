import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/solat?zone=WPKL01&date=2024-01-15
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const zone = searchParams.get('zone')
    const date = searchParams.get('date') || undefined

    if (!zone) {
      return NextResponse.json(
        { success: false, error: 'Zone parameter is required. Use /api/jakim/zones to get available zones.' },
        { status: 400 }
      )
    }

    const requestedZone = zone.toUpperCase()
    const validZones = jakimService.getZones()
    const zoneExists =
      validZones.some((z) => z.code === requestedZone) ||
      jakimService.isAcceptedZoneAlias(requestedZone)

    if (!zoneExists) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid zone code: "${zone}". Use /api/jakim/zones to get available zones.`,
        },
        { status: 400 }
      )
    }

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { success: false, error: 'Date must be in YYYY-MM-DD format' },
        { status: 400 }
      )
    }

    const prayerTimes = await jakimService.getPrayerTimes(requestedZone, date)
    const cacheControl = prayerTimes.isFallback
      ? 'public, s-maxage=60, stale-while-revalidate=300'
      : 'public, s-maxage=3600, stale-while-revalidate=86400'

    return NextResponse.json(
      {
        success: true,
        data: prayerTimes,
        source: prayerTimes.source,
        isFallback: prayerTimes.isFallback,
      },
      { headers: { 'Cache-Control': cacheControl } }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch prayer times'
    return NextResponse.json(
      { success: false, error: message, isFallback: true },
      { status: 500 }
    )
  }
}
