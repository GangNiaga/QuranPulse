import { NextRequest, NextResponse } from 'next/server'
import {
  jakimService,
  PRAYER_TIMES_ERROR_MESSAGE_MS,
} from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/jakim/solat?zone=WLY01&date=2026-12-29
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const zone = searchParams.get('zone')
    const date = searchParams.get('date') || undefined

    if (!zone) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: 'Parameter "zone" diperlukan. Gunakan /api/jakim/zones untuk senarai zon rasmi.',
          unavailable: false,
        },
        { status: 400 }
      )
    }

    const requestedZone = zone.trim().toUpperCase()
    const validZones = await jakimService.fetchZones()
    const zoneExists = jakimService.isValidZoneCode(requestedZone, validZones)

    if (!zoneExists) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: `Kod zon tidak sah: "${zone}". Gunakan /api/jakim/zones untuk senarai zon rasmi.`,
          unavailable: false,
        },
        { status: 400 }
      )
    }

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: 'Format tarikh mestilah YYYY-MM-DD',
          unavailable: false,
        },
        { status: 400 }
      )
    }

    const result = await jakimService.getPrayerTimesResult(requestedZone, date)

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: result.error,
          errorCode: result.errorCode,
          source: result.source,
          isFallback: false,
          unavailable: true,
        },
        {
          status: 503,
          headers: { 'Cache-Control': 'no-store' },
        }
      )
    }

    return NextResponse.json(
      {
        success: true,
        data: result.data,
        source: result.source,
        isFallback: false,
        unavailable: false,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: PRAYER_TIMES_ERROR_MESSAGE_MS,
        errorCode: 'UPSTREAM_UNAVAILABLE',
        source: 'jakim-unavailable',
        isFallback: false,
        unavailable: true,
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  }
}
