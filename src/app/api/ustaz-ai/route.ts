import { NextRequest, NextResponse } from 'next/server'
import { searchFatwaDB, formatFatwaContext, type FatwaItem } from '@/lib/fatwa-db'
import { logger } from '@/lib/logger'
import { getRateLimitResponse } from '@/lib/api-auth'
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
}

function resolveLLMConfig(): { apiKey: string; baseUrl: string; model: string; provider: string } | null {
  if (process.env.OPENAI_API_KEY) {
    return {
      apiKey: process.env.OPENAI_API_KEY,
      baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      provider: 'openai-compatible',
    }
  }
  if (process.env.GROQ_API_KEY) {
    return {
      apiKey: process.env.GROQ_API_KEY,
      baseUrl: 'https://api.groq.com/openai/v1',
      model: process.env.LLM_MODEL || 'openai/gpt-oss-20b',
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
  }))
}

export async function POST(req: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(req, 15, 60000)
  if (rateLimitResponse) return rateLimitResponse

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
    const matchedFatwas: FatwaItem[] =
      enableFatwaDB !== false ? searchFatwaDB(cleanMessage, 3) : []
    const fatwaContext = matchedFatwas.length > 0 ? formatFatwaContext(matchedFatwas) : ''
    const structuredCitations = toStructuredCitations(matchedFatwas)

    // 2. Check configured LLM provider honestly
    const llmConfig = resolveLLMConfig()
    if (!llmConfig) {
      return NextResponse.json(
        {
          success: false,
          error: 'Perkhidmatan Ustaz AI belum dikonfigurasi (OPENAI_API_KEY atau GROQ_API_KEY tiada).',
          isFallback: true,
          depth: depthTier,
          citations: structuredCitations,
          fatwaReferences: matchedFatwas,
          referenceNote:
            matchedFatwas.length > 0
              ? 'Rujukan tempatan dari pangkalan data e-Fatwa sampel disertakan (belum dijana oleh LLM).'
              : 'Tiada rujukan e-Fatwa tempatan yang sepadan dengan pertanyaan ini.',
        },
        { status: 503 }
      )
    }

    // 3. Build proper system prompt (role: 'system')
    const personaKey = typeof persona === 'string' ? persona : 'ustaz'
    const personaPrompts: Record<string, string> = {
      ustaz: `Kamu adalah Ustaz Azhar, seorang pembantu rujukan Islam Malaysia berasaskan fiqh mazhab Syafie. Jawab dalam Bahasa Melayu yang sopan, merujuk Al-Quran, Hadis, dan rujukan yang dibekalkan sahaja. Jangan mereka-reka nombor fatwa atau petikan rasmi yang tiada dalam konteks. Disclaimer wajib: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
      ustazah: `Kamu adalah Ustazah Aishah, pendidik Islam Malaysia berfokus kepada akidah, akhlak, dan pendidikan Islam. Jawab dengan lembut dalam Bahasa Melayu. Jangan mereka-reka fatwa rasmi yang tiada dalam konteks. Disclaimer wajib: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
      'ustaz-zak': `Kamu adalah Ustaz Zak, penyelidik sejarah Islam dan sirah Nabi Muhammad SAW. Jawab dalam Bahasa Melayu yang jelas dan tepat. Jangan mereka-reka sumber atau fatwa yang tiada dalam konteks. Disclaimer wajib: "Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."`,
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
        }),
        signal: AbortSignal.timeout(30000),
      })
    } catch (err) {
      logger.error('Ustaz AI upstream error:', err instanceof Error ? err.message : String(err))
      return NextResponse.json(
        {
          success: false,
          error: 'Gagal menghubungi pelayan LLM.',
          isFallback: true,
          depth: depthTier,
          citations: structuredCitations,
          fatwaReferences: matchedFatwas,
        },
        { status: 502 }
      )
    }

    if (!upstream.ok) {
      return NextResponse.json(
        {
          success: false,
          error: `Pelayan LLM mengembalikan ralat HTTP ${upstream.status}.`,
          isFallback: true,
          depth: depthTier,
          citations: structuredCitations,
          fatwaReferences: matchedFatwas,
        },
        { status: 502 }
      )
    }

    let data: { choices?: Array<{ message?: { content?: string } }> }
    try {
      data = await upstream.json()
    } catch {
      return NextResponse.json(
        { success: false, error: 'Respons LLM bukan JSON sah.', isFallback: true },
        { status: 502 }
      )
    }

    const responseText = data.choices?.[0]?.message?.content?.trim() || ''
    if (!responseText) {
      return NextResponse.json(
        { success: false, error: 'LLM tidak mengembalikan teks jawapan.', isFallback: true },
        { status: 502 }
      )
    }

    return NextResponse.json({
      success: true,
      response: responseText,
      persona: personaKey,
      depth: depthTier,
      provider: llmConfig.provider,
      model: llmConfig.model,
      citations: structuredCitations,
      fatwaReferences: matchedFatwas,
      fatwaDbSearched: matchedFatwas.length > 0,
      isFallback: false,
    })
  } catch (error) {
    logger.error('Ustaz AI API Error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Ralat dalaman Ustaz AI.',
        isFallback: true,
      },
      { status: 500 }
    )
  }
}
