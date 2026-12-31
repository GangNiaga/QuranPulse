import { NextRequest, NextResponse } from 'next/server'
import { getDailyQuotaResponse, getDistributedRateLimitResponse } from '@/lib/api-auth'
import { logger } from '@/lib/logger'

export const maxDuration = 30

export async function POST(req: NextRequest) {
  const rateLimitResponse = await getDistributedRateLimitResponse(req, 20, 60000)
  if (rateLimitResponse) return rateLimitResponse

  const dailyQuota = await getDailyQuotaResponse(req, 50, 'tts-daily')
  if (dailyQuota) return dailyQuota

  // Reject oversized requests early (1MB limit)
  const contentLength = req.headers.get('content-length')
  if (contentLength && parseInt(contentLength, 10) > 1_000_000) {
    return NextResponse.json(
      { success: false, error: 'Request body terlalu besar (maksimum 1MB)' },
      { status: 413 }
    )
  }

  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Badan JSON tidak sah' }, { status: 400 })
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Badan JSON tidak sah' }, { status: 400 })
    }

    const { text, voice, speed } = body as {
      text?: unknown
      voice?: unknown
      speed?: unknown
    }

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return NextResponse.json({ error: 'Teks diperlukan' }, { status: 400 })
    }

    if (text.length > 1024) {
      return NextResponse.json(
        { error: 'Teks terlalu panjang (maksimum 1024 aksara)' },
        { status: 400 }
      )
    }

    const apiKey = process.env.TTS_API_KEY || process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Perkhidmatan audio suara buat sementara waktu tidak tersedia.',
        },
        { status: 503 }
      )
    }

    const baseUrl = (process.env.TTS_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '')
    const model = process.env.TTS_MODEL || 'tts-1'
    const selectedVoice =
      typeof voice === 'string' && voice.trim().length > 0 && voice.length <= 40
        ? voice.trim()
        : process.env.TTS_VOICE || 'alloy'
    const numericSpeed = typeof speed === 'number' && Number.isFinite(speed) ? speed : 1.0
    const clampedSpeed = Math.min(2.0, Math.max(0.5, numericSpeed))

    let upstream: Response
    try {
      upstream = await fetch(`${baseUrl}/audio/speech`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          input: text.trim(),
          voice: selectedVoice,
          speed: clampedSpeed,
          response_format: 'mp3',
        }),
        signal: AbortSignal.timeout(20000),
      })
    } catch (err) {
      logger.error('TTS upstream network error:', err instanceof Error ? err.message : String(err))
      return NextResponse.json(
        { success: false, error: 'Gagal menghubungi pelayan TTS.' },
        { status: 502 }
      )
    }

    if (!upstream.ok) {
      logger.error('tts:upstream-status', upstream.status)
      return NextResponse.json(
        { success: false, error: 'Perkhidmatan audio suara gagal memproses permintaan buat masa ini.' },
        { status: 502 }
      )
    }

    const arrayBuffer = await upstream.arrayBuffer()
    const buffer = Buffer.from(new Uint8Array(arrayBuffer))
    const contentType = upstream.headers.get('content-type') || 'audio/mpeg'

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-store',
      },
    })
  } catch (error: unknown) {
    logger.error('tts:unhandled', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      { success: false, error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.' },
      { status: 500 }
    )
  }
}

