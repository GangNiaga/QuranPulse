import { NextRequest, NextResponse } from 'next/server'
import { quranService } from '@/lib/quran-service'
import { logger } from '@/lib/logger'
import { sanitizeErrorMessage } from '@/lib/ai-sanitize'
import { getRateLimitResponse } from '@/lib/api-auth'
import {
  TAFSIR_ALLOWLIST_IDS,
  TAFSIR_CATALOG,
  isTafsirAllowed,
  QF_CONTENT_API_BASE,
  QF_ATTRIBUTION_TEXT,
} from '@/lib/malaysia-compliance'

export const dynamic = 'force-dynamic'

const DEFAULT_QF_OAUTH_URL = 'https://oauth2.quran.foundation/oauth2/token'
const NO_MALAY_TAFSIR_NOTE_MS =
  'Tiada tafsir Bahasa Melayu tersedia daripada sumber API awam buat masa ini.'

interface CachedQfToken {
  accessToken: string
  expiresAt: number
}

let cachedQfToken: CachedQfToken | null = null

async function getQfAccessToken(clientId: string, clientSecret: string): Promise<string | null> {
  if (cachedQfToken && Date.now() < cachedQfToken.expiresAt) {
    return cachedQfToken.accessToken
  }

  const tokenUrl = process.env.QF_OAUTH_TOKEN_URL?.trim() || DEFAULT_QF_OAUTH_URL
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

  try {
    const res = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials&scope=content',
      signal: AbortSignal.timeout(10000),
    })

    if (!res.ok) {
      logger.error('quran:tafsir:qf-oauth-status', res.status)
      return null
    }

    const payload = (await res.json()) as { access_token?: unknown; expires_in?: unknown }
    if (typeof payload.access_token !== 'string' || !payload.access_token.trim()) {
      logger.error('quran:tafsir:qf-oauth-invalid', 'Missing access_token in OAuth response')
      return null
    }

    const expiresInSec =
      typeof payload.expires_in === 'number' && Number.isFinite(payload.expires_in)
        ? payload.expires_in
        : 3600
    cachedQfToken = {
      accessToken: payload.access_token,
      expiresAt: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
    }
    return cachedQfToken.accessToken
  } catch (err) {
    logger.error('quran:tafsir:qf-oauth-error', sanitizeErrorMessage(err))
    return null
  }
}

async function fetchQfTafsir(
  tafsirId: number,
  surah: number,
  ayah: number
): Promise<{
  surah: number
  ayah: number
  tafsirId: number
  text: string
  resourceName: string
  language: string
  source: string
  isFallback: false
} | null> {
  const clientId = process.env.QF_CLIENT_ID?.trim()
  const clientSecret = process.env.QF_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return null

  const token = await getQfAccessToken(clientId, clientSecret)
  if (!token) return null

  try {
    const endpoint = `${QF_CONTENT_API_BASE.replace(/\/+$/, '')}/tafsirs/${tafsirId}/by_ayah/${surah}:${ayah}`
    const res = await fetch(endpoint, {
      headers: {
        'x-client-id': clientId,
        'x-auth-token': token,
      },
      signal: AbortSignal.timeout(12000),
    })

    if (!res.ok) {
      logger.error('quran:tafsir:qf-fetch-status', res.status)
      return null
    }

    const data = (await res.json()) as {
      tafsir?: {
        text?: unknown
        resource_name?: unknown
        language_name?: unknown
      }
    }
    const text = typeof data.tafsir?.text === 'string' ? data.tafsir.text.trim() : ''
    if (!text) return null

    const catalogEntry = TAFSIR_CATALOG.find((item) => item.id === tafsirId)
    const resourceName =
      (typeof data.tafsir?.resource_name === 'string' && data.tafsir.resource_name.trim()) ||
      catalogEntry?.name ||
      `Tafsir #${tafsirId}`
    const language =
      (typeof data.tafsir?.language_name === 'string' && data.tafsir.language_name.trim()) ||
      catalogEntry?.language ||
      'unknown'

    return {
      surah,
      ayah,
      tafsirId,
      text,
      resourceName,
      language,
      source: 'quran-foundation-v4',
      isFallback: false,
    }
  } catch (err) {
    logger.error('quran:tafsir:qf-fetch-error', sanitizeErrorMessage(err))
    return null
  }
}

// GET /api/quran/tafsir?surah=1&ayah=1&tafsirId=926
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 40, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { searchParams } = request.nextUrl
    const surahParam = searchParams.get('surah')
    const ayahParam = searchParams.get('ayah')
    const tafsirIdParam = searchParams.get('tafsirId')

    if (!surahParam || !ayahParam) {
      return NextResponse.json(
        { success: false, error: 'Kedua-dua parameter "surah" dan "ayah" diperlukan' },
        { status: 400 }
      )
    }

    if (!/^\d+$/.test(surahParam) || !/^\d+$/.test(ayahParam)) {
      return NextResponse.json(
        { success: false, error: 'Parameter "surah" dan "ayah" mestilah nombor bulat positif' },
        { status: 400 }
      )
    }

    const surah = Number.parseInt(surahParam, 10)
    const ayah = Number.parseInt(ayahParam, 10)

    if (surah < 1 || surah > 114) {
      return NextResponse.json(
        { success: false, error: 'Nombor surah mestilah antara 1 hingga 114' },
        { status: 400 }
      )
    }

    if (ayah < 1) {
      return NextResponse.json(
        { success: false, error: 'Nombor ayat mestilah nombor positif' },
        { status: 400 }
      )
    }

    let requestedTafsirId: number | null = null
    if (tafsirIdParam !== null && tafsirIdParam.trim() !== '') {
      const trimmed = tafsirIdParam.trim()
      if (!/^\d+$/.test(trimmed)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Parameter "tafsirId" tidak sah. Sila gunakan ID tafsir yang diluluskan sahaja.',
            allowedTafsirIds: [...TAFSIR_ALLOWLIST_IDS],
          },
          { status: 400 }
        )
      }
      requestedTafsirId = Number.parseInt(trimmed, 10)
      if (!isTafsirAllowed(requestedTafsirId)) {
        return NextResponse.json(
          {
            success: false,
            error: `Tafsir ID ${requestedTafsirId} tidak dibenarkan di bawah dasar pematuhan ASWJ Malaysia. Sila pilih tafsir daripada senarai yang diluluskan.`,
            allowedTafsirIds: [...TAFSIR_ALLOWLIST_IDS],
          },
          { status: 400 }
        )
      }
    }

    // Attempt Quran Foundation Content API v4 when credentials are configured
    if (requestedTafsirId !== null) {
      const qfEntry = await fetchQfTafsir(requestedTafsirId, surah, ayah)
      if (qfEntry) {
        return NextResponse.json(
          {
            success: true,
            data: qfEntry,
            tafsirId: requestedTafsirId,
            language: qfEntry.language,
            source: qfEntry.source,
            noMalayTafsirInUpstream: true,
            languageNoteMs: NO_MALAY_TAFSIR_NOTE_MS,
            attribution: QF_ATTRIBUTION_TEXT,
            isFallback: false,
          },
          {
            status: 200,
            headers: {
              'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
            },
          }
        )
      }
    }

    // Safe fallback to existing ar.muyassar (api.alquran.cloud)
    const tafsir = await quranService.getTafsir(surah, ayah)

    return NextResponse.json(
      {
        success: !tafsir.isFallback,
        data: tafsir,
        ...(requestedTafsirId !== null && { requestedTafsirId }),
        language: tafsir.language,
        source: tafsir.source,
        noMalayTafsirInUpstream: true,
        languageNoteMs:
          requestedTafsirId !== null
            ? `${NO_MALAY_TAFSIR_NOTE_MS} Paparan jatuh balik kepada Tafsir Al-Muyassar (Arab).`
            : `${NO_MALAY_TAFSIR_NOTE_MS} Paparan menggunakan Tafsir Al-Muyassar (Arab).`,
        attribution: QF_ATTRIBUTION_TEXT,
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
    logger.error('quran:tafsir:unhandled', sanitizeErrorMessage(error))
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
