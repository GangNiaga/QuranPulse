import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { quranService } from '@/lib/quran-service'
import {
  OFFLINE_QURAN_DB_VERSION,
  clearOfflineQuranMemoryCache,
  getOfflineQuranStatus,
  loadOfflineQuranCorpus,
  loadOfflineQuranIndex,
  stripLeadingBismillah,
} from '@/lib/quran/offline-store'
import {
  QURAN_AUDIO_OFFLINE_CACHE,
  clearAudioManagerMemoryState,
  downloadSurahAudio,
  deleteSurahAudio,
  downloadJuzAudio,
  deleteJuzAudio,
  getAudioStorageSummary,
  getJuzAyahRange,
  getSurahAyahRange,
  isAyahAudioCached,
  clearAllDownloadedAudio,
} from '@/lib/quran/audio-download-manager'

const originalFetch = globalThis.fetch
const originalCaches = globalThis.caches
const originalLocalStorage = globalThis.localStorage

function createMockCacheStorage() {
  const stores = new Map<string, Map<string, Response>>()
  const getStore = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    return stores.get(name)!
  }

  return {
    async open(name: string) {
      const store = getStore(name)
      return {
        async match(req: RequestInfo | URL) {
          const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url
          return store.get(key)
        },
        async put(req: RequestInfo | URL, res: Response) {
          const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url
          store.set(key, res)
        },
        async delete(req: RequestInfo | URL) {
          const key = typeof req === 'string' ? req : req instanceof URL ? req.toString() : req.url
          return store.delete(key)
        },
      } as unknown as Cache
    },
    async delete(name: string) {
      return stores.delete(name)
    },
    _stores: stores,
  }
}

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null
    },
    removeItem(k: string) {
      map.delete(k)
    },
    setItem(k: string, v: string) {
      map.set(k, String(v))
    },
  }
}

beforeEach(() => {
  clearOfflineQuranMemoryCache()
  clearAudioManagerMemoryState()
  quranService.clearCache()
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
})

afterEach(() => {
  globalThis.fetch = originalFetch
  Object.defineProperty(globalThis, 'caches', {
    value: originalCaches,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  })
  clearOfflineQuranMemoryCache()
  clearAudioManagerMemoryState()
  quranService.clearCache()
})

describe('Offline 114-Surah Quran Corpus (Rasm Uthmani + Malay, KDN Akta 326 Compliant)', () => {
  test('bundled corpus has all 114 surahs, 6,236 ayahs, 604 pages, zero Rumi, and compact size', async () => {
    const indexPath = path.join(process.cwd(), 'public', 'quran', 'index.json')
    const corpusPath = path.join(process.cwd(), 'public', 'quran', 'quran-uthmani-ms.json')

    expect(fs.existsSync(indexPath)).toBe(true)
    expect(fs.existsSync(corpusPath)).toBe(true)

    const rawIndex = fs.readFileSync(indexPath, 'utf8')
    const rawCorpus = fs.readFileSync(corpusPath, 'utf8')

    // Compact size check (<= 2.8 MB raw UTF-8; gzip <= 800 KB)
    const rawSizeMB = Buffer.byteLength(rawCorpus, 'utf8') / (1024 * 1024)
    const gzipSizeKB = zlib.gzipSync(Buffer.from(rawCorpus, 'utf8')).length / 1024
    expect(rawSizeMB).toBeLessThanOrEqual(2.8)
    expect(gzipSizeKB).toBeLessThanOrEqual(800)

    // Forbidden sources check
    const combinedMeta = rawIndex.toLowerCase()
    expect(combinedMeta).not.toContain('islamhouse')
    expect(combinedMeta).not.toContain('quranenc')
    expect(combinedMeta).not.toContain('hadeethenc')

    const index = await loadOfflineQuranIndex()
    const corpus = await loadOfflineQuranCorpus()
    expect(index).not.toBeNull()
    expect(corpus).not.toBeNull()
    expect(index!.totalSurahs).toBe(114)
    expect(index!.totalAyahs).toBe(6236)
    expect(index!.surahs).toHaveLength(114)
    expect(index!.pages).toHaveLength(604)
    expect(corpus!.surahs).toHaveLength(114)

    // Compliance metadata
    expect(index!.compliance.rumiTransliterationIncluded).toBe(false)
    expect(index!.compliance.kdnAkta326Status).toContain('Akta 326')
    expect(index!.compliance.jakimTafsirStatus).toContain('Tafsir Pimpinan Ar-Rahman')
    expect(index!.compliance.jakimTafsirStatus).toContain('bukan aplikasi rasmi JAKIM')

    // Verify all 6,236 ayahs have non-empty Rasm Uthmani Arabic + Malay translation and exact 2-tuple (no Rumi)
    let countedAyahs = 0
    for (let s = 0; s < 114; s++) {
      const tuples = corpus!.surahs[s]
      expect(tuples.length).toBe(index!.surahs[s].c)
      for (const tuple of tuples) {
        expect(tuple).toHaveLength(2)
        expect(tuple[0].trim().length).toBeGreaterThan(0)
        expect(tuple[1].trim().length).toBeGreaterThan(0)
        countedAyahs++
      }
    }
    expect(countedAyahs).toBe(6236)
  })

  test('quranService reads Surahs, Ayahs, Juz, Pages & Search 100% offline with zero network calls', async () => {
    let fetchCalls = 0
    globalThis.fetch = (async () => {
      fetchCalls++
      throw new Error('Network disabled in offline test')
    }) as typeof fetch

    const status = await getOfflineQuranStatus()
    expect(status.ready).toBe(true)
    expect(status.totalSurahs).toBe(114)
    expect(status.totalAyahs).toBe(6236)
    expect(status.rumiTransliterationIncluded).toBe(false)

    // Surah 1 (Al-Fatihah)
    const fatihah = await quranService.getSurah(1)
    expect(fatihah.isFallback).toBe(false)
    expect(fatihah.surah.number).toBe(1)
    expect(fatihah.ayahs).toHaveLength(7)
    expect(fatihah.ayahs[0].text).toContain('ٱللَّهِ')
    expect(fatihah.ayahs[0].translationMs.length).toBeGreaterThan(10)
    expect('transliteration' in fatihah.ayahs[0]).toBe(false)
    expect('rumi' in fatihah.ayahs[0]).toBe(false)

    // Surah 2 (Al-Baqarah - longest surah, 286 ayahs)
    const baqarah = await quranService.getSurah(2)
    expect(baqarah.isFallback).toBe(false)
    expect(baqarah.ayahs).toHaveLength(286)

    // Ayat Kursi (2:255)
    const kursi = await quranService.getAyah(2, 255)
    expect(kursi.numberInSurah).toBe(255)
    expect(kursi.text).toContain('ٱلْقَيُّومُ')
    expect(kursi.translationMs.toLowerCase()).toContain('allah')

    // Surah 114 (An-Nas)
    const nas = await quranService.getSurah(114)
    expect(nas.isFallback).toBe(false)
    expect(nas.ayahs).toHaveLength(6)
    expect(nas.ayahs[5].number).toBe(6236)

    // Juz 30 (An-Naba' 78 .. An-Nas 114 -> 37 surahs, 564 ayahs)
    const juz30 = await quranService.getJuz(30)
    expect(juz30.isFallback).toBe(false)
    expect(juz30.surahs).toHaveLength(37)
    expect(juz30.ayahs).toHaveLength(564)

    // Mushaf pages (604 pages + Page 1)
    const pages = await quranService.getPageList()
    expect(pages).toHaveLength(604)
    const page1 = await quranService.getPage(1)
    expect(page1.isFallback).toBe(false)
    expect(page1.ayahs).toHaveLength(7)

    // Offline Malay & Arabic search
    const msSearch = await quranService.searchQuran('Tuhan yang memelihara', 'ms')
    expect(msSearch.length).toBeGreaterThan(0)
    const arSearch = await quranService.searchQuran('قل هو الله احد', 'ar')
    expect(arSearch.length).toBeGreaterThan(0)

    // Confirm ZERO network requests were attempted
    expect(fetchCalls).toBe(0)
  })

  test('no duplicate Bismillah on Ayah 1 across Surahs 2..8 and 10..114; keeps 1:1, 9:1, and 27:30 intact', async () => {
    expect(OFFLINE_QURAN_DB_VERSION).toBeGreaterThanOrEqual(2)

    // Unit checks for stripLeadingBismillah (standard + shadda variants + exceptions)
    expect(stripLeadingBismillah('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 1, 1)).toBe(
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
    )
    expect(stripLeadingBismillah('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ', 2, 1)).toBe('الٓمٓ')
    expect(stripLeadingBismillah('بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ وَٱلتِّينِ وَٱلزَّيْتُونِ', 95, 1)).toBe(
      'وَٱلتِّينِ وَٱلزَّيْتُونِ'
    )
    expect(
      stripLeadingBismillah('إِنَّهُۥ مِن سُلَيْمَٰنَ وَإِنَّهُۥ بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 27, 30)
    ).toContain('بِسْمِ ٱللَّهِ')

    const corpus = await loadOfflineQuranCorpus()
    expect(corpus).not.toBeNull()

    const leadingBismillahPrefix =
      /^\s*ب[\u064B-\u065F\u0670\u06D6-\u06ED]*س[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[ٱا]لل/u

    // Surah 1:1 MUST remain Bismillah
    expect(leadingBismillahPrefix.test(corpus!.surahs[0][0][0])).toBe(true)

    // Surahs 2..8 and 10..114 MUST NOT have duplicate Bismillah prepended to Ayah 1
    for (let s = 2; s <= 114; s++) {
      if (s === 9) continue
      const ayah1 = corpus!.surahs[s - 1][0][0]
      expect(ayah1.trim().length).toBeGreaterThan(0)
      expect(leadingBismillahPrefix.test(ayah1)).toBe(false)
    }

    // Spot-check canonical surahs via quranService
    const baqarah = await quranService.getSurah(2)
    expect(baqarah.ayahs[0].text).toBe('الٓمٓ')

    const yasin = await quranService.getSurah(36)
    expect(yasin.ayahs[0].text).toBe('يسٓ')

    const tin = await quranService.getSurah(95)
    expect(tin.ayahs[0].text).toBe('وَٱلتِّينِ وَٱلزَّيْتُونِ')

    const qadr = await quranService.getSurah(97)
    expect(qadr.ayahs[0].text).toBe('إِنَّآ أَنزَلْنَٰهُ فِى لَيْلَةِ ٱلْقَدْرِ')

    const nas = await quranService.getSurah(114)
    expect(nas.ayahs[0].text).toBe('قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ')

    const naml30 = await quranService.getAyah(27, 30)
    expect(naml30.text).toContain('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ')
  })
  test('hydrateOfflineQuranToIndexedDb exposes hydratedInIndexedDb=false on IDB error and requests storage.persist() once on success', async () => {
    const originalIndexedDB = (globalThis as { indexedDB?: unknown }).indexedDB
    const originalNavigator = globalThis.navigator
    let persistCalls = 0
    let shouldFailTx = true

    const mockNavigator = {
      ...originalNavigator,
      storage: {
        persist: async () => {
          persistCalls += 1
          return true
        },
      },
    }

    const mockIndexedDB = {
      open: () => {
        const req: Record<string, unknown> = {}
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            transaction: () => {
              const tx: Record<string, unknown> = {
                objectStore: () => ({
                  get: () => {
                    const gReq: Record<string, unknown> = {}
                    queueMicrotask(() => {
                      gReq.result = null
                      ;(gReq.onsuccess as (() => void) | undefined)?.()
                      ;(tx.oncomplete as (() => void) | undefined)?.()
                    })
                    return gReq
                  },
                  put: () => ({}),
                  clear: () => ({}),
                }),
              }
              queueMicrotask(() => {
                if (shouldFailTx) {
                  ;(tx.onerror as (() => void) | undefined)?.()
                } else {
                  ;(tx.oncomplete as (() => void) | undefined)?.()
                }
              })
              return tx
            },
            close: () => {},
          }
          ;(req.onsuccess as (() => void) | undefined)?.()
        })
        return req
      },
    }

    try {
      Object.defineProperty(globalThis, 'navigator', {
        value: mockNavigator,
        configurable: true,
        writable: true,
      })
      Object.defineProperty(globalThis, 'indexedDB', {
        value: mockIndexedDB,
        configurable: true,
        writable: true,
      })

      const { hydrateOfflineQuranToIndexedDb } = await import('@/lib/quran/offline-store')

      shouldFailTx = true
      const failedStatus = await hydrateOfflineQuranToIndexedDb()
      expect(failedStatus.hydratedInIndexedDb).toBe(false)
      expect(persistCalls).toBe(0)

      shouldFailTx = false
      const okStatus1 = await hydrateOfflineQuranToIndexedDb()
      expect(okStatus1.hydratedInIndexedDb).toBe(true)
      expect(persistCalls).toBe(1)

      const okStatus2 = await hydrateOfflineQuranToIndexedDb()
      expect(okStatus2.hydratedInIndexedDb).toBe(true)
      expect(persistCalls).toBe(1)
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', {
        value: originalIndexedDB,
        configurable: true,
        writable: true,
      })
      Object.defineProperty(globalThis, 'navigator', {
        value: originalNavigator,
        configurable: true,
        writable: true,
      })
    }
  })
})

describe('Per-Surah & Per-Juzuk Quran Audio Download Manager', () => {
  test('computes exact ayah ranges across all 114 surahs and 30 juz (6,236 ayahs total)', () => {
    const surah1 = getSurahAyahRange(1)
    expect(surah1).toEqual({ start: 1, end: 7, count: 7 })

    const surah114 = getSurahAyahRange(114)
    expect(surah114).toEqual({ start: 6231, end: 6236, count: 6 })

    let totalAcrossJuz = 0
    for (let j = 1; j <= 30; j++) {
      const r = getJuzAyahRange(j)
      expect(r.count).toBeGreaterThan(0)
      totalAcrossJuz += r.count
    }
    expect(totalAcrossJuz).toBe(6236)
  })

  test('downloads, tracks progress, caches MP3s, and deletes per-surah audio cleanly', async () => {
    const mockCaches = createMockCacheStorage()
    Object.defineProperty(globalThis, 'caches', {
      value: mockCaches,
      configurable: true,
      writable: true,
    })

    const requestedUrls: string[] = []
    globalThis.fetch = (async (input: string | URL | Request) => {
      requestedUrls.push(String(input))
      const payload = new Uint8Array([0xff, 0xfb, 0x90, 0x00, 0x01, 0x02])
      return new Response(payload, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(payload.byteLength) },
      })
    }) as typeof fetch

    const progressUpdates: number[] = []
    // Surah 112 (Al-Ikhlas, 4 ayahs: 6222..6225)
    const rec = await downloadSurahAudio(112, {
      reciter: 'ar.alafasy',
      onProgress: (p) => progressUpdates.push(p.percent),
    })

    expect(rec.complete).toBe(true)
    expect(rec.downloadedAyahs).toBe(4)
    expect(rec.totalAyahs).toBe(4)
    expect(rec.bytesDownloaded).toBe(24)
    expect(progressUpdates[0]).toBe(0)
    expect(progressUpdates[progressUpdates.length - 1]).toBe(100)
    expect(requestedUrls).toHaveLength(4)
    expect(requestedUrls[0]).toBe('https://cdn.islamic.network/quran/audio/128/ar.alafasy/6222.mp3')

    expect(await isAyahAudioCached(6222, 'ar.alafasy')).toBe(true)
    expect(mockCaches._stores.get(QURAN_AUDIO_OFFLINE_CACHE)?.size).toBe(4)

    const summaryBeforeDelete = await getAudioStorageSummary('ar.alafasy')
    expect(summaryBeforeDelete.downloadedSurahCount).toBe(1)
    expect(summaryBeforeDelete.totalBytes).toBe(24)

    await deleteSurahAudio(112, 'ar.alafasy')
    expect(await isAyahAudioCached(6222, 'ar.alafasy')).toBe(false)

    const summaryAfterDelete = await getAudioStorageSummary('ar.alafasy')
    expect(summaryAfterDelete.downloadedSurahCount).toBe(0)
    expect(summaryAfterDelete.totalBytes).toBe(0)
  })

  test('downloads and deletes per-juzuk audio cleanly (with clearAll support)', async () => {
    const mockCaches = createMockCacheStorage()
    Object.defineProperty(globalThis, 'caches', {
      value: mockCaches,
      configurable: true,
      writable: true,
    })

    globalThis.fetch = (async () => {
      const payload = new Uint8Array([0xff, 0xfb, 0x90, 0x00])
      return new Response(payload, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '4' },
      })
    }) as typeof fetch

    // Juz 1 has 148 ayahs (Surah 1:1..7 + Surah 2:1..141)
    const juzRec = await downloadJuzAudio(1, { reciter: 'ar.husary', concurrency: 8 })
    expect(juzRec.complete).toBe(true)
    expect(juzRec.totalAyahs).toBe(148)
    expect(juzRec.downloadedAyahs).toBe(148)
    expect(juzRec.bytesDownloaded).toBe(148 * 4)

    const summary = await getAudioStorageSummary('ar.husary')
    expect(summary.downloadedJuzCount).toBe(1)
    expect(summary.totalBytes).toBe(148 * 4)

    await deleteJuzAudio(1, 'ar.husary')
    const afterDel = await getAudioStorageSummary('ar.husary')
    expect(afterDel.downloadedJuzCount).toBe(0)

    await clearAllDownloadedAudio('ar.husary')
    expect(mockCaches._stores.get(QURAN_AUDIO_OFFLINE_CACHE)?.size ?? 0).toBe(0)
  })
})

