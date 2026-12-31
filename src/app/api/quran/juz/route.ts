import { NextRequest, NextResponse } from 'next/server'
import { quranService } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/quran/juz?number=1
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 60, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const numberParam = searchParams.get('number')

    if (!numberParam) {
      const juzList = await quranService.getJuzList()
      return NextResponse.json(
        {
          success: true,
          data: juzList,
        },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
      )
    }

    const juzNumber = parseInt(numberParam, 10)
    if (isNaN(juzNumber) || juzNumber < 1 || juzNumber > 30) {
      return NextResponse.json(
        { success: false, error: 'Nombor juzuk mestilah antara 1 hingga 30' },
        { status: 400 }
      )
    }

    const result = await quranService.getJuz(juzNumber)

    return NextResponse.json(
      {
        success: !result.isFallback,
        data: { surahs: result.surahs, ayahs: result.ayahs },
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
    logger.error('quran:juz:unhandled', error instanceof Error ? error.message : String(error))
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

