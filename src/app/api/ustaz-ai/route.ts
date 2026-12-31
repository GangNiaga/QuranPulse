import { NextRequest, NextResponse } from 'next/server'
import { searchFatwaDB, formatFatwaContext, type FatwaItem } from '@/lib/fatwa-db'
import { logger } from '@/lib/logger'
import { sanitizeAiOutput, sanitizeErrorMessage } from '@/lib/ai-sanitize'
import { getDailyQuotaResponse, getDistributedRateLimitResponse } from '@/lib/api-auth'
import { JAKIM_2024_SYSTEM_GUARDRAILS, checkIslamicMediaPolicy } from '@/lib/jakim-content-policy'

export const maxDuration = 30

type DepthTier = 'ringkas' | 'konteks' | 'mendalam'

interface StructuredCitation {
  id: string
  title: string
  authority: string
  year: number
  citation_badge: string
  status: string
  sourceUrl: string
}

const OFFICIAL_MALAYSIA_PORTALS = [
  { label: 'e-SMAF JAKIM (Sistem Pengurusan Fatwa Malaysia)', url: 'https://e-smaf.islam.gov.my' },
  { label: 'Pejabat Mufti Wilayah Persekutuan', url: 'https://muftiwp.gov.my' },
  { label: 'MyHadith JAKIM (Semakan Hadis)', url: 'https://myhadith.islam.gov.my' },
] as const

const SERVICE_UNAVAILABLE_MSG =
  'Pembantu rujukan buat sementara waktu tidak tersedia. Sila semak pautan rasmi JAKIM atau Pejabat Mufti di bawah.'

function buildLocalFatwaFallbackResponse(
  matchedFatwas: FatwaItem[],
  structuredCitations: StructuredCitation[],
  depthTier: DepthTier,
  personaKey: string
) {
  if (matchedFatwas.length > 0) {
    const summaryLines = matchedFatwas.map(
      (f, idx) =>
        `${idx + 1}. **${f.title}** ${f.citation_badge}\n   ${f.summary}\n   Sumber rasmi: ${f.sourceUrl}`
    )
    return NextResponse.json(
      {
        success: true,
        response:
          `Pembantu AI sedang sibuk buat sementara waktu, namun rujukan rasmi tempatan berikut sepadan dengan soalan anda:\n\n` +
          `${summaryLines.join('\n\n')}\n\n` +
          `Penafian: Ini ialah rujukan umum daripada arkib rasmi Malaysia dan bukan fatwa baharu. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.`,
        persona: personaKey,
        depth: depthTier,
        provider: 'local-fatwa-db',
        citations: structuredCitations,
        fatwaReferences: matchedFatwas,
        officialLinks: OFFICIAL_MALAYSIA_PORTALS,
        fatwaDbSearched: true,
        isFallback: true,
      },
      { status: 200 }
    )
  }

  return NextResponse.json(
    {
      success: false,
      error: SERVICE_UNAVAILABLE_MSG,
      isFallback: true,
      depth: depthTier,
      citations: structuredCitations,
      fatwaReferences: matchedFatwas,
      officialLinks: OFFICIAL_MALAYSIA_PORTALS,
      referenceNote:
        'Sila semak portal rasmi e-SMAF JAKIM, Pejabat Mufti Wilayah Persekutuan, atau MyHadith untuk rujukan sahih.',
    },
    { status: 503 }
  )
}

function resolveLLMConfig(): { apiKey: string; baseUrl: string; model: string; provider: string } | null {
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  if (openaiKey) {
    return {
      apiKey: openaiKey,
      baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
      model: process.env.LLM_MODEL?.trim() || 'gpt-4o-mini',
      provider: 'openai-compatible',
    }
  }
  const groqKey = process.env.GROQ_API_KEY?.trim()
  if (groqKey) {
    return {
      apiKey: groqKey,
      baseUrl: 'https://api.groq.com/openai/v1',
      model: process.env.LLM_MODEL?.trim() || 'llama-3.3-70b-versatile',
      provider: 'groq',
    }
  }
  return null
}

function toStructuredCitations(fatwas: FatwaItem[]): StructuredCitation[] {
  return fatwas.map((f) => ({
    id: f.id,
    title: f.title,
    authority: f.authority,
    year: f.year,
    citation_badge: f.citation_badge,
    status: f.status,
    sourceUrl: f.sourceUrl,
  }))
}

export async function POST(req: NextRequest) {
  // Check the daily quota first so every attempt consumes the daily bucket;
  // otherwise a 15/min burst would return before the 50/day limit is ever reached.
  const dailyQuota = await getDailyQuotaResponse(req, 50, 'ustaz-ai-daily')
  if (dailyQuota) return dailyQuota

  const rateLimitResponse = await getDistributedRateLimitResponse(req, 15, 60000)
  if (rateLimitResponse) return rateLimitResponse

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
      return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 })
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 })
    }

    const {
      message,
      persona,
      history,
      depth,
      enableFatwaDB = true,
    } = body as {
      message?: unknown
      persona?: unknown
      history?: unknown
      depth?: unknown
      enableFatwaDB?: unknown
    }

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ success: false, error: 'Mesej diperlukan' }, { status: 400 })
    }
    if (message.length > 4000) {
      return NextResponse.json(
        { success: false, error: 'Mesej terlalu panjang (maksimum 4000 aksara)' },
        { status: 400 }
      )
    }

    const cleanMessage = message.replace(/\[(Web Search Enabled|e-Fatwa Enabled)\]/g, '').trim()

    // 0. Enforce Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024 — Perkara 7)
    const policyCheck = checkIslamicMediaPolicy(cleanMessage)
    if (!policyCheck.allowed) {
      return NextResponse.json({
        success: true,
        response: policyCheck.refusalMessageMs,
        policyGuard: policyCheck.violatedClause,
        depth: depth === 'ringkas' || depth === 'konteks' || depth === 'mendalam' ? depth : 'konteks',
        citations: [],
        fatwaReferences: [],
      })
    }

    const depthTier: DepthTier =
      depth === 'ringkas' || depth === 'konteks' || depth === 'mendalam' ? depth : 'konteks'

    const depthInstructions: Record<DepthTier, string> = {
      ringkas: 'Tahap jawapan: RINGKAS — jawab padat dalam 2–4 ayat terus kepada inti.',
      konteks: 'Tahap jawapan: KONTEKS & ASBAB — jelaskan hukum beserta latar belakang ringkas dan dalil utama.',
      mendalam: 'Tahap jawapan: MENDALAM — berikan huraian tersusun merangkumi dalil, khilaf muktabar (jika ada), dan aplikasi semasa di Malaysia.',
    }

    // 1. Lightweight RAG grounding against local fatwa-db.json (ONLY matched items — never unrelated defaults!)
    // TODO: semantic search fallback (vector similarity over fatwa embeddings) —
    // terlalu besar untuk lane remediation ini; jadwalkan di lane berikutnya.
    const matchedFatwas: FatwaItem[] =
      enableFatwaDB !== false ? searchFatwaDB(cleanMessage, 3) : []
    const fatwaContext = matchedFatwas.length > 0 ? formatFatwaContext(matchedFatwas) : ''
    const structuredCitations = toStructuredCitations(matchedFatwas)

    // 2. Check configured LLM provider honestly (never leak server env variable names)
    const llmConfig = resolveLLMConfig()
    if (!llmConfig) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Pembantu rujukan buat sementara waktu tidak tersedia. Sila semak pautan rasmi JAKIM atau Pejabat Mufti di bawah.',
          isFallback: true,
          depth: depthTier,
          citations: structuredCitations,
          fatwaReferences: matchedFatwas,
          officialLinks: OFFICIAL_MALAYSIA_PORTALS,
          referenceNote:
            matchedFatwas.length > 0
              ? 'Rujukan rasmi tempatan yang sepadan disertakan di bawah (belum dijana oleh pembantu AI).'
              : 'Sila semak portal rasmi e-SMAF JAKIM, Pejabat Mufti Wilayah Persekutuan, atau MyHadith untuk rujukan sahih.',
        },
        { status: 503 }
      )
    }

    // 3. Build proper system prompt (role: 'system')
    const personaKey = typeof persona === 'string' ? persona : 'ustaz'
    const personaPrompts: Record<string, string> = {
      ustaz: `Kamu adalah Ustaz Azhar, pembantu rujukan Islam Malaysia berpandukan Ahli Sunnah Wal Jamaah (Al-Asya'irah & Al-Maturidiyah) serta Fiqh Mazhab Al-Syafi'i. Jawab dalam Bahasa Melayu yang sopan, merujuk Al-Quran, Hadis sahih, dan rujukan rasmi yang dibekalkan sahaja. Jangan mereka-reka nombor fatwa atau mengeluarkan fatwa baharu; bagi isu sensitif (talak, faraid, akidah) arahkan ke https://e-smaf.islam.gov.my, https://muftiwp.gov.my, atau https://myhadith.islam.gov.my. Penafian wajib: "Jawapan AI adalah rujukan umum dan bukan fatwa rasmi. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM."`,
      ustazah: `Kamu adalah Ustazah Aishah, pendidik Islam Malaysia berpandukan Ahli Sunnah Wal Jamaah (Al-Asya'irah & Al-Maturidiyah) serta Fiqh Mazhab Al-Syafi'i berfokus kepada akidah, akhlak, dan pendidikan Islam. Jawab dengan lembut dalam Bahasa Melayu tanpa membid'ahkan amalan muktabar Malaysia. Jangan mengeluarkan fatwa baharu. Penafian wajib: "Jawapan AI adalah rujukan umum dan bukan fatwa rasmi. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM."`,
      'ustaz-zak': `Kamu adalah Ustaz Zak, penyelidik sejarah Islam dan sirah Nabi Muhammad SAW berpandukan manhaj Ahli Sunnah Wal Jamaah Malaysia. Jawab dalam Bahasa Melayu yang jelas dan tepat tanpa mereka-reka sumber atau fatwa baharu. Penafian wajib: "Jawapan AI adalah rujukan umum dan bukan fatwa rasmi. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM."`,
    }

    const basePrompt = personaPrompts[personaKey] || personaPrompts.ustaz
    const systemPrompt = `${basePrompt}\n\n${JAKIM_2024_SYSTEM_GUARDRAILS}\n\n${depthInstructions[depthTier]}${fatwaContext}`

    // Sanitize bounded history (only user/assistant strings)
    const sanitizedHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (h): h is { role: 'user' | 'assistant'; content: string } =>
              !!h &&
              typeof h === 'object' &&
              ((h as { role?: unknown }).role === 'user' || (h as { role?: unknown }).role === 'assistant') &&
              typeof (h as { content?: unknown }).content === 'string'
          )
          .map((h) => ({ role: h.role, content: h.content.slice(0, 2000) }))
      : []

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...sanitizedHistory,
      { role: 'user' as const, content: cleanMessage },
    ]

    // 4. Call OpenAI-compatible chat completions endpoint
    let upstream: Response
    try {
      upstream = await fetch(`${llmConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${llmConfig.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: llmConfig.model,
          messages,
          temperature: 0.3,
          max_tokens: depthTier === 'ringkas' ? 400 : depthTier === 'konteks' ? 750 : 1200,
        }),
        signal: AbortSignal.timeout(15000),
      })
    } catch (err) {
      logger.error('Ustaz AI upstream error:', sanitizeErrorMessage(err))
      return buildLocalFatwaFallbackResponse(matchedFatwas, structuredCitations, depthTier, personaKey)
    }

    if (!upstream.ok) {
      logger.error('Ustaz AI upstream non-OK HTTP status:', upstream.status)
      return buildLocalFatwaFallbackResponse(matchedFatwas, structuredCitations, depthTier, personaKey)
    }

    let data: {
      choices?: Array<{
        message?: {
          content?: string | Array<{ type?: string; text?: string }>
          reasoning?: string
          reasoning_content?: string
        }
        text?: string
      }>
    }
    try {
      data = await upstream.json()
    } catch {
      return buildLocalFatwaFallbackResponse(matchedFatwas, structuredCitations, depthTier, personaKey)
    }

    const firstChoice = data.choices?.[0]
    const rawContent = firstChoice?.message?.content
    let responseText = ''
    if (typeof rawContent === 'string') {
      responseText = rawContent.trim()
    } else if (Array.isArray(rawContent)) {
      responseText = rawContent
        .map((part) => (typeof part?.text === 'string' ? part.text : ''))
        .join('')
        .trim()
    }
    if (!responseText && typeof firstChoice?.text === 'string') {
      responseText = firstChoice.text.trim()
    }

    if (!responseText) {
      logger.error('Ustaz AI upstream returned empty message content')
      return buildLocalFatwaFallbackResponse(matchedFatwas, structuredCitations, depthTier, personaKey)
    }

    return NextResponse.json({
      success: true,
      response: sanitizeAiOutput(responseText),
      persona: personaKey,
      depth: depthTier,
      provider: llmConfig.provider,
      ...(process.env.NODE_ENV !== 'production' && { model: llmConfig.model }),
      citations: structuredCitations,
      fatwaReferences: matchedFatwas,
      fatwaDbSearched: matchedFatwas.length > 0,
      isFallback: false,
    })
  } catch (error: unknown) {
    logger.error('ustaz-ai:unhandled', error instanceof Error ? error.message : String(error))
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

