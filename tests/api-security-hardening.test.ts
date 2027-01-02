import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { NextRequest } from 'next/server'
import { resolveSafeStaticPath } from '../mini-services/quranpulse/index'
import { POST as ustazPost } from '../src/app/api/ustaz-ai/route'
import { GET as zonesGet } from '../src/app/api/jakim/zones/route'
import { GET as solatGet } from '../src/app/api/jakim/solat/route'
import { GET as tafsirGet } from '../src/app/api/quran/tafsir/route'
import { GET as juzGet } from '../src/app/api/quran/juz/route'
import { jakimService } from '../src/lib/jakim-service'
import { resetRateLimitStore } from '../src/lib/rate-limit'
import {
  MALAYSIA_AI_DISCLAIMER,
  MALAYSIA_HIJRI_DISCLAIMER,
  QF_ATTRIBUTION_TEXT,
} from '../src/lib/malaysia-compliance'

const originalFetch = globalThis.fetch

function makeStreamRequestWithoutContentLength(url: string, bodyText: string, ip: string): NextRequest {
  const bytes = new TextEncoder().encode(bodyText)
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })
  return new NextRequest(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: stream,
  })
}

beforeEach(() => {
  resetRateLimitStore()
  jakimService.clearCache()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  resetRateLimitStore()
  jakimService.clearCache()
})

describe('mini-services path traversal defense', () => {
  const distDir = path.resolve('G:/PROJECT-8/QuranPulseBeta7/dist')

  test('allows valid static routes inside DIST_DIR', () => {
    expect(resolveSafeStaticPath(distDir, '/')).toBe(path.resolve(distDir, 'index.html'))
    expect(resolveSafeStaticPath(distDir, '/assets/app.js')).toBe(
      path.resolve(distDir, 'assets', 'app.js')
    )
  })

  test('blocks traversal, encoded traversal, null bytes, backslashes, and sibling prefix escapes', () => {
    expect(resolveSafeStaticPath(distDir, '/../../etc/passwd')).toBeNull()
    expect(resolveSafeStaticPath(distDir, '/%2e%2e/%2e%2e/secret.txt')).toBeNull()
    expect(resolveSafeStaticPath(distDir, '/..\\..\\Windows\\win.ini')).toBeNull()
    expect(resolveSafeStaticPath(distDir, '/../dist-evil/secret.txt')).toBeNull()
    expect(resolveSafeStaticPath(distDir, '/index.html\0.png')).toBeNull()
    expect(resolveSafeStaticPath(distDir, '/%E0%A4%A')).toBeNull()
  })
})

describe('ASR Makhraj Al-Halq regex hardening', () => {
  test('uses Arabic kha (خ) instead of unintended Latin k/h', () => {
    const asrSrc = readFileSync(path.join(process.cwd(), 'src/app/api/asr/route.ts'), 'utf8')
    expect(asrSrc).toContain('/[ءهعحغخ]/')
    expect(asrSrc).not.toContain('/[ءهعحغkh]/')

    const halqRegex = /[ءهعحغخ]/
    for (const ch of ['ء', 'ه', 'ع', 'ح', 'غ', 'خ']) {
      expect(halqRegex.test(ch)).toBe(true)
    }
    expect(halqRegex.test('kh')).toBe(false)
    expect(halqRegex.test('hello')).toBe(false)
    expect(halqRegex.test('kitab')).toBe(false)
  })
})

describe('Safe error handling (no raw error.message leaks)', () => {
  test('/api/jakim/zones returns generic Malay error on internal throw', async () => {
    const origMethod = jakimService.fetchZonesWithMeta.bind(jakimService)
    jakimService.fetchZonesWithMeta = async () => {
      throw new Error('SECRET_INTERNAL_STACK_TRACE_XYZ')
    }
    try {
      const res = await zonesGet(
        new NextRequest('http://localhost:3001/api/jakim/zones', {
          headers: { 'x-forwarded-for': '10.20.0.1' },
        })
      )
      expect(res.status).toBe(500)
      const json = await res.json()
      expect(json.success).toBe(false)
      expect(JSON.stringify(json)).not.toContain('SECRET_INTERNAL_STACK_TRACE_XYZ')
    } finally {
      jakimService.fetchZonesWithMeta = origMethod
    }
  })

  test('/api/supabase/xp source never leaks raw error.message or logError.message', () => {
    const xpSrc = readFileSync(
      path.join(process.cwd(), 'src/app/api/supabase/xp/route.ts'),
      'utf8'
    )
    expect(xpSrc).not.toContain('error: error.message')
    expect(xpSrc).not.toContain('error: fetchError?.message')
    expect(xpSrc).not.toContain('logWarning: logError.message')
    expect(xpSrc).not.toContain('error: message')
  })
})

describe('/api/ustaz-ai body limit, model env split, fallback & compliance prompt', () => {
  test('rejects streamed >1MB JSON payload without Content-Length header with HTTP 413', async () => {
    const hugeBody = JSON.stringify({ message: 'a'.repeat(1_050_000) })
    const req = makeStreamRequestWithoutContentLength(
      'http://localhost:3001/api/ustaz-ai',
      hugeBody,
      '10.20.1.1'
    )
    const res = await ustazPost(req)
    expect(res.status).toBe(413)
    const json = await res.json()
    expect(json.success).toBe(false)
    expect(json.disclaimer).toBe(MALAYSIA_AI_DISCLAIMER)
  })

  test('separates OPENAI_MODEL and GROQ_MODEL with LLM_MODEL fallback via outgoing payload', async () => {
    const saved = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      OPENAI_MODEL: process.env.OPENAI_MODEL,
      GROQ_API_KEY: process.env.GROQ_API_KEY,
      GROQ_MODEL: process.env.GROQ_MODEL,
      LLM_MODEL: process.env.LLM_MODEL,
    }

    const capturedModels: string[] = []
    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { model?: string }
      capturedModels.push(String(body.model ?? ''))
      return new Response(
        JSON.stringify({ choices: [{ message: { content: 'Jawapan ringkas ASWJ.' } }] }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as unknown as typeof fetch

    try {
      delete process.env.OPENAI_API_KEY
      delete process.env.OPENAI_MODEL
      delete process.env.GROQ_API_KEY
      delete process.env.GROQ_MODEL
      process.env.LLM_MODEL = 'legacy-shared-model'

      process.env.GROQ_API_KEY = 'dummy-groq'
      await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.10' },
          body: JSON.stringify({ message: 'Salam', enableFatwaDB: false }),
        })
      )

      process.env.GROQ_MODEL = 'custom-groq-model'
      await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.11' },
          body: JSON.stringify({ message: 'Salam', enableFatwaDB: false }),
        })
      )

      process.env.OPENAI_API_KEY = 'dummy-openai'
      await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.12' },
          body: JSON.stringify({ message: 'Salam', enableFatwaDB: false }),
        })
      )

      process.env.OPENAI_MODEL = 'custom-openai-model'
      await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.13' },
          body: JSON.stringify({ message: 'Salam', enableFatwaDB: false }),
        })
      )

      expect(capturedModels).toEqual([
        'legacy-shared-model',
        'custom-groq-model',
        'legacy-shared-model',
        'custom-openai-model',
      ])
    } finally {
      for (const [k, v] of Object.entries(saved)) {
        if (v !== undefined) process.env[k] = v
        else delete process.env[k]
      }
    }
  })

  test('system prompt sent upstream enforces ASWJ, Syafi\'i, Al-Ghazali/Al-Junaid, MKI Ke-74/Ke-24', async () => {
    const prevGroq = process.env.GROQ_API_KEY
    const prevOpenAI = process.env.OPENAI_API_KEY
    delete process.env.OPENAI_API_KEY
    process.env.GROQ_API_KEY = 'dummy-groq'

    let capturedSystem = ''
    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        messages?: Array<{ role?: string; content?: string }>
      }
      capturedSystem = body.messages?.[0]?.content ?? ''
      return new Response(
        JSON.stringify({ choices: [{ message: { content: 'Jawapan ringkas ASWJ.' } }] }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as unknown as typeof fetch

    try {
      const res = await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.14' },
          body: JSON.stringify({ message: 'Terangkan asas ASWJ', enableFatwaDB: false }),
        })
      )
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.disclaimer).toBe(MALAYSIA_AI_DISCLAIMER)
      expect(capturedSystem).toContain("Al-Asya'irah")
      expect(capturedSystem).toContain('Al-Maturidiyah')
      expect(capturedSystem).toContain("Mazhab Al-Syafi'i")
      expect(capturedSystem).toContain('Imam Al-Ghazali')
      expect(capturedSystem).toContain('Imam Al-Junaid')
      expect(capturedSystem).toContain('MKI Kali Ke-74')
      expect(capturedSystem).toContain('MKI Kali Ke-24')
      expect(capturedSystem).toContain('DILARANG mereka-reka nombor fatwa')
    } finally {
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq
      else delete process.env.GROQ_API_KEY
      if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI
    }
  })

  test('returns HTTP 200 local-fatwa-db fallback with disclaimer when llmConfig is null and fatwa matches', async () => {
    const prevOpenAI = process.env.OPENAI_API_KEY
    const prevGroq = process.env.GROQ_API_KEY
    delete process.env.OPENAI_API_KEY
    delete process.env.GROQ_API_KEY

    try {
      const matchedRes = await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.2' },
          body: JSON.stringify({ message: 'Apakah hukum wakaf harta intelek digital?' }),
        })
      )
      expect(matchedRes.status).toBe(200)
      const matchedJson = await matchedRes.json()
      expect(matchedJson.success).toBe(true)
      expect(matchedJson.provider).toBe('local-fatwa-db')
      expect(matchedJson.isFallback).toBe(true)
      expect(matchedJson.disclaimer).toBe(MALAYSIA_AI_DISCLAIMER)

      const unmatchedRes = await ustazPost(
        new NextRequest('http://localhost:3001/api/ustaz-ai', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.20.1.3' },
          body: JSON.stringify({ message: 'Apakah hukum solat jamak musafir?' }),
        })
      )
      expect(unmatchedRes.status).toBe(503)
      const unmatchedJson = await unmatchedRes.json()
      expect(unmatchedJson.success).toBe(false)
      expect(unmatchedJson.disclaimer).toBe(MALAYSIA_AI_DISCLAIMER)
    } finally {
      if (prevOpenAI !== undefined) process.env.OPENAI_API_KEY = prevOpenAI
      if (prevGroq !== undefined) process.env.GROQ_API_KEY = prevGroq
    }
  })
})

describe('/api/quran/tafsir allowlist & QF OAuth2 fallback', () => {
  test('rejects unknown or malformed tafsirId with HTTP 400', async () => {
    const unknownRes = await tafsirGet(
      new NextRequest('http://localhost:3001/api/quran/tafsir?surah=1&ayah=1&tafsirId=99999', {
        headers: { 'x-forwarded-for': '10.20.2.1' },
      })
    )
    expect(unknownRes.status).toBe(400)
    const unknownJson = await unknownRes.json()
    expect(unknownJson.success).toBe(false)
    expect(Array.isArray(unknownJson.allowedTafsirIds)).toBe(true)

    const badRes = await tafsirGet(
      new NextRequest('http://localhost:3001/api/quran/tafsir?surah=1&ayah=1&tafsirId=169abc', {
        headers: { 'x-forwarded-for': '10.20.2.2' },
      })
    )
    expect(badRes.status).toBe(400)
  })

  test('falls back honestly to ar.muyassar with metadata when QF credentials are unset', async () => {
    const prevId = process.env.QF_CLIENT_ID
    const prevSecret = process.env.QF_CLIENT_SECRET
    delete process.env.QF_CLIENT_ID
    delete process.env.QF_CLIENT_SECRET

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ code: 200, data: { text: 'تفسير تجريبي' } }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as unknown as typeof fetch

    try {
      const res = await tafsirGet(
        new NextRequest('http://localhost:3001/api/quran/tafsir?surah=1&ayah=1&tafsirId=169', {
          headers: { 'x-forwarded-for': '10.20.2.3' },
        })
      )
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.success).toBe(true)
      expect(json.noMalayTafsirInUpstream).toBe(true)
      expect(json.attribution).toBe(QF_ATTRIBUTION_TEXT)
    } finally {
      if (prevId !== undefined) process.env.QF_CLIENT_ID = prevId
      if (prevSecret !== undefined) process.env.QF_CLIENT_SECRET = prevSecret
    }
  })

  test('fetches allowlisted tafsir via QF OAuth2 without leaking secret or token', async () => {
    const prevId = process.env.QF_CLIENT_ID
    const prevSecret = process.env.QF_CLIENT_SECRET
    process.env.QF_CLIENT_ID = 'qf-test-client'
    process.env.QF_CLIENT_SECRET = 'qf-super-secret'

    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('oauth2/token')) {
        return new Response(JSON.stringify({ access_token: 'qf-tok-hidden', expires_in: 3600 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(
        JSON.stringify({
          tafsir: {
            text: '<p>Tafsir Jalalayn sample</p>',
            resource_name: 'Tafsir al-Jalalayn',
            language_name: 'arabic',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as unknown as typeof fetch

    try {
      const res = await tafsirGet(
        new NextRequest('http://localhost:3001/api/quran/tafsir?surah=1&ayah=2&tafsirId=926', {
          headers: { 'x-forwarded-for': '10.20.2.4' },
        })
      )
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.success).toBe(true)
      expect(json.source).toBe('quran-foundation-v4')
      expect(json.noMalayTafsirInUpstream).toBe(true)
      expect(json.attribution).toBe(QF_ATTRIBUTION_TEXT)
      const raw = JSON.stringify(json)
      expect(raw).not.toContain('qf-super-secret')
      expect(raw).not.toContain('qf-tok-hidden')
    } finally {
      if (prevId !== undefined) process.env.QF_CLIENT_ID = prevId
      else delete process.env.QF_CLIENT_ID
      if (prevSecret !== undefined) process.env.QF_CLIENT_SECRET = prevSecret
      else delete process.env.QF_CLIENT_SECRET
    }
  })
})

describe('/api/quran/juz bounds & attribution', () => {
  test('returns 30 unique juz with attribution and rejects out-of-range numbers', async () => {
    const listRes = await juzGet(
      new NextRequest('http://localhost:3001/api/quran/juz', {
        headers: { 'x-forwarded-for': '10.20.3.1' },
      })
    )
    expect(listRes.status).toBe(200)
    const listJson = await listRes.json()
    expect(listJson.success).toBe(true)
    expect(listJson.totalJuz).toBe(30)
    expect(listJson.data).toHaveLength(30)
    expect(listJson.attribution).toBe(QF_ATTRIBUTION_TEXT)

    for (const bad of ['0', '31', '1abc']) {
      const res = await juzGet(
        new NextRequest(`http://localhost:3001/api/quran/juz?number=${bad}`, {
          headers: { 'x-forwarded-for': `10.20.3.${bad.length + 2}` },
        })
      )
      expect(res.status).toBe(400)
    }
  })
})

describe('/api/jakim/solat deprecated zones, period & bearing stripping', () => {
  test('rejects KTN03 and PNG02 with valid zone suggestions', async () => {
    const ktnRes = await solatGet(
      new NextRequest('http://localhost:3001/api/jakim/solat?zone=KTN03', {
        headers: { 'x-forwarded-for': '10.20.4.1' },
      })
    )
    expect(ktnRes.status).toBe(400)
    const ktnJson = await ktnRes.json()
    expect(ktnJson.deprecatedZone).toBe(true)
    expect(ktnJson.suggestedZones).toEqual(['KTN01', 'KTN02'])
    expect(ktnJson.hijriDisclaimer).toBe(MALAYSIA_HIJRI_DISCLAIMER)

    const pngRes = await solatGet(
      new NextRequest('http://localhost:3001/api/jakim/solat?zone=PNG02', {
        headers: { 'x-forwarded-for': '10.20.4.2' },
      })
    )
    expect(pngRes.status).toBe(400)
    const pngJson = await pngRes.json()
    expect(pngJson.deprecatedZone).toBe(true)
    expect(pngJson.suggestedZones).toEqual(['PNG01'])
  })

  test('validates period and strips broken upstream bearing on period=year', async () => {
    const badPeriod = await solatGet(
      new NextRequest('http://localhost:3001/api/jakim/solat?zone=WLY01&period=decade', {
        headers: { 'x-forwarded-for': '10.20.4.3' },
      })
    )
    expect(badPeriod.status).toBe(400)

    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('/zones')) {
        return new Response(
          JSON.stringify([
            { jakimCode: 'WLY01', negeri: 'Wilayah Persekutuan', daerah: 'Kuala Lumpur, Putrajaya' },
          ]),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          status: 'OK!',
          bearing: '219',
          prayerTime: [
            {
              hijri: '1448-07-23',
              date: '02-Jan-2027',
              fajr: '06:05:00',
              bearing: '219',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as unknown as typeof fetch

    const yearRes = await solatGet(
      new NextRequest('http://localhost:3001/api/jakim/solat?zone=WLY01&period=year', {
        headers: { 'x-forwarded-for': '10.20.4.4' },
      })
    )
    expect(yearRes.status).toBe(200)
    const yearJson = await yearRes.json()
    expect(yearJson.success).toBe(true)
    expect(yearJson.period).toBe('year')
    expect(yearJson.hijriDisclaimer).toBe(MALAYSIA_HIJRI_DISCLAIMER)
    expect(yearJson.data[0].bearing).toBeUndefined()
    expect(yearJson.bearing).toBeUndefined()
  })
})

describe('Static security & schema hardening checks', () => {
  test('.env.example uses safe placeholders and documents optional AI/QF vars', () => {
    const envExample = readFileSync(path.join(process.cwd(), '.env.example'), 'utf8')
    expect(envExample).toContain('https://your-project.supabase.co')
    expect(envExample).toContain('your-supabase-publishable-key')
    expect(envExample).not.toContain('sb_publishable_')
    expect(envExample).toContain('QF_CLIENT_ID')
    expect(envExample).toContain('QF_CLIENT_SECRET')
    expect(envExample).toContain('GROQ_MODEL')
    expect(envExample).toContain('OPENAI_MODEL')
  })

  test('android/app/build.gradle matches package.json versionName', () => {
    const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
      version: string
    }
    const gradle = readFileSync(path.join(process.cwd(), 'android/app/build.gradle'), 'utf8')
    expect(gradle).toContain(`versionName "${pkg.version}"`)
  })

  test('supabase/schema.sql consolidates 0021 hardening and 0023 defines all 6 PART2 tables with RLS', () => {
    const schema = readFileSync(path.join(process.cwd(), 'supabase/schema.sql'), 'utf8')
    expect(schema).toContain('GRANT INSERT (user_id, username, font_size) ON public.profiles TO authenticated')
    expect(schema).toContain('GRANT UPDATE (username, font_size) ON public.profiles TO authenticated')
    expect(schema).toContain('CREATE OR REPLACE FUNCTION public.add_xp(')
    expect(schema).toContain('SET search_path = public, pg_temp')

    const migration = readFileSync(
      path.join(process.cwd(), 'supabase/migrations/0023_part2_features.sql'),
      'utf8'
    )
    for (const table of [
      'srs_records',
      'halaqah_circles',
      'halaqah_claims',
      'arwah_entries',
      'qadha_logs',
      'kuliah_notes',
    ]) {
      expect(migration).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`)
      expect(migration).toContain(`idx_${table}_user_id`)
    }
    expect(migration).toContain('ENABLE ROW LEVEL SECURITY')
    expect(migration).toContain('auth.uid() = user_id')
  })
})
