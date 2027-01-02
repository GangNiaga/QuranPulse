import { beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { POST as ustazPost } from '../src/app/api/ustaz-ai/route'
import { POST as ttsPost } from '../src/app/api/tts/route'
import { POST as asrPost } from '../src/app/api/asr/route'
import { GET as sbBookmarksGet } from '../src/app/api/supabase/bookmarks/route'
import { GET as sbChatGet } from '../src/app/api/supabase/chat/route'
import { GET as sbIqraGet } from '../src/app/api/supabase/iqra/route'
import { GET as sbProfileGet } from '../src/app/api/supabase/profile/route'
import { GET as sbReadingGet } from '../src/app/api/supabase/reading/route'
import { GET as sbTasbihGet } from '../src/app/api/supabase/tasbih/route'
import { POST as sbXpPost } from '../src/app/api/supabase/xp/route'
import { SUPABASE_UNCONFIGURED_MESSAGE_MS } from '../src/lib/supabase/auth'
import { JAKIM_2024_SYSTEM_GUARDRAILS } from '../src/lib/jakim-content-policy'
import { resetRateLimitStore } from '../src/lib/rate-limit'

function makeJsonRequest(url: string, body: unknown, ip: string): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  })
}

describe('Fasa 1.3 — Ustaz AI 503 sanitization, ASWJ guardrails, SW & Privacy', () => {
  beforeEach(() => {
    resetRateLimitStore()
  })

  test('/api/ustaz-ai degrades cleanly when unconfigured (200 local-fatwa-db if matched, 503 if unmatched) without leaking env names', async () => {
    const prevOpenAI = process.env.OPENAI_API_KEY
    const prevGroq = process.env.GROQ_API_KEY
    delete process.env.OPENAI_API_KEY
    delete process.env.GROQ_API_KEY

    try {
      const matchedRes = await ustazPost(
        makeJsonRequest(
          'http://localhost:3001/api/ustaz-ai',
          { message: 'Apakah hukum wakaf harta intelek digital?' },
          '10.10.0.1'
        )
      )

      expect(matchedRes.status).toBe(200)
      const matchedData = await matchedRes.json()
      expect(matchedData.success).toBe(true)
      expect(matchedData.isFallback).toBe(true)
      expect(matchedData.provider).toBe('local-fatwa-db')
      expect(typeof matchedData.disclaimer).toBe('string')
      const matchedRaw = JSON.stringify(matchedData)
      expect(matchedRaw).not.toContain('OPENAI_API_KEY')
      expect(matchedRaw).not.toContain('GROQ_API_KEY')
      expect(Array.isArray(matchedData.officialLinks)).toBe(true)
      expect(matchedData.officialLinks.some((l: { url: string }) => l.url === 'https://e-smaf.islam.gov.my')).toBe(true)
      expect(matchedData.officialLinks.some((l: { url: string }) => l.url === 'https://muftiwp.gov.my')).toBe(true)
      expect(matchedData.officialLinks.some((l: { url: string }) => l.url === 'https://myhadith.islam.gov.my')).toBe(true)
      expect(matchedData.citations.length).toBeGreaterThanOrEqual(1)
      expect(matchedData.citations[0].sourceUrl).toMatch(/^https:\/\//)

      const res = await ustazPost(
        makeJsonRequest(
          'http://localhost:3001/api/ustaz-ai',
          { message: 'Apakah hukum solat jamak musafir?' },
          '10.10.0.9'
        )
      )

      expect(res.status).toBe(503)
      const data = await res.json()
      expect(data.success).toBe(false)
      expect(data.error).toBe(
        'Pembantu rujukan buat sementara waktu tidak tersedia. Sila semak pautan rasmi JAKIM atau Pejabat Mufti di bawah.'
      )
      expect(typeof data.disclaimer).toBe('string')
      const raw = JSON.stringify(data)
      expect(raw).not.toContain('OPENAI_API_KEY')
      expect(raw).not.toContain('GROQ_API_KEY')
      expect(Array.isArray(data.officialLinks)).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://e-smaf.islam.gov.my')).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://muftiwp.gov.my')).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://myhadith.islam.gov.my')).toBe(true)
    } finally {
      if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq
    }
  })

  test('/api/tts and /api/asr 503 responses never leak API key env variable names', async () => {
    const prevTts = process.env.TTS_API_KEY
    const prevOpenAI = process.env.OPENAI_API_KEY
    const prevGroq = process.env.GROQ_API_KEY
    delete process.env.TTS_API_KEY
    delete process.env.OPENAI_API_KEY
    delete process.env.GROQ_API_KEY

    try {
      const ttsRes = await ttsPost(
        makeJsonRequest('http://localhost:3001/api/tts', { text: 'Bismillah' }, '10.10.0.2')
      )
      expect(ttsRes.status).toBe(503)
      const ttsRaw = JSON.stringify(await ttsRes.json())
      expect(ttsRaw).not.toContain('TTS_API_KEY')
      expect(ttsRaw).not.toContain('OPENAI_API_KEY')

      const mp4Bytes = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20])
      const form = new FormData()
      form.append('file', new Blob([mp4Bytes], { type: 'audio/mp4' }), 'rec.m4a')
      const asrRes = await asrPost(
        new NextRequest('http://localhost:3001/api/asr', {
          method: 'POST',
          headers: { 'x-forwarded-for': '10.10.0.3' },
          body: form,
        })
      )
      expect(asrRes.status).toBe(503)
      const asrRaw = JSON.stringify(await asrRes.json())
      expect(asrRaw).not.toContain('GROQ_API_KEY')
    } finally {
      if (prevTts !== undefined) process.env.TTS_API_KEY = prevTts
      if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq
    }
  })

  test('JAKIM_2024_SYSTEM_GUARDRAILS enforces ASWJ Malaysia, protects Malaysian practices, forbids new fatwas', () => {
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain("Al-Asya'irah")
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Al-Maturidiyah')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain("Mazhab Al-Syafi'i")
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Doa Qunut Subuh')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Tahlil Arwah')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Talqin')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Yasin malam Jumaat')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('wirid berjemaah')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('https://e-smaf.islam.gov.my')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('https://muftiwp.gov.my')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('https://myhadith.islam.gov.my')
  })

  test('ServiceWorkerRegister checks document.readyState === "complete" before registering load listener', () => {
    const swSrc = readFileSync(
      join(process.cwd(), 'src/components/ServiceWorkerRegister.tsx'),
      'utf8'
    )
    expect(swSrc).toContain('document.readyState === "complete"')
    expect(swSrc).toContain('window.addEventListener("load", onLoad)')
    expect(swSrc).toContain('window.removeEventListener("load", onLoad)')
  })

  test('/privacy page contains independent disclaimer, GPS/mic/local-first explanations, and official HTTPS portals', () => {
    const privacySrc = readFileSync(join(process.cwd(), 'src/app/privacy/page.tsx'), 'utf8')
    expect(privacySrc).toContain('QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.')
    expect(privacySrc).toContain('GPS')
    expect(privacySrc).toContain('mikrofon')
    expect(privacySrc).toContain('https://www.e-solat.gov.my')
    expect(privacySrc).toContain('https://myhadith.islam.gov.my')
    expect(privacySrc).toContain('https://muftiwp.gov.my')
    expect(privacySrc).toContain('https://e-smaf.islam.gov.my')
    expect(privacySrc).toContain('https://www.islam.gov.my/ms/e-khutbah')
  })

  test('public/sw.js bumps CACHE_VERSION to v1.4.0 and uses Stale-While-Revalidate for /quran/*.json', () => {
    const sw = readFileSync(join(process.cwd(), 'public/sw.js'), 'utf8')
    expect(sw).toContain("const CACHE_VERSION = 'v1.4.0'")
    expect(sw).toContain('Stale-While-Revalidate')
    expect(sw).toContain('event.waitUntil(networkPromise)')
  })

  test('next.config.ts sets Content-Security-Policy header covering required Quran/JAKIM/Supabase/Font origins', () => {
    const cfg = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8')
    expect(cfg).toContain("key: 'Content-Security-Policy'")
    expect(cfg).toContain('cdn.islamic.network')
    expect(cfg).toContain('everyayah.com')
    expect(cfg).toContain('verses.quran.com')
    expect(cfg).toContain('audio.qurancdn.com')
    expect(cfg).toContain('api.alquran.cloud')
    expect(cfg).toContain('api.waktusolat.app')
    expect(cfg).toContain('www.e-solat.gov.my')
    expect(cfg).toContain('https://*.supabase.co')
    expect(cfg).toContain('fonts.googleapis.com')
    expect(cfg).toContain('fonts.gstatic.com')
  })

  test('all 7 /api/supabase/* routes return sanitized 503 without leaking NEXT_PUBLIC_SUPABASE_* env names', async () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    try {
      const checks: Array<{ name: string; res: Response }> = [
        {
          name: 'bookmarks',
          res: await sbBookmarksGet(
            new NextRequest('http://localhost:3001/api/supabase/bookmarks', {
              headers: { 'x-forwarded-for': '10.99.0.1' },
            })
          ),
        },
        {
          name: 'chat',
          res: await sbChatGet(
            new NextRequest('http://localhost:3001/api/supabase/chat', {
              headers: { 'x-forwarded-for': '10.99.0.2' },
            })
          ),
        },
        {
          name: 'iqra',
          res: await sbIqraGet(
            new NextRequest('http://localhost:3001/api/supabase/iqra', {
              headers: { 'x-forwarded-for': '10.99.0.3' },
            })
          ),
        },
        {
          name: 'profile',
          res: await sbProfileGet(
            new NextRequest('http://localhost:3001/api/supabase/profile', {
              headers: { 'x-forwarded-for': '10.99.0.4' },
            })
          ),
        },
        {
          name: 'reading',
          res: await sbReadingGet(
            new NextRequest('http://localhost:3001/api/supabase/reading', {
              headers: { 'x-forwarded-for': '10.99.0.5' },
            })
          ),
        },
        {
          name: 'tasbih',
          res: await sbTasbihGet(
            new NextRequest('http://localhost:3001/api/supabase/tasbih', {
              headers: { 'x-forwarded-for': '10.99.0.6' },
            })
          ),
        },
        {
          name: 'xp',
          res: await sbXpPost(
            makeJsonRequest('http://localhost:3001/api/supabase/xp', { amount: 10, source: 'test' }, '10.99.0.7')
          ),
        },
      ]

      for (const item of checks) {
        expect(item.res.status).toBe(503)
        const json = await item.res.json()
        expect(json.success).toBe(false)
        expect(json.error).toBe(SUPABASE_UNCONFIGURED_MESSAGE_MS)
        const serialized = JSON.stringify(json)
        expect(serialized).not.toContain('NEXT_PUBLIC_SUPABASE_URL')
        expect(serialized).not.toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY')
      }
    } finally {
      if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
      if (prevKey !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey
    }
  })

  test('/api/ustaz-ai falls back cleanly to fatwa-db.json (200) or clean 503 when upstream LLM returns empty content', async () => {
    const prevGroq = process.env.GROQ_API_KEY
    const prevOpenAI = process.env.OPENAI_API_KEY
    const originalFetch = globalThis.fetch
    delete process.env.OPENAI_API_KEY
    process.env.GROQ_API_KEY = 'test-dummy-key'

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch

    try {
      // Case 1: matched fatwa-db.json entry -> returns helpful 200 local fallback with official sourceUrl
      const matchedRes = await ustazPost(
        makeJsonRequest(
          'http://localhost:3001/api/ustaz-ai',
          { message: 'Apakah hukum wakaf harta intelek digital?' },
          '10.99.1.1'
        )
      )
      expect(matchedRes.status).toBe(200)
      const matchedJson = await matchedRes.json()
      expect(matchedJson.success).toBe(true)
      expect(matchedJson.isFallback).toBe(true)
      expect(matchedJson.provider).toBe('local-fatwa-db')
      expect(matchedJson.response).toContain('https://www.muftiwp.gov.my/')

      // Case 2: unmatched topic -> returns clean 503 (never raw 502) with official links and zero env leak
      const unmatchedRes = await ustazPost(
        makeJsonRequest(
          'http://localhost:3001/api/ustaz-ai',
          { message: 'Apakah hukum solat jamak musafir?' },
          '10.99.1.2'
        )
      )
      expect(unmatchedRes.status).toBe(503)
      const unmatchedJson = await unmatchedRes.json()
      expect(unmatchedJson.success).toBe(false)
      expect(unmatchedJson.error).toBe(
        'Pembantu rujukan buat sementara waktu tidak tersedia. Sila semak pautan rasmi JAKIM atau Pejabat Mufti di bawah.'
      )
      expect(JSON.stringify(unmatchedJson)).not.toContain('GROQ_API_KEY')
      expect(JSON.stringify(unmatchedJson)).not.toContain('OPENAI_API_KEY')
    } finally {
      globalThis.fetch = originalFetch
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq
      else delete process.env.GROQ_API_KEY
      if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI
    }
  })
})
