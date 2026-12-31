// ─── Offline 114-Surah Quran Store (Rasm Uthmani + Malay Translation) ────────
// IndexedDB + bundled static JSON loader (`public/quran/index.json` &
// `public/quran/quran-uthmani-ms.json`) for 100% offline reading from first launch.
// Compliance: ZERO Rumi transliteration (KDN Akta 326 & Muzakarah MKI).

import { SURAH_LIST } from './data'

export const OFFLINE_QURAN_DB_NAME = 'quranpulse_offline_quran_v1'
export const OFFLINE_QURAN_DB_VERSION = 2
export const OFFLINE_QURAN_INDEX_PATH = '/quran/index.json'
export const OFFLINE_QURAN_CORPUS_PATH = '/quran/quran-uthmani-ms.json'

const LEADING_BISMILLAH_RE =
  /^\s*ب[\u064B-\u065F\u0670\u06D6-\u06ED]*س[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[ٱا]لل[\u064B-\u065F\u0670\u06D6-\u06ED]*ه[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[ٱا]لر[\u064B-\u065F\u0670\u06D6-\u06ED]*ح[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]*ن[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[ٱا]لر[\u064B-\u065F\u0670\u06D6-\u06ED]*ح[\u064B-\u065F\u0670\u06D6-\u06ED]*ي[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+/u

/**
 * Strips duplicate Bismillah prepended to Ayah 1 by alquran.cloud editions
 * for all surahs except Surah 1 (Al-Fatihah, where Bismillah IS Ayah 1)
 * and Surah 9 (At-Taubah, which has no Bismillah). Mid-surah Bismillah
 * (e.g. An-Naml 27:30) is never touched because ayahNumber !== 1.
 */
export function stripLeadingBismillah(
  text: string,
  surahNumber: number,
  ayahNumber: number
): string {
  if (!text || surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) {
    return text
  }
  const stripped = text.replace(LEADING_BISMILLAH_RE, '').trim()
  return stripped.length > 0 ? stripped : text
}

export interface OfflineQuranComplianceMeta {
  rumiTransliterationIncluded: false
  kdnAkta326Status: string
  jakimTafsirStatus: string
}

export interface OfflineQuranMeta {
  schemaVersion: string
  generatedAt: string
  totalSurahs: number
  totalAyahs: number
  tupleFields: string[]
  arabicEdition: {
    id: string
    script: string
    source: string
  }
  translationMsEdition: {
    id: string
    language: string
    source: string
  }
  compliance: OfflineQuranComplianceMeta
}

export interface OfflineSurahIndexEntry {
  n: number
  ar: string
  en: string
  c: number
  t: 'Meccan' | 'Medinan'
  s: number // 1-based starting absolute ayah number
  j: number[]
}

export interface OfflineQuranIndexFile extends OfflineQuranMeta {
  surahs: OfflineSurahIndexEntry[]
  sajda: [number, number][]
  pages: [number, number][]
}

export type CompactAyahTuple = [string, string] // [arabicUthmani, translationMs]

export interface OfflineQuranCorpusFile {
  meta: OfflineQuranMeta
  surahs: CompactAyahTuple[][] // 0-indexed: surahs[0] = Surah 1
}

export interface OfflineQuranSurah {
  number: number
  name: string
  englishName: string
  malayName: string
  numberOfAyahs: number
  revelationType: 'Meccan' | 'Medinan'
  juz: number[]
}

export interface OfflineQuranAyah {
  number: number
  numberInSurah: number
  surahNumber: number
  text: string          // Arabic Rasm Uthmani
  translationMs: string // Terjemahan Bahasa Melayu
  translationEn: string
  audioUrl: string
  sajda: boolean
}

export interface OfflineQuranStatus {
  ready: boolean
  hydratedInIndexedDb: boolean
  source: 'memory' | 'indexeddb' | 'bundled-json' | 'unloaded'
  totalSurahs: number
  totalAyahs: number
  script: string
  translationLabel: string
  rumiTransliterationIncluded: false
  kdnAkta326Status: string
  jakimTafsirStatus: string
}

const DEFAULT_COMPLIANCE: OfflineQuranComplianceMeta = {
  rumiTransliterationIncluded: false,
  kdnAkta326Status:
    'Sedia untuk semakan rasmi LPPPQ KDN (Akta Pencetakan Teks Al-Quran 1986 — Akta 326). Belum menerima nombor perakuan rasmi.',
  jakimTafsirStatus:
    'Sedia untuk permohonan rasmi Tafsir Pimpinan Ar-Rahman JAKIM. QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.',
}

// ─── In-memory caches ───────────────────────────────────────
let memoryIndex: OfflineQuranIndexFile | null = null
let memoryCorpus: OfflineQuranCorpusFile | null = null
let lastLoadSource: OfflineQuranStatus['source'] = 'unloaded'
let indexedDbHydrated = false
let storagePersistRequested = false
let pendingCorpusPromise: Promise<OfflineQuranCorpusFile | null> | null = null
let pendingIndexPromise: Promise<OfflineQuranIndexFile | null> | null = null

function requestPersistentStorageOnce(): void {
  if (storagePersistRequested) return
  if (typeof navigator === 'undefined') return
  storagePersistRequested = true
  try {
    navigator?.storage?.persist?.().catch(() => {})
  } catch {
    // Ignore unsupported storage environments (SSR / Bun / restricted WebView)
  }
}

export function clearOfflineQuranMemoryCache(): void {
  memoryIndex = null
  memoryCorpus = null
  lastLoadSource = 'unloaded'
  indexedDbHydrated = false
  storagePersistRequested = false
  pendingCorpusPromise = null
  pendingIndexPromise = null
}

// ─── IndexedDB Helpers (safe when SSR / Node / Bun) ─────────
function openOfflineQuranDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(OFFLINE_QURAN_DB_NAME, OFFLINE_QURAN_DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta')
        } else {
          req.transaction?.objectStore('meta').clear()
        }
        if (!db.objectStoreNames.contains('surahs')) {
          db.createObjectStore('surahs')
        } else {
          // Invalidate v1 cached surah tuples so clean Bismillah-stripped JSON re-hydrates
          req.transaction?.objectStore('surahs').clear()
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function idbGet<T>(storeName: 'meta' | 'surahs', key: IDBValidKey): Promise<T | null> {
  const db = await openOfflineQuranDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly')
      const req = tx.objectStore(storeName).get(key)
      req.onsuccess = () => resolve((req.result as T) ?? null)
      req.onerror = () => resolve(null)
      tx.oncomplete = () => db.close()
    } catch {
      db.close()
      resolve(null)
    }
  })
}

async function idbWriteCorpus(
  indexData: OfflineQuranIndexFile,
  corpusData: OfflineQuranCorpusFile
): Promise<boolean> {
  const db = await openOfflineQuranDb()
  if (!db) {
    indexedDbHydrated = false
    return false
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['meta', 'surahs'], 'readwrite')
      const metaStore = tx.objectStore('meta')
      const surahStore = tx.objectStore('surahs')
      metaStore.put(indexData, 'index')
      metaStore.put(corpusData.meta, 'corpusMeta')
      for (let i = 0; i < corpusData.surahs.length; i++) {
        surahStore.put(corpusData.surahs[i], i + 1)
      }
      tx.oncomplete = () => {
        db.close()
        indexedDbHydrated = true
        requestPersistentStorageOnce()
        resolve(true)
      }
      tx.onerror = () => {
        db.close()
        indexedDbHydrated = false
        resolve(false)
      }
      tx.onabort = () => {
        db.close()
        indexedDbHydrated = false
        resolve(false)
      }
    } catch {
      db.close()
      indexedDbHydrated = false
      resolve(false)
    }
  })
}

// ─── Server / Bundled Static JSON Loaders ───────────────────
async function readPublicQuranFileOnServer<T>(fileName: string): Promise<T | null> {
  if (
    typeof window !== 'undefined' ||
    typeof process === 'undefined' ||
    !process.versions?.node
  ) {
    return null
  }
  try {
    const fsModName = 'node:' + 'fs/promises'
    const pathModName = 'node:' + 'path'
    const fsMod = (await import(
      /* webpackIgnore: true */ fsModName
    )) as typeof import('node:fs/promises')
    const pathMod = (await import(
      /* webpackIgnore: true */ pathModName
    )) as typeof import('node:path')
    const fullPath = pathMod.join(process.cwd(), 'public', 'quran', fileName)
    const raw = await fsMod.readFile(fullPath, 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function fetchBundledPublicJson<T>(publicPath: string): Promise<T | null> {
  if (typeof fetch === 'undefined') return null
  try {
    const res = await fetch(publicPath, { cache: 'force-cache' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function loadOfflineQuranIndex(): Promise<OfflineQuranIndexFile | null> {
  if (memoryIndex) return memoryIndex
  if (pendingIndexPromise) return pendingIndexPromise

  pendingIndexPromise = (async () => {
    const fromIdb = await idbGet<OfflineQuranIndexFile>('meta', 'index')
    if (fromIdb && Array.isArray(fromIdb.surahs) && fromIdb.surahs.length === 114) {
      memoryIndex = fromIdb
      indexedDbHydrated = true
      requestPersistentStorageOnce()
      if (lastLoadSource === 'unloaded') lastLoadSource = 'indexeddb'
      return fromIdb
    }

    const fromDisk = await readPublicQuranFileOnServer<OfflineQuranIndexFile>('index.json')
    if (fromDisk && Array.isArray(fromDisk.surahs) && fromDisk.surahs.length === 114) {
      memoryIndex = fromDisk
      if (lastLoadSource === 'unloaded') lastLoadSource = 'bundled-json'
      return fromDisk
    }

    const fromFetch = await fetchBundledPublicJson<OfflineQuranIndexFile>(OFFLINE_QURAN_INDEX_PATH)
    if (fromFetch && Array.isArray(fromFetch.surahs) && fromFetch.surahs.length === 114) {
      memoryIndex = fromFetch
      if (lastLoadSource === 'unloaded') lastLoadSource = 'bundled-json'
      return fromFetch
    }

    return null
  })()

  try {
    return await pendingIndexPromise
  } finally {
    pendingIndexPromise = null
  }
}

export async function loadOfflineQuranCorpus(): Promise<OfflineQuranCorpusFile | null> {
  // TODO(H2): Full corpus load (114 surahs, ~6,236 ayahs) blocks the main thread
  // during JSON.parse and full-RAM retention. Prefer hydrateOfflineQuranToIndexedDbChunked()
  // for initial hydration; keep this function for per-surah reads once data is in IndexedDB.
  if (memoryCorpus) {
    lastLoadSource = 'memory'
    return memoryCorpus
  }
  if (pendingCorpusPromise) return pendingCorpusPromise

  pendingCorpusPromise = (async () => {
    // 1. Try server-side local bundled file (Node/Bun/Next.js SSR & tests)
    const fromDisk = await readPublicQuranFileOnServer<OfflineQuranCorpusFile>(
      'quran-uthmani-ms.json'
    )
    if (fromDisk && Array.isArray(fromDisk.surahs) && fromDisk.surahs.length === 114) {
      memoryCorpus = fromDisk
      lastLoadSource = 'bundled-json'
      return fromDisk
    }

    // 2. Try bundled static JSON in browser/Capacitor (served from local bundle / SW cache)
    const fromFetch = await fetchBundledPublicJson<OfflineQuranCorpusFile>(
      OFFLINE_QURAN_CORPUS_PATH
    )
    if (fromFetch && Array.isArray(fromFetch.surahs) && fromFetch.surahs.length === 114) {
      memoryCorpus = fromFetch
      lastLoadSource = 'bundled-json'
      // Hydrate IndexedDB in the background so per-surah lookups persist offline
      const indexData = await loadOfflineQuranIndex()
      if (indexData) {
        void idbWriteCorpus(indexData, fromFetch)
      }
      return fromFetch
    }

    return null
  })()

  try {
    return await pendingCorpusPromise
  } finally {
    pendingCorpusPromise = null
  }
}

/**
 * Hydrates all 114 surahs from the bundled JSON into IndexedDB and returns status.
 */
export async function hydrateOfflineQuranToIndexedDb(): Promise<OfflineQuranStatus> {
  const [indexData, corpusData] = await Promise.all([
    loadOfflineQuranIndex(),
    loadOfflineQuranCorpus(),
  ])
  if (indexData && corpusData) {
    await idbWriteCorpus(indexData, corpusData)
  }
  return getOfflineQuranStatus()
}

// ─── Conservative chunked hydration (H2) ───────────────────────────────
// Avoids blocking the main thread when hydrating all 114 surahs into
// IndexedDB by writing surahs in chunks and yielding between chunks.
// Does NOT use a Web Worker (too risky for this refactor — see TODO above).

export const CORPUS_CHUNK_SIZE = 10 // surahs per IndexedDB write chunk

function yieldToMain(): Promise<void> {
  if (typeof requestIdleCallback !== 'undefined') {
    return new Promise((resolve) => {
      requestIdleCallback(() => resolve(), { timeout: 50 })
    })
  }
  return new Promise((resolve) => setTimeout(resolve, 0))
}

/**
 * Chunked IndexedDB hydration: writes all 114 surahs in chunks of
 * CORPUS_CHUNK_SIZE, yielding to the main thread between chunks so the
 * UI stays responsive. The initial JSON.parse of the full corpus remains
 * one blocking call (no streaming JSON parser), but IDB writes and RAM
 * retention are chunked to reduce main-thread stalls.
 */
export async function hydrateOfflineQuranToIndexedDbChunked(): Promise<OfflineQuranStatus> {
  const [indexData, corpusData] = await Promise.all([
    loadOfflineQuranIndex(),
    loadOfflineQuranCorpus(),
  ])
  if (!indexData || !corpusData) {
    return getOfflineQuranStatus()
  }

  const db = await openOfflineQuranDb()
  if (!db) {
    indexedDbHydrated = false
    return getOfflineQuranStatus()
  }

  try {
    // Write meta (index + corpusMeta) + clear surahs in one transaction
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['meta', 'surahs'], 'readwrite')
      tx.objectStore('meta').put(indexData, 'index')
      tx.objectStore('meta').put(corpusData.meta, 'corpusMeta')
      tx.objectStore('surahs').clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('IDB meta write failed'))
      tx.onabort = () => reject(tx.error ?? new Error('IDB meta write aborted'))
    })

    // Write surahs in chunks, yielding to main thread between chunks
    const total = corpusData.surahs.length
    for (let start = 0; start < total; start += CORPUS_CHUNK_SIZE) {
      const end = Math.min(start + CORPUS_CHUNK_SIZE, total)
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('surahs', 'readwrite')
        const store = tx.objectStore('surahs')
        for (let i = start; i < end; i++) {
          store.put(corpusData.surahs[i], i + 1)
        }
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('IDB surah write failed'))
        tx.onabort = () => reject(tx.error ?? new Error('IDB surah write aborted'))
      })
      await yieldToMain()
    }

    db.close()
    indexedDbHydrated = true
    requestPersistentStorageOnce()
  } catch {
    db.close()
    indexedDbHydrated = false
  }

  return getOfflineQuranStatus()
}

export async function getOfflineQuranStatus(): Promise<OfflineQuranStatus> {
  const indexData = await loadOfflineQuranIndex()
  const ready = Boolean(indexData && indexData.totalSurahs === 114 && indexData.totalAyahs === 6236)
  const compliance = indexData?.compliance ?? DEFAULT_COMPLIANCE

  return {
    ready,
    hydratedInIndexedDb: indexedDbHydrated,
    source: memoryCorpus ? 'memory' : lastLoadSource,
    totalSurahs: indexData?.totalSurahs ?? 0,
    totalAyahs: indexData?.totalAyahs ?? 0,
    script: indexData?.arabicEdition?.script ?? 'Rasm Uthmani',
    translationLabel: 'Terjemahan Bahasa Melayu (Basmeih)',
    rumiTransliterationIncluded: false,
    kdnAkta326Status: compliance.kdnAkta326Status,
    jakimTafsirStatus: compliance.jakimTafsirStatus,
  }
}

// ─── Offline Query APIs (Zero Network Required) ─────────────
function buildSurahObject(surahNumber: number, entry?: OfflineSurahIndexEntry): OfflineQuranSurah {
  const localMeta = SURAH_LIST.find((s) => s.id === surahNumber)
  return {
    number: surahNumber,
    name: entry?.ar || localMeta?.name || '',
    englishName: entry?.en || localMeta?.nameEn || '',
    malayName: localMeta?.nameMs || entry?.en || '',
    numberOfAyahs: entry?.c || localMeta?.versesCount || 0,
    revelationType: entry?.t || localMeta?.revelationType || 'Meccan',
    juz: entry?.j || localMeta?.juz || [],
  }
}

function getSajdaSet(indexData: OfflineQuranIndexFile | null): Set<string> {
  const set = new Set<string>()
  if (indexData?.sajda) {
    for (const [s, a] of indexData.sajda) {
      set.add(`${s}:${a}`)
    }
  }
  return set
}

function mapTuplesToAyahs(
  surahNumber: number,
  startAbsolute: number,
  tuples: CompactAyahTuple[],
  sajdaSet: Set<string>,
  reciter: string
): OfflineQuranAyah[] {
  return tuples.map(([arabicText, translationMs], idx) => {
    const numberInSurah = idx + 1
    const absNumber = startAbsolute + idx
    return {
      number: absNumber,
      numberInSurah,
      surahNumber,
      text: stripLeadingBismillah(arabicText, surahNumber, numberInSurah),
      translationMs,
      translationEn: '',
      audioUrl: `https://cdn.islamic.network/quran/audio/128/${reciter}/${absNumber}.mp3`,
      sajda: sajdaSet.has(`${surahNumber}:${numberInSurah}`),
    }
  })
}

export async function getOfflineSurah(
  surahNumber: number,
  reciter: string = 'ar.alafasy'
): Promise<{ surah: OfflineQuranSurah; ayahs: OfflineQuranAyah[] } | null> {
  if (surahNumber < 1 || surahNumber > 114) return null

  const indexData = await loadOfflineQuranIndex()
  const entry = indexData?.surahs[surahNumber - 1]
  const sajdaSet = getSajdaSet(indexData)

  // Fast path: check single surah directly in IndexedDB if corpus not in RAM
  if (!memoryCorpus) {
    const idbTuples = await idbGet<CompactAyahTuple[]>('surahs', surahNumber)
    if (Array.isArray(idbTuples) && idbTuples.length > 0 && entry) {
      indexedDbHydrated = true
      lastLoadSource = 'indexeddb'
      return {
        surah: buildSurahObject(surahNumber, entry),
        ayahs: mapTuplesToAyahs(surahNumber, entry.s, idbTuples, sajdaSet, reciter),
      }
    }
  }

  const corpus = await loadOfflineQuranCorpus()
  if (!corpus || !entry) return null

  const tuples = corpus.surahs[surahNumber - 1]
  if (!Array.isArray(tuples) || tuples.length === 0) return null

  return {
    surah: buildSurahObject(surahNumber, entry),
    ayahs: mapTuplesToAyahs(surahNumber, entry.s, tuples, sajdaSet, reciter),
  }
}

export async function getOfflineAyahByNumber(
  absoluteNumber: number,
  reciter: string = 'ar.alafasy'
): Promise<OfflineQuranAyah | null> {
  if (absoluteNumber < 1 || absoluteNumber > 6236) return null
  const indexData = await loadOfflineQuranIndex()
  if (!indexData) return null

  for (const entry of indexData.surahs) {
    if (absoluteNumber >= entry.s && absoluteNumber < entry.s + entry.c) {
      const surahRes = await getOfflineSurah(entry.n, reciter)
      if (!surahRes) return null
      return surahRes.ayahs[absoluteNumber - entry.s] ?? null
    }
  }
  return null
}

export async function getOfflineJuz(
  juzNumber: number,
  juzRange: { startSurah: number; startAyah: number; endSurah: number; endAyah: number },
  reciter: string = 'ar.alafasy'
): Promise<{ surahs: OfflineQuranSurah[]; ayahs: OfflineQuranAyah[] } | null> {
  if (juzNumber < 1 || juzNumber > 30) return null
  const corpus = await loadOfflineQuranCorpus()
  const indexData = await loadOfflineQuranIndex()
  if (!corpus || !indexData) return null

  const sajdaSet = getSajdaSet(indexData)
  const surahs: OfflineQuranSurah[] = []
  const ayahs: OfflineQuranAyah[] = []

  for (let s = juzRange.startSurah; s <= juzRange.endSurah; s++) {
    const entry = indexData.surahs[s - 1]
    const tuples = corpus.surahs[s - 1]
    if (!entry || !tuples) continue

    surahs.push(buildSurahObject(s, entry))

    const startIdx = s === juzRange.startSurah ? juzRange.startAyah - 1 : 0
    const endIdx = s === juzRange.endSurah ? juzRange.endAyah - 1 : tuples.length - 1

    for (let i = startIdx; i <= endIdx && i < tuples.length; i++) {
      const [arabicText, translationMs] = tuples[i]
      const numberInSurah = i + 1
      const absNumber = entry.s + i
      ayahs.push({
        number: absNumber,
        numberInSurah,
        surahNumber: s,
        text: stripLeadingBismillah(arabicText, s, numberInSurah),
        translationMs,
        translationEn: '',
        audioUrl: `https://cdn.islamic.network/quran/audio/128/${reciter}/${absNumber}.mp3`,
        sajda: sajdaSet.has(`${s}:${numberInSurah}`),
      })
    }
  }

  return ayahs.length > 0 ? { surahs, ayahs } : null
}

export async function getOfflinePage(
  pageNumber: number,
  reciter: string = 'ar.alafasy'
): Promise<OfflineQuranAyah[] | null> {
  if (pageNumber < 1 || pageNumber > 604) return null
  const indexData = await loadOfflineQuranIndex()
  const corpus = await loadOfflineQuranCorpus()
  if (!indexData || !corpus || !Array.isArray(indexData.pages) || indexData.pages.length < pageNumber) {
    return null
  }

  const [startSurah, startAyah] = indexData.pages[pageNumber - 1]
  const nextPage = indexData.pages[pageNumber]
  const endSurah = nextPage ? nextPage[0] : 114
  const endAyahExclusive = nextPage ? nextPage[1] : null

  const sajdaSet = getSajdaSet(indexData)
  const ayahs: OfflineQuranAyah[] = []

  for (let s = startSurah; s <= endSurah; s++) {
    const entry = indexData.surahs[s - 1]
    const tuples = corpus.surahs[s - 1]
    if (!entry || !tuples) continue

    const startIdx = s === startSurah ? startAyah - 1 : 0
    const endIdx =
      s === endSurah && endAyahExclusive !== null
        ? endAyahExclusive - 2
        : tuples.length - 1

    for (let i = startIdx; i <= endIdx && i < tuples.length; i++) {
      const [arabicText, translationMs] = tuples[i]
      const numberInSurah = i + 1
      const absNumber = entry.s + i
      ayahs.push({
        number: absNumber,
        numberInSurah,
        surahNumber: s,
        text: stripLeadingBismillah(arabicText, s, numberInSurah),
        translationMs,
        translationEn: '',
        audioUrl: `https://cdn.islamic.network/quran/audio/128/${reciter}/${absNumber}.mp3`,
        sajda: sajdaSet.has(`${s}:${numberInSurah}`),
      })
    }
  }

  return ayahs.length > 0 ? ayahs : null
}

export async function getOfflinePageList(): Promise<
  Array<{ number: number; startSurah: number; startAyah: number }>
> {
  const indexData = await loadOfflineQuranIndex()
  if (!indexData || !Array.isArray(indexData.pages)) return []
  return indexData.pages.map(([startSurah, startAyah], idx) => ({
    number: idx + 1,
    startSurah,
    startAyah,
  }))
}

function stripArabicDiacritics(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

export async function searchOfflineQuran(
  query: string,
  language: 'ar' | 'ms' = 'ms',
  limit: number = 50,
  reciter: string = 'ar.alafasy'
): Promise<OfflineQuranAyah[]> {
  const trimmed = query.trim()
  if (!trimmed) return []

  const indexData = await loadOfflineQuranIndex()
  const corpus = await loadOfflineQuranCorpus()
  if (!indexData || !corpus) return []

  const sajdaSet = getSajdaSet(indexData)
  const normalizedQuery =
    language === 'ar' ? stripArabicDiacritics(trimmed) : trimmed.toLowerCase()
  const results: OfflineQuranAyah[] = []

  for (let sIdx = 0; sIdx < corpus.surahs.length; sIdx++) {
    const entry = indexData.surahs[sIdx]
    const tuples = corpus.surahs[sIdx]
    if (!entry || !tuples) continue

    for (let i = 0; i < tuples.length; i++) {
      const [rawArabicText, translationMs] = tuples[i]
      const numberInSurah = i + 1
      const arabicText = stripLeadingBismillah(rawArabicText, entry.n, numberInSurah)
      const hay =
        language === 'ar'
          ? stripArabicDiacritics(arabicText)
          : translationMs.toLowerCase()

      if (hay.includes(normalizedQuery)) {
        const absNumber = entry.s + i
        results.push({
          number: absNumber,
          numberInSurah,
          surahNumber: entry.n,
          text: arabicText,
          translationMs,
          translationEn: '',
          audioUrl: `https://cdn.islamic.network/quran/audio/128/${reciter}/${absNumber}.mp3`,
          sajda: sajdaSet.has(`${entry.n}:${numberInSurah}`),
        })
        if (results.length >= limit) return results
      }
    }
  }

  return results
}

