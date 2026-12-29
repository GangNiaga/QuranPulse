import { beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { POST as ustazPost } from '../src/app/api/ustaz-ai/route'
import { POST as ttsPost } from '../src/app/api/tts/route'
import { POST as asrPost } from '../src/app/api/asr/route'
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

  test('/api/ustaz-ai 503 response never leaks env variable names and provides friendly Malay message', async () => {
    const prevOpenAI = process.env.OPENAI_API_KEY
    const prevGroq = process.env.GROQ_API_KEY
    delete process.env.OPENAI_API_KEY
    delete process.env.GROQ_API_KEY

    try {
      const res = await ustazPost(
        makeJsonRequest(
          'http://localhost:3001/api/ustaz-ai',
          { message: 'Apakah hukum wakaf harta intelek digital?' },
          '10.10.0.1'
        )
      )

      expect(res.status).toBe(503)
      const data = await res.json()
      expect(data.success).toBe(false)
      expect(data.error).toBe(
        'Pembantu rujukan buat sementara waktu tidak tersedia. Sila semak pautan rasmi JAKIM atau Pejabat Mufti di bawah.'
      )
      const raw = JSON.stringify(data)
      expect(raw).not.toContain('OPENAI_API_KEY')
      expect(raw).not.toContain('GROQ_API_KEY')
      expect(Array.isArray(data.officialLinks)).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://e-smaf.islam.gov.my')).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://muftiwp.gov.my')).toBe(true)
      expect(data.officialLinks.some((l: { url: string }) => l.url === 'https://myhadith.islam.gov.my')).toBe(true)
      expect(data.citations.length).toBeGreaterThanOrEqual(1)
      expect(data.citations[0].sourceUrl).toMatch(/^https:\/\//)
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
})
