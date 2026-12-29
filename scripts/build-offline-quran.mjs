#!/usr/bin/env node
/**
 * Builds the bundled offline 114-surah Quran corpus (Rasm Uthmani Arabic + Malay translation)
 * into public/quran/index.json and public/quran/quran-uthmani-ms.json.
 *
 * Compliance guardrails:
 * - Source: api.alquran.cloud (`quran-uthmani` + `ms.basmeih`) ONLY.
 * - ZERO Rumi transliteration fields (KDN Akta 326 & Muzakarah MKI).
 * - Ready for KDN Akta 326 review & official JAKIM Tafsir Pimpinan Ar-Rahman application.
 */

import dns from 'node:dns'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

// Prefer IPv4 on Windows/dual-stack networks where IPv6 routes to api.alquran.cloud may time out
dns.setDefaultResultOrder('ipv4first')

const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, 'public', 'quran')
const API_BASE = 'https://api.alquran.cloud/v1'

async function fetchEdition(edition, retries = 3) {
  const url = `${API_BASE}/quran/${edition}`
  let lastErr = null
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`[build-offline-quran] Fetching ${url} (attempt ${attempt}/${retries}) ...`)
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) })
      if (!res.ok) {
        throw new Error(`Failed to fetch ${edition}: HTTP ${res.status}`)
      }
      const json = await res.json()
      if (json?.code !== 200 || !Array.isArray(json?.data?.surahs)) {
        throw new Error(`Unexpected response payload for ${edition}`)
      }
      return json.data.surahs
    } catch (err) {
      lastErr = err
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1500 * attempt))
      }
    }
  }
  throw lastErr
}

function isSajdaFlag(sajda) {
  if (!sajda) return false
  if (typeof sajda === 'boolean') return sajda
  if (typeof sajda === 'object') {
    return Boolean(sajda.recommended || sajda.obligatory)
  }
  return false
}

async function main() {
  const [arSurahs, msSurahs] = await Promise.all([
    fetchEdition('quran-uthmani'),
    fetchEdition('ms.basmeih'),
  ])

  if (arSurahs.length !== 114 || msSurahs.length !== 114) {
    throw new Error(
      `Expected 114 surahs, got Arabic=${arSurahs.length}, Malay=${msSurahs.length}`
    )
  }

  const msBySurah = new Map()
  for (const s of msSurahs) {
    msBySurah.set(s.number, s)
  }

  const indexSurahs = []
  // Array of 114 surah arrays (0-indexed: surahs[0] = Surah 1)
  // Each ayah is a compact 2-tuple: [arabicUthmani, translationMs]
  // Absolute number = surahStart + idx; numberInSurah = idx + 1; sajda/juz/page mapped via compact tables.
  // Intentionally ZERO Rumi/transliteration fields (KDN Akta 326 compliance).
  const corpusSurahs = []
  const sajdaRefs = [] // [surah, ayah]
  const pageStarts = new Map() // page -> [surah, ayah]
  let totalAyahs = 0

  for (const arSurah of arSurahs) {
    const msSurah = msBySurah.get(arSurah.number)
    if (!msSurah) {
      throw new Error(`Missing Malay surah ${arSurah.number}`)
    }

    const msAyahMap = new Map()
    for (const a of msSurah.ayahs || []) {
      msAyahMap.set(a.numberInSurah, a.text || '')
    }

    const arAyahs = arSurah.ayahs || []
    if (arAyahs.length === 0) {
      throw new Error(`Surah ${arSurah.number} has 0 ayahs`)
    }

    const juzSet = new Set()
    const compactAyahs = []
    const startAbsolute = arAyahs[0].number

    for (const a of arAyahs) {
      if (typeof a.juz === 'number') juzSet.add(a.juz)
      if (typeof a.page === 'number' && !pageStarts.has(a.page)) {
        pageStarts.set(a.page, [arSurah.number, a.numberInSurah])
      }
      if (isSajdaFlag(a.sajda)) {
        sajdaRefs.push([arSurah.number, a.numberInSurah])
      }
      const msText = (msAyahMap.get(a.numberInSurah) || '').trim()
      const arText = String(a.text || '').trim()
      if (!arText) {
        throw new Error(`Empty Arabic text at ${arSurah.number}:${a.numberInSurah}`)
      }
      compactAyahs.push([arText, msText])
      totalAyahs++
    }

    indexSurahs.push({
      n: arSurah.number,
      ar: arSurah.name,
      en: arSurah.englishName,
      c: compactAyahs.length,
      t: arSurah.revelationType === 'Meccan' ? 'Meccan' : 'Medinan',
      s: startAbsolute,
      j: Array.from(juzSet).sort((a, b) => a - b),
    })

    corpusSurahs.push(compactAyahs)
  }

  if (totalAyahs !== 6236) {
    throw new Error(`Expected 6236 total ayahs, got ${totalAyahs}`)
  }

  // Ordered 604 Mushaf page start refs: pages[0] = Page 1 [surah, ayah]
  const pages = Array.from({ length: 604 }, (_, idx) => pageStarts.get(idx + 1) || null).filter(
    Boolean
  )

  const meta = {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    totalSurahs: 114,
    totalAyahs,
    tupleFields: ['text', 'translationMs'],
    arabicEdition: {
      id: 'quran-uthmani',
      script: 'Rasm Uthmani',
      source: 'api.alquran.cloud',
    },
    translationMsEdition: {
      id: 'ms.basmeih',
      language: 'ms',
      source: 'api.alquran.cloud',
    },
    compliance: {
      rumiTransliterationIncluded: false,
      kdnAkta326Status:
        'Sedia untuk semakan rasmi LPPPQ KDN (Akta Pencetakan Teks Al-Quran 1986 — Akta 326). Belum menerima nombor perakuan rasmi.',
      jakimTafsirStatus:
        'Sedia untuk permohonan rasmi Tafsir Pimpinan Ar-Rahman JAKIM. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.',
    },
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })

  const indexPath = path.join(OUT_DIR, 'index.json')
  const corpusPath = path.join(OUT_DIR, 'quran-uthmani-ms.json')

  const indexJson = JSON.stringify({
    ...meta,
    surahs: indexSurahs,
    sajda: sajdaRefs,
    pages,
  })
  const corpusJson = JSON.stringify({
    meta,
    surahs: corpusSurahs,
  })

  fs.writeFileSync(indexPath, indexJson, 'utf8')
  fs.writeFileSync(corpusPath, corpusJson, 'utf8')

  const indexBytes = Buffer.byteLength(indexJson, 'utf8')
  const corpusBytes = Buffer.byteLength(corpusJson, 'utf8')
  const corpusGzipBytes = zlib.gzipSync(Buffer.from(corpusJson, 'utf8'), { level: 9 }).length

  console.log(`[build-offline-quran] Done!`)
  console.log(`  Surahs: 114 | Ayahs: ${totalAyahs} | Pages: ${pages.length} | Sajda: ${sajdaRefs.length}`)
  console.log(`  ${indexPath} (${(indexBytes / 1024).toFixed(1)} KB)`)
  console.log(
    `  ${corpusPath} (${(corpusBytes / (1024 * 1024)).toFixed(2)} MB raw, ${(corpusGzipBytes / 1024).toFixed(1)} KB gzip)`
  )
}

main().catch((err) => {
  console.error('[build-offline-quran] ERROR:', err)
  process.exit(1)
})
