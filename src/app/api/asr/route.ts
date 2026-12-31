import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { sanitizeErrorMessage } from '@/lib/ai-sanitize'
import { getDailyQuotaResponse, getDistributedRateLimitResponse } from '@/lib/api-auth'
import type { WordEvaluation } from '@/lib/asr-types'

export type { WordEvaluation }

export const maxDuration = 30

// Keep limits safely under Vercel Serverless Functions 4.5 MB request body cap.
// Soft guard: multipart audio > 3 MB is rejected early with a clear message so
// clients never hang on an oversized upload that the serverless function cannot
// buffer. For longer recordings, clients should use chunked streaming (multiple
// smaller POSTs) rather than a single large multipart body.
const MAX_AUDIO_BYTES = Math.floor(3 * 1024 * 1024) // 3 MiB binary multipart cap
const MAX_AUDIO_BASE64_LENGTH = 4_200_000 // ~4.0 MB JSON body cap (decodes to ~3.1 MB)

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

function calculateSimilarity(str1: string, str2: string): number {
  const s1 = normalizeArabic(str1)
  const s2 = normalizeArabic(str2)

  if (!s1 || !s2) return 0
  if (s1 === s2) return 100

  const m = s1.length
  const n = s2.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }

  const distance = dp[m][n]
  const maxLen = Math.max(m, n)
  return Math.max(0, Math.round(((maxLen - distance) / maxLen) * 100))
}

function detectTajweedRules(word: string): { tajweedRule: string; makhrajDetail: string } {
  if (/[قطبجد]/.test(word)) {
    return {
      tajweedRule: 'Qalqalah (Pantulan)',
      makhrajDetail: 'Pastikan pantulan suara jelas & tidak tertahan pada huruf qalqalah.',
    }
  }
  if (/[\u064B\u064C\u064D]|نّ|مّ/.test(word)) {
    return {
      tajweedRule: 'Ghunnah / Dengung 2 Harakat',
      makhrajDetail: 'Kekalkan getaran dengung dari rongga hidung (Al-Khaishum) selama 2 harakat.',
    }
  }
  if (/[\u06E1\u0670]|~|[اوي]/.test(word)) {
    return {
      tajweedRule: 'Mad (Kadar Harakat)',
      makhrajDetail: 'Kawal kepanjangan sebutan mad mengikut kadar harakat yang betul.',
    }
  }
  if (word.includes('الله') || word.includes('ٱللَّه')) {
    return {
      tajweedRule: 'Lam Jalalah (Tafkhim/Tarqiq)',
      makhrajDetail: 'Sebutan tebal (Tafkhim) jika didahului fathah/dhammah.',
    }
  }
  if (/[ءهعحغkh]/.test(word)) {
    return {
      tajweedRule: 'Makhraj Al-Halq (Kerongkong)',
      makhrajDetail: 'Keluarkan sebutan dari bahagian kerongkong dengan bersih.',
    }
  }
  return {
    tajweedRule: 'Sebutan Makhraj Asas',
    makhrajDetail: 'Sebutan huruf berdasarkan padanan teks (bukan analisis fonetik akustik).',
  }
}

function evaluateWordByWord(expectedText: string, transcribedText: string): WordEvaluation[] {
  const expectedWords = expectedText.trim().split(/\s+/).filter(Boolean)
  const transcribedWords = transcribedText.trim().split(/\s+/).filter(Boolean)

  return expectedWords.map((word, idx) => {
    const transcribedWord = transcribedWords[idx] || ''

    let accuracy = 0
    if (transcribedWord) {
      accuracy = calculateSimilarity(word, transcribedWord)
    } else if (transcribedWords.length > 0) {
      const bestMatch = Math.max(...transcribedWords.map((tw) => calculateSimilarity(word, tw)))
      accuracy = Math.max(0, bestMatch - 15)
    }

    let status: 'green' | 'yellow' | 'red' = 'red'
    let color = '#ef4444'
    let feedback = transcribedWord ? 'Kesalahan makhraj / perkataan tidak sepadan' : 'Perkataan tertinggal'

    if (accuracy >= 85) {
      status = 'green'
      color = '#22c55e'
      feedback = 'Padanan teks tepat'
    } else if (accuracy >= 60) {
      status = 'yellow'
      color = '#eab308'
      feedback = 'Hampir tepat — semak sebutan/huruf'
    }

    const { tajweedRule, makhrajDetail } = detectTajweedRules(word)

    return {
      wordIndex: idx,
      word,
      transcribedWord,
      accuracy,
      status,
      color,
      feedback,
      tajweedRule,
      makhrajDetail,
    }
  })
}

function decodeBase64ToArrayBufferBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64.replace(/[^A-Za-z0-9+/=]/g, ''))
  const buffer = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function detectAudioInfo(bytes: Uint8Array, hintMime?: string): { mime: string; ext: string } {
  if (bytes.length >= 4) {
    // WebM EBML header
    if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
      return { mime: 'audio/webm', ext: 'webm' }
    }
    // MP4 / M4A ftyp box (offset 4..7)
    if (
      bytes.length >= 8 &&
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    ) {
      return { mime: 'audio/mp4', ext: 'm4a' }
    }
    // OGG
    if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      return { mime: 'audio/ogg', ext: 'ogg' }
    }
    // MP3 ID3 or MPEG sync frame
    if (
      (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
    ) {
      return { mime: 'audio/mpeg', ext: 'mp3' }
    }
    // WAV RIFF
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return { mime: 'audio/wav', ext: 'wav' }
    }
  }
  if (hintMime?.includes('mp4') || hintMime?.includes('m4a') || hintMime?.includes('aac')) {
    return { mime: 'audio/mp4', ext: 'm4a' }
  }
  if (hintMime?.includes('ogg')) return { mime: 'audio/ogg', ext: 'ogg' }
  if (hintMime?.includes('wav')) return { mime: 'audio/wav', ext: 'wav' }
  if (hintMime?.includes('mpeg') || hintMime?.includes('mp3')) return { mime: 'audio/mpeg', ext: 'mp3' }
  return { mime: 'audio/webm', ext: 'webm' }
}

function toArrayBufferBytes(input: ArrayBuffer): Uint8Array<ArrayBuffer> {
  const copy = new ArrayBuffer(input.byteLength)
  const out = new Uint8Array(copy)
  out.set(new Uint8Array(input))
  return out
}

export async function POST(req: NextRequest) {
  const rateLimitResponse = await getDistributedRateLimitResponse(req, 15, 60000)
  if (rateLimitResponse) return rateLimitResponse

  const dailyQuota = await getDailyQuotaResponse(req, 30, 'asr-daily')
  if (dailyQuota) return dailyQuota

  try {
    const contentType = req.headers.get('content-type') || ''
    let bytes: Uint8Array<ArrayBuffer> | null = null
    let expectedText: string | undefined
    let language: string | undefined
    let hintMime: string | undefined

    if (contentType.toLowerCase().includes('multipart/form-data')) {
      let incomingForm: FormData
      try {
        incomingForm = await req.formData()
      } catch {
        return NextResponse.json({ error: 'Badan multipart/form-data tidak sah' }, { status: 400 })
      }

      const uploaded = incomingForm.get('file') ?? incomingForm.get('audio')
      if (!uploaded || !(uploaded instanceof Blob)) {
        return NextResponse.json(
          { error: 'Fail audio diperlukan dalam medan "file" atau "audio"' },
          { status: 400 }
        )
      }
      if (uploaded.size === 0) {
        return NextResponse.json({ error: 'Fail audio kosong' }, { status: 400 })
      }
      if (uploaded.size > MAX_AUDIO_BYTES) {
        return NextResponse.json(
          { error: 'Fail audio terlalu besar (maksimum 3 MB untuk keserasian pelayan)' },
          { status: 413 }
        )
      }

      const rawExpected = incomingForm.get('expectedText')
      if (typeof rawExpected === 'string' && rawExpected.trim().length > 0) {
        expectedText = rawExpected.trim()
      } else if (rawExpected !== null && rawExpected !== '') {
        return NextResponse.json({ error: 'expectedText harus berupa string bukan kosong' }, { status: 400 })
      }

      const rawLang = incomingForm.get('language')
      if (typeof rawLang === 'string' && rawLang.trim().length > 0) {
        language = rawLang.trim()
      }

      hintMime = uploaded.type || undefined
      bytes = toArrayBufferBytes(await uploaded.arrayBuffer())
    } else {
      let body: unknown
      try {
        body = await req.json()
      } catch {
        return NextResponse.json({ error: 'Badan JSON tidak sah' }, { status: 400 })
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return NextResponse.json({ error: 'Badan JSON tidak sah' }, { status: 400 })
      }

      const parsed = body as {
        audioBase64?: unknown
        expectedText?: unknown
        language?: unknown
      }

      if (typeof parsed.audioBase64 !== 'string' || parsed.audioBase64.length === 0) {
        return NextResponse.json({ error: 'Audio base64 diperlukan' }, { status: 400 })
      }
      if (parsed.audioBase64.length > MAX_AUDIO_BASE64_LENGTH) {
        return NextResponse.json(
          {
            error:
              'Audio base64 melebihi had 4.2 MB (bawah had 4.5 MB Vercel). Gunakan multipart/form-data atau rakaman lebih pendek.',
          },
          { status: 413 }
        )
      }
      if (
        parsed.expectedText !== undefined &&
        (typeof parsed.expectedText !== 'string' || parsed.expectedText.trim() === '')
      ) {
        return NextResponse.json({ error: 'expectedText harus berupa string bukan kosong' }, { status: 400 })
      }

      expectedText = typeof parsed.expectedText === 'string' ? parsed.expectedText.trim() : undefined
      language = typeof parsed.language === 'string' ? parsed.language.trim() : undefined

      try {
        bytes = decodeBase64ToArrayBufferBytes(parsed.audioBase64)
      } catch {
        return NextResponse.json({ error: 'audioBase64 tidak sah: gagal decode base64' }, { status: 400 })
      }
      if (bytes.length === 0) {
        return NextResponse.json({ error: 'audioBase64 kosong' }, { status: 400 })
      }
      if (bytes.length > MAX_AUDIO_BYTES) {
        return NextResponse.json(
          { error: 'Fail audio terlalu besar (maksimum 3 MB)' },
          { status: 413 }
        )
      }
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Perkhidmatan transkripsi suara buat sementara waktu tidak tersedia.',
        },
        { status: 503 }
      )
    }

    const { mime, ext } = detectAudioInfo(bytes, hintMime)
    const file = new File([bytes], `audio.${ext}`, { type: mime })
    const form = new FormData()
    form.append('file', file)
    form.append('model', 'whisper-large-v3-turbo')
    form.append('response_format', 'json')
    if (language && /^[a-z]{2}$/.test(language)) {
      form.append('language', language)
    } else if (expectedText) {
      form.append('language', 'ar')
    }

    let response: Response
    try {
      response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.timeout(30000),
      })
    } catch (err) {
      logger.error('asr:upstream-network', sanitizeErrorMessage(err))
      return NextResponse.json(
        { success: false, error: 'Perkhidmatan transkripsi suara tidak dapat dihubungi buat masa ini.' },
        { status: 502 }
      )
    }

    if (!response.ok) {
      logger.error('asr:upstream-status', response.status)
      return NextResponse.json(
        { success: false, error: 'Perkhidmatan transkripsi suara gagal memproses audio buat masa ini.' },
        { status: 502 }
      )
    }

    let data: { text?: unknown; transcription?: unknown }
    try {
      data = await response.json()
    } catch {
      logger.error('asr:upstream-invalid-json', 'Invalid JSON from upstream ASR')
      return NextResponse.json(
        { success: false, error: 'Respons perkhidmatan transkripsi tidak sah.' },
        { status: 502 }
      )
    }

    const transcribedText =
      typeof data.text === 'string'
        ? data.text.trim()
        : typeof data.transcription === 'string'
          ? data.transcription.trim()
          : ''

    if (!transcribedText) {
      return NextResponse.json(
        { success: false, error: 'Tiada teks transkripsi dikesan daripada rakaman audio.' },
        { status: 502 }
      )
    }

    const targetText = expectedText || ''
    const wordEvaluations = targetText ? evaluateWordByWord(targetText, transcribedText) : []
    const overallScore =
      wordEvaluations.length > 0
        ? Math.round(wordEvaluations.reduce((sum, w) => sum + w.accuracy, 0) / wordEvaluations.length)
        : null

    return NextResponse.json({
      success: true,
      transcribedText,
      expectedText: targetText || null,
      overallScore,
      wordEvaluations,
      model: 'whisper-large-v3-turbo',
      scoringNote: targetText
        ? 'Skor berasaskan padanan teks normalisasi huruf Arab (bukan penilaian akustik makhraj bertauliah).'
        : 'Mod transkripsi sahaja (tiada expectedText dibekalkan).',
    })
  } catch (error: unknown) {
    logger.error('asr:unhandled', error instanceof Error ? error.message : String(error))
    return NextResponse.json(
      {
        success: false,
        error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.',
      },
      { status: 500 }
    )
  }
}

