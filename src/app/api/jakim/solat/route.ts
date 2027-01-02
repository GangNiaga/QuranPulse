import { NextRequest, NextResponse } from 'next/server'
import {
  jakimService,
  PRAYER_TIMES_ERROR_MESSAGE_MS,
} from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'
import { logger } from '@/lib/logger'
import { sanitizeErrorMessage } from '@/lib/ai-sanitize'
import { MALAYSIA_HIJRI_DISCLAIMER } from '@/lib/malaysia-compliance'

export const dynamic = 'force-dynamic'

const VALID_PERIODS = new Set(['day', 'today', 'week', 'month', 'year'])

const DEPRECATED_ZONE_SUGGESTIONS: Record<string, { suggestedZones: string[]; messageMs: string }> = {
  KTN03: {
    suggestedZones: ['KTN01', 'KTN02'],
    messageMs:
      'Kod zon "KTN03" tidak lagi aktif pada e-Solat JAKIM (NO_RECORD). Sila gunakan zon sah Kelantan seperti "KTN01" atau "KTN02".',
  },
  PNG02: {
    suggestedZones: ['PNG01'],
    messageMs:
      'Kod zon "PNG02" tidak lagi aktif pada e-Solat JAKIM (NO_RECORD). Sila gunakan zon rasmi Pulau Pinang "PNG01".',
  },
}

const QIBLA_BEARING_NOTE_MS =
  'Arah kiblat tidak diambil daripada medan bearing API e-Solat. Gunakan kiraan trigonometri sfera daripada koordinat GPS.'

function stripBearing<T>(value: T): T {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  const copy = { ...(value as Record<string, unknown>) }
  delete copy.bearing
  return copy as T
}

// GET /api/jakim/solat?zone=WLY01&date=2026-12-29&period=year
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const zone = searchParams.get('zone')
    const date = searchParams.get('date') || undefined
    const periodParam = (searchParams.get('period') || 'today').trim().toLowerCase()

    if (!zone) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: 'Parameter "zone" diperlukan. Gunakan /api/jakim/zones untuk senarai zon rasmi.',
          unavailable: false,
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
        },
        { status: 400 }
      )
    }

    if (!VALID_PERIODS.has(periodParam)) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: `Parameter "period" tidak sah: "${periodParam}". Nilai dibenarkan: day, today, week, month, year.`,
          unavailable: false,
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
        },
        { status: 400 }
      )
    }

    const requestedZone = zone.trim().toUpperCase()

    // Explicit guidance for deprecated/NO_RECORD zones observed on e-Solat JAKIM
    const deprecated = DEPRECATED_ZONE_SUGGESTIONS[requestedZone]
    if (deprecated) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: deprecated.messageMs,
          deprecatedZone: true,
          suggestedZones: deprecated.suggestedZones,
          unavailable: false,
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
        },
        { status: 400 }
      )
    }

    const validZones = await jakimService.fetchZones()
    const zoneExists = jakimService.isValidZoneCode(requestedZone, validZones)

    if (!zoneExists) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: `Kod zon tidak sah: "${zone}". Gunakan /api/jakim/zones untuk senarai zon rasmi.`,
          unavailable: false,
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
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
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
        },
        { status: 400 }
      )
    }

    // Support bulk periods (week/month/year) directly from official e-Solat JAKIM,
    // explicitly stripping broken upstream `bearing` data.
    if (periodParam === 'week' || periodParam === 'month' || periodParam === 'year') {
      const eSolatUrl = `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=${encodeURIComponent(periodParam)}&zone=${encodeURIComponent(requestedZone)}`
      const res = await fetch(eSolatUrl, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: PRAYER_TIMES_ERROR_MESSAGE_MS,
            errorCode: 'UPSTREAM_UNAVAILABLE',
            source: 'jakim-unavailable',
            isFallback: false,
            unavailable: true,
            hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
          },
          { status: 503, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      const payload = (await res.json()) as {
        status?: unknown
        prayerTime?: unknown
      }
      if (payload.status !== 'OK!' || !Array.isArray(payload.prayerTime)) {
        return NextResponse.json(
          {
            success: false,
            data: null,
            error: PRAYER_TIMES_ERROR_MESSAGE_MS,
            errorCode: 'INVALID_RESPONSE',
            source: 'jakim-unavailable',
            isFallback: false,
            unavailable: true,
            hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
          },
          { status: 503, headers: { 'Cache-Control': 'no-store' } }
        )
      }

      const cleaned = payload.prayerTime.map((entry) => stripBearing(entry))
      return NextResponse.json(
        {
          success: true,
          zone: requestedZone,
          period: periodParam,
          data: cleaned,
          source: 'e-solat.gov.my (JAKIM)',
          isFallback: false,
          unavailable: false,
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
          qiblaNoteMs: QIBLA_BEARING_NOTE_MS,
        },
        {
          headers: {
            'Cache-Control':
              periodParam === 'year'
                ? 'public, s-maxage=86400, stale-while-revalidate=604800'
                : 'public, s-maxage=3600, stale-while-revalidate=86400',
          },
        }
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
          hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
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
        data: stripBearing(result.data),
        source: result.source,
        isFallback: false,
        unavailable: false,
        hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
        qiblaNoteMs: QIBLA_BEARING_NOTE_MS,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error: unknown) {
    logger.error('jakim:solat:unhandled', sanitizeErrorMessage(error))
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: PRAYER_TIMES_ERROR_MESSAGE_MS,
        errorCode: 'UPSTREAM_UNAVAILABLE',
        source: 'jakim-unavailable',
        isFallback: false,
        unavailable: true,
        hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER,
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  }
}
