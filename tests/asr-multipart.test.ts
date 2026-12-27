import { beforeEach, describe, expect, test } from 'bun:test'
import { NextRequest } from 'next/server'
import { POST } from '../src/app/api/asr/route'
import { resetRateLimitStore } from '../src/lib/rate-limit'

function makeRequest(init: RequestInit, ip = '10.0.0.1'): NextRequest {
  const headers = new Headers(init.headers)
  headers.set('x-forwarded-for', ip)
  return new NextRequest('http://localhost:3001/api/asr', {
    method: 'POST',
    ...init,
    headers,
  })
}

describe('/api/asr multipart & payload limit guards', () => {
  beforeEach(() => {
    resetRateLimitStore()
  })

  test('rejects multipart upload larger than 3.5 MiB with HTTP 413', async () => {
    const oversized = new Uint8Array(Math.floor(3.5 * 1024 * 1024) + 16)
    const form = new FormData()
    form.append('file', new Blob([oversized], { type: 'audio/mp4' }), 'rec.m4a')

    const res = await POST(makeRequest({ body: form }, '10.0.0.2'))
    expect(res.status).toBe(413)
  })

  test('rejects base64 JSON payload above 4.2 MB cap with HTTP 413', async () => {
    const tooLargeBase64 = 'A'.repeat(4_200_010)
    const res = await POST(
      makeRequest(
        {
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ audioBase64: tooLargeBase64 }),
        },
        '10.0.0.3'
      )
    )
    expect(res.status).toBe(413)
  })

  test('rejects empty multipart upload with HTTP 400', async () => {
    const form = new FormData()
    form.append('file', new Blob([], { type: 'audio/mp4' }), 'empty.m4a')

    const res = await POST(makeRequest({ body: form }, '10.0.0.4'))
    expect(res.status).toBe(400)
  })

  test('returns honest 503 when GROQ_API_KEY is absent for valid multipart mp4 audio', async () => {
    const prevKey = process.env.GROQ_API_KEY
    delete process.env.GROQ_API_KEY
    try {
      // Minimal MP4/M4A ftyp header magic bytes
      const mp4Bytes = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20])
      const form = new FormData()
      form.append('file', new Blob([mp4Bytes], { type: 'audio/mp4' }), 'rec.m4a')
      form.append('language', 'ar')

      const res = await POST(makeRequest({ body: form }, '10.0.0.5'))
      expect(res.status).toBe(503)
      const data = await res.json()
      expect(data.success).toBe(false)
    } finally {
      if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey
    }
  })

  test('accepts "audio" field name as alias for "file" in multipart form-data', async () => {
    const prevKey = process.env.GROQ_API_KEY
    delete process.env.GROQ_API_KEY
    try {
      const webmBytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02])
      const form = new FormData()
      form.append('audio', new Blob([webmBytes], { type: 'audio/webm' }), 'rec.webm')

      const res = await POST(makeRequest({ body: form }, '10.0.0.6'))
      expect(res.status).toBe(503)
    } finally {
      if (prevKey !== undefined) process.env.GROQ_API_KEY = prevKey
    }
  })
})
