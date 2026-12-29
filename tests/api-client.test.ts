import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import {
  API_BASE_URL,
  DEFAULT_PRODUCTION_API_BASE_URL,
  apiFetch,
  apiUrl,
  isMobileStaticTarget,
} from '../src/lib/api-client'

describe('api-client (Capacitor / Static Mobile API_BASE_URL resolution)', () => {
  const originalTarget = process.env.NEXT_PUBLIC_BUILD_TARGET
  const originalBase = process.env.NEXT_PUBLIC_API_BASE_URL

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_BUILD_TARGET
    delete process.env.NEXT_PUBLIC_API_BASE_URL
  })

  afterEach(() => {
    if (originalTarget !== undefined) process.env.NEXT_PUBLIC_BUILD_TARGET = originalTarget
    else delete process.env.NEXT_PUBLIC_BUILD_TARGET
    if (originalBase !== undefined) process.env.NEXT_PUBLIC_API_BASE_URL = originalBase
    else delete process.env.NEXT_PUBLIC_API_BASE_URL
  })

  test('exports HTTPS canonical default API_BASE_URL', () => {
    expect(DEFAULT_PRODUCTION_API_BASE_URL).toBe('https://quranpulse.gangniaga.my')
    expect(API_BASE_URL.startsWith('https://')).toBe(true)
  })

  test('returns relative /api/* paths on web SSR/Vercel (non-mobile target)', () => {
    expect(isMobileStaticTarget()).toBe(false)
    expect(apiUrl('/api/jakim/solat?zone=WLY01')).toBe('/api/jakim/solat?zone=WLY01')
    expect(apiUrl('api/quran/search?q=rahman')).toBe('/api/quran/search?q=rahman')
  })

  test('prefixes default production HTTPS origin when NEXT_PUBLIC_BUILD_TARGET=mobile', () => {
    process.env.NEXT_PUBLIC_BUILD_TARGET = 'mobile'
    expect(isMobileStaticTarget()).toBe(true)
    expect(apiUrl('/api/asr')).toBe('https://quranpulse.gangniaga.my/api/asr')
    expect(apiUrl('api/quran/surah?number=1')).toBe('https://quranpulse.gangniaga.my/api/quran/surah?number=1')
  })

  test('respects custom NEXT_PUBLIC_API_BASE_URL and strips trailing slashes', () => {
    process.env.NEXT_PUBLIC_BUILD_TARGET = 'mobile'
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.my///'
    expect(apiUrl('/api/ustaz-ai')).toBe('https://api.example.my/api/ustaz-ai')
  })

  test('never double-prefixes already-absolute https:// or http:// URLs', () => {
    process.env.NEXT_PUBLIC_BUILD_TARGET = 'mobile'
    expect(apiUrl('https://quranpulse.gangniaga.my/api/tts')).toBe('https://quranpulse.gangniaga.my/api/tts')
    expect(apiUrl('http://localhost:3001/api/jakim/zones')).toBe('http://localhost:3001/api/jakim/zones')
  })

  test('apiFetch passes resolved URL to global fetch', async () => {
    process.env.NEXT_PUBLIC_BUILD_TARGET = 'mobile'
    const originalFetch = globalThis.fetch
    let capturedUrl = ''
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      capturedUrl = String(input)
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }) as typeof fetch

    try {
      const res = await apiFetch('/api/jakim/zones')
      expect(res.ok).toBe(true)
      expect(capturedUrl).toBe('https://quranpulse.gangniaga.my/api/jakim/zones')
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  test('capacitor.config.json uses conflict-free appName "QuranPulse Malaysia"', () => {
    const raw = readFileSync(path.join(process.cwd(), 'capacitor.config.json'), 'utf8')
    const cfg = JSON.parse(raw) as { appName?: string; webDir?: string }
    expect(cfg.appName).toBe('QuranPulse Malaysia')
    expect(cfg.webDir).toBe('out')
  })

  test('zero unguarded relative fetch("/api/...") calls remain in client src/', () => {
    const srcRoot = path.join(process.cwd(), 'src')
    const rawFetchHits: string[] = []
    const rawFetchPattern = /\bfetch\s*\(\s*['"`]\/api\//

    function walk(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (full === path.join(srcRoot, 'app', 'api')) continue
          walk(full)
        } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
          const content = readFileSync(full, 'utf8')
          if (!rawFetchPattern.test(content)) continue
          const lines = content.split(/\r?\n/)
          lines.forEach((line, idx) => {
            if (rawFetchPattern.test(line)) {
              rawFetchHits.push(`${path.relative(process.cwd(), full)}:${idx + 1}: ${line.trim()}`)
            }
          })
        }
      }
    }

    walk(srcRoot)
    expect(rawFetchHits).toEqual([])
  }, 15000)
})
