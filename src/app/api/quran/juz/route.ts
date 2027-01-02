import { NextRequest, NextResponse } from 'next/server'
import { quranService, type JuzInfo } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { sanitizeErrorMessage } from '@/lib/ai-sanitize'
import { getRateLimitResponse } from '@/lib/api-auth'
import { dedupJuzs, QF_ATTRIBUTION_TEXT } from '@/lib/malaysia-compliance'

export const dynamic = 'force-dynamic'

// GET /api/quran/juz?number=1
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const numberParam = searchParams.get('number')

    if (!numberParam) {
      const rawJuzList = await quranService.getJuzList()
      const bounded = rawJuzList.filter((j) => j.number >= 1 && j.number <= 30)
      const keyed = bounded.map((j) => ({ ...j, juz_number: j.number }))
      const deduped = dedupJuzs(keyed) as Array<JuzInfo & { juz_number?: number }>
      const juzList: JuzInfo[] = deduped
        .map(({ number, startSurah, startAyah, endSurah, endAyah }) => ({
          number,
          startSurah,
          startAyah,
          endSurah,
          endAyah,
        }))
        .sort((a, b) => a.number - b.number)
        .slice(0, 30)

      return NextResponse.json(
        {
          success: true,
          totalJuz: juzList.length,
          data: juzList,
          attribution: QF_ATTRIBUTION_TEXT,
        },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
      )
    }

    if (!/^\d+$/.test(numberParam.trim())) {
      return NextResponse.json(
        { success: false, error: 'Nombor juzuk mestilah antara 1 hingga 30' },
        { status: 400 }
      )
    }

    const juzNumber = Number.parseInt(numberParam.trim(), 10)
    if (juzNumber < 1 || juzNumber > 30) {
      return NextResponse.json(
        { success: false, error: 'Nombor juzuk mestilah antara 1 hingga 30' },
        { status: 400 }
      )
    }

    const result = await quranService.getJuz(juzNumber)

    return NextResponse.json(
      {
        success: !result.isFallback,
        juzNumber,
        data: { surahs: result.surahs, ayahs: result.ayahs },
        attribution: QF_ATTRIBUTION_TEXT,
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
    logger.error('quran:juz:unhandled', sanitizeErrorMessage(error))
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
