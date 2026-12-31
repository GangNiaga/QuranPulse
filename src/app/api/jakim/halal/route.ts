import { NextRequest, NextResponse } from 'next/server'
import { jakimService } from '@/lib/jakim-service'
import { getRateLimitResponse } from '@/lib/api-auth'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

// GET /api/jakim/halal?code=ABC123
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const code = request.nextUrl.searchParams.get('code')?.trim()
    if (!code) {
      return NextResponse.json(
        { success: false, error: 'Parameter "code" diperlukan.' },
        { status: 400 }
      )
    }
    if (code.length > 80 || !/^[A-Za-z0-9._\-\/\s]+$/.test(code)) {
      return NextResponse.json(
        { success: false, error: 'Format kod halal tidak sah.' },
        { status: 400 }
      )
    }

    const result = await jakimService.checkHalal(code)

    return NextResponse.json(
      {
        success: !result.isFallback,
        data: result,
        source: result.source,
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
    logger.error('api:jakim:halal:unhandled', error instanceof Error ? error.message : String(error))
    const message = 'Gagal menyemak status halal. Sila cuba sebentar lagi.'
    return NextResponse.json(
      { success: false, error: message, isFallback: true },
      { status: 500 }
    )
  }
}

