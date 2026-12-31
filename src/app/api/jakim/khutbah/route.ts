import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const date = searchParams.get('date') || undefined

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { success: false, data: [], error: 'Tarikh mestilah dalam format YYYY-MM-DD', isFallback: false },
        { status: 400 }
      )
    }

    const result = await jakimService.getKhutbah(date)
    const cacheControl = result.isFallback
      ? 'no-store'  // Never cache fallback data
      : 'public, s-maxage=3600, stale-while-revalidate=86400'

    return NextResponse.json(
      {
        success: true,
        data: result.entries,
        count: result.entries.length,
        source: result.source,
        isFallback: result.isFallback,
      },
      { headers: { 'Cache-Control': cacheControl } }
    )
  } catch {
    return NextResponse.json(
      {
        success: false,
        data: [],
        source: 'offline-error',
        isFallback: true,
        error: 'Gagal mendapatkan data khutbah',
      },
      { status: 500 }
    )
  }
}

