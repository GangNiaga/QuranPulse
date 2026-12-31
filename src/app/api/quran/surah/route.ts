import { NextRequest, NextResponse } from 'next/server'
import { ALLOWED_EDITIONS, quranService } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/quran/surah?number=1&edition=quran-uthmani
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const numberParam = searchParams.get('number')
    const rawEdition = searchParams.get('edition')
    if (rawEdition !== null && !ALLOWED_EDITIONS.has(rawEdition)) {
      return NextResponse.json(
        { success: false, error: 'Parameter "edition" tidak sah.' },
        { status: 400 }
      )
    }
    const edition = rawEdition || undefined

    logger.logDev('GET /api/quran/surah params:', { numberParam, edition })

    if (!numberParam) {
      const surahList = await quranService.getSurahList()
      return NextResponse.json(
        {
          success: true,
          data: surahList,
        },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
      )
    }

    const surahNumber = parseInt(numberParam, 10)
    if (isNaN(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      return NextResponse.json(
        { success: false, error: 'Nombor surah mestilah antara 1 hingga 114' },
        { status: 400 }
      )
    }

    const result = await quranService.getSurah(surahNumber, edition)

    return NextResponse.json(
      {
        success: !result.isFallback,
        data: { surah: result.surah, ayahs: result.ayahs },
        isFallback: result.isFallback,
      },
      {
        status: result.isFallback ? 503 : 200,
        headers: {
          'Cache-Control': result.isFallback
            ? 'no-store'
            : 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error) {
    logger.error('quran:surah:unhandled', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      {
        success: false,
        error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.',
        isFallback: true,
      },
      { status: 500 }
    )
  }
}

