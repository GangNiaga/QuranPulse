import { NextRequest, NextResponse } from 'next/server'
import { quranService } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/quran/search?q=bismillah&language=ar
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 40, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const query = searchParams.get('q')
    const rawLang = searchParams.get('language') || 'ar'
    const language: 'ar' | 'ms' | 'en' =
      rawLang === 'ms' || rawLang === 'en' ? rawLang : 'ar'

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Parameter carian "q" diperlukan' },
        { status: 400 }
      )
    }

    if (query.length > 200) {
      return NextResponse.json(
        { success: false, error: 'Pertanyaan carian terlalu panjang (maksimum 200 aksara)' },
        { status: 400 }
      )
    }

    const results = await quranService.searchQuran(query, language)

    return NextResponse.json(
      {
        success: true,
        query,
        language,
        count: results.length,
        data: results,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
    )
  } catch (error) {
    logger.error('quran:search:unhandled', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      { success: false, error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.' },
      { status: 500 }
    )
  }
}

