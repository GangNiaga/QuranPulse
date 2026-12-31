import { NextRequest, NextResponse } from 'next/server'
import { quranService } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

// GET /api/quran/tafsir?surah=1&ayah=1
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 40, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const surahParam = searchParams.get('surah')
    const ayahParam = searchParams.get('ayah')

    if (!surahParam || !ayahParam) {
      return NextResponse.json(
        { success: false, error: 'Kedua-dua parameter "surah" dan "ayat" diperlukan' },
        { status: 400 }
      )
    }

    const surah = parseInt(surahParam, 10)
    const ayah = parseInt(ayahParam, 10)

    if (isNaN(surah) || surah < 1 || surah > 114) {
      return NextResponse.json(
        { success: false, error: 'Nombor surah mestilah antara 1 hingga 114' },
        { status: 400 }
      )
    }

    if (isNaN(ayah) || ayah < 1) {
      return NextResponse.json(
        { success: false, error: 'Nombor ayat mestilah nombor positif' },
        { status: 400 }
      )
    }

    const tafsir = await quranService.getTafsir(surah, ayah)

    return NextResponse.json(
      {
        success: !tafsir.isFallback,
        data: tafsir,
        language: tafsir.language,
        source: tafsir.source,
        isFallback: tafsir.isFallback,
      },
      {
        status: tafsir.isFallback ? 503 : 200,
        headers: {
          'Cache-Control': tafsir.isFallback
            ? 'no-store'
            : 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error) {
    logger.error('quran:tafsir:unhandled', error instanceof Error ? error.message : String(error))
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

