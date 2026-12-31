// ─── Per-Surah & Per-Juzuk Quran Audio Download Manager ─────────────────────
// Uses Cache API (`quran-audio-offline-v1`, integrated with `public/sw.js`)
// and IndexedDB metadata (with localStorage/memory fallback) so downloaded
// recitations play 100% offline.

import { SURAH_LIST } from './data'

export const QURAN_AUDIO_OFFLINE_CACHE = 'quran-audio-offline-v1'
export const QURAN_AUDIO_META_DB = 'quranpulse_audio_downloads_v1'
export const QURAN_AUDIO_META_LS_KEY = 'quranpulse_audio_downloads_meta_v1'
export const DEFAULT_RECITER_ID = 'ar.alafasy'
const ESTIMATED_BYTES_PER_AYAH = 46 * 1024 // ~46 KB average per ayah at 128kbps

// ─── Blob URL lifecycle management ─────────────────────────────────────
// Tracks every object URL created via createAudioObjectUrl so they can be
// revoked on audio-element unmount, track switch, or manager teardown,
// preventing Blob URL memory leaks (each unrevoked URL pins the Blob in memory).
const createdAudioObjectUrls = new Set<string>()

/**
 * Creates a Blob URL for audio playback and registers it for later revocation.
 * Always pair with revokeAudioObjectUrl(url) when the audio element unmounts
 * or the track switches, or call revokeAllAudioObjectUrls() on teardown.
 */
export function createAudioObjectUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob)
  createdAudioObjectUrls.add(url)
  return url
}

/**
 * Revokes a single previously created audio Blob URL and unregisters it.
 * Safe to call on an already-revoked or unknown URL (no-op).
 */
export function revokeAudioObjectUrl(url: string): void {
  if (createdAudioObjectUrls.has(url)) {
    URL.revokeObjectURL(url)
    createdAudioObjectUrls.delete(url)
  }
}

/**
 * Revokes every tracked audio Blob URL and clears the registry.
 * Call on component unmount, reciter/track switch, or manager disposal.
 */
export function revokeAllAudioObjectUrls(): void {
  for (const url of createdAudioObjectUrls) {
    URL.revokeObjectURL(url)
  }
  createdAudioObjectUrls.clear()
}

export interface JuzAyahBoundary {
  number: number
  startSurah: number
  startAyah: number
  endSurah: number
  endAyah: number
}

export const JUZ_BOUNDARIES: JuzAyahBoundary[] = [
  { number: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141 },
  { number: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252 },
  { number: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92 },
  { number: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23 },
  { number: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147 },
  { number: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81 },
  { number: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110 },
  { number: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87 },
  { number: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40 },
  { number: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92 },
  { number: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5 },
  { number: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52 },
  { number: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52 },
  { number: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128 },
  { number: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74 },
  { number: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135 },
  { number: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78 },
  { number: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20 },
  { number: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55 },
  { number: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45 },
  { number: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30 },
  { number: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27 },
  { number: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31 },
  { number: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46 },
  { number: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37 },
  { number: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30 },
  { number: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29 },
  { number: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12 },
  { number: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50 },
  { number: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6 },
]

export interface AudioDownloadRecord {
  id: string // e.g. "surah:ar.alafasy:1" or "juz:ar.alafasy:30"
  kind: 'surah' | 'juz'
  targetNumber: number // 1..114 for surah, 1..30 for juz
  reciter: string
  downloadedAyahs: number
  totalAyahs: number
  bytesDownloaded: number
  complete: boolean
  updatedAt: number
}

export interface AudioDownloadProgress {
  kind: 'surah' | 'juz'
  targetNumber: number
  reciter: string
  completed: number
  total: number
  percent: number
  bytesDownloaded: number
  failedCount: number
}

export interface AudioStorageSummary {
  reciter: string
  downloadedSurahCount: number
  downloadedJuzCount: number
  downloadedAyahCount: number
  totalBytes: number
  records: AudioDownloadRecord[]
}

export interface AudioDownloadOptions {
  reciter?: string
  concurrency?: number
  signal?: AbortSignal
  onProgress?: (progress: AudioDownloadProgress) => void
}

// ─── Range & URL Helpers ────────────────────────────────────
export function getAbsoluteAyahNumberForRange(surahNumber: number, ayahInSurah: number): number {
  let offset = 0
  for (let i = 0; i < surahNumber - 1 && i < SURAH_LIST.length; i++) {
    offset += SURAH_LIST[i].versesCount
  }
  return offset + ayahInSurah
}

export function getSurahAyahRange(surahNumber: number): {
  start: number
  end: number
  count: number
} {
  const info = SURAH_LIST.find((s) => s.id === surahNumber)
  if (!info) {
    throw new Error(`Invalid surah number: ${surahNumber}`)
  }
  const start = getAbsoluteAyahNumberForRange(surahNumber, 1)
  return {
    start,
    end: start + info.versesCount - 1,
    count: info.versesCount,
  }
}

export function getJuzAyahRange(juzNumber: number): {
  start: number
  end: number
  count: number
  surahs: number[]
} {
  const boundary = JUZ_BOUNDARIES.find((j) => j.number === juzNumber)
  if (!boundary) {
    throw new Error(`Invalid juz number: ${juzNumber}`)
  }
  const start = getAbsoluteAyahNumberForRange(boundary.startSurah, boundary.startAyah)
  const end = getAbsoluteAyahNumberForRange(boundary.endSurah, boundary.endAyah)
  const surahs: number[] = []
  for (let s = boundary.startSurah; s <= boundary.endSurah; s++) {
    surahs.push(s)
  }
  return {
    start,
    end,
    count: end - start + 1,
    surahs,
  }
}

export function getAyahAudioUrl(
  absoluteAyah: number,
  reciter: string = DEFAULT_RECITER_ID
): string {
  return `https://cdn.islamic.network/quran/audio/128/${reciter}/${absoluteAyah}.mp3`
}

export function estimateSurahSizeBytes(surahNumber: number): number {
  return getSurahAyahRange(surahNumber).count * ESTIMATED_BYTES_PER_AYAH
}

export function estimateJuzSizeBytes(juzNumber: number): number {
  return getJuzAyahRange(juzNumber).count * ESTIMATED_BYTES_PER_AYAH
}

export function formatBytesCompact(bytes: number): string {
  if (bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// ─── Metadata Persistence (IndexedDB + localStorage/memory fallback) ────────
let memoryRecords = new Map<string, AudioDownloadRecord>()

function makeRecordId(kind: 'surah' | 'juz', reciter: string, targetNumber: number): string {
  return `${kind}:${reciter}:${targetNumber}`
}

function openAudioMetaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(QURAN_AUDIO_META_DB, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('downloads')) {
          db.createObjectStore('downloads', { keyPath: 'id' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

function syncLocalStorageFromMemory(): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(
      QURAN_AUDIO_META_LS_KEY,
      JSON.stringify(Array.from(memoryRecords.values()))
    )
  } catch {
    // Ignore storage quota errors
  }
}

function loadMemoryFromLocalStorage(): void {
  try {
    if (typeof localStorage === 'undefined') return
    const raw = localStorage.getItem(QURAN_AUDIO_META_LS_KEY)
    if (!raw) return
    const list = JSON.parse(raw) as AudioDownloadRecord[]
    if (Array.isArray(list)) {
      memoryRecords = new Map(list.map((r) => [r.id, r]))
    }
  } catch {
    // Ignore corrupt JSON
  }
}

async function readAllMetaRecords(): Promise<AudioDownloadRecord[]> {
  const db = await openAudioMetaDb()
  if (db) {
    const fromDb = await new Promise<AudioDownloadRecord[] | null>((resolve) => {
      try {
        const tx = db.transaction('downloads', 'readonly')
        const req = tx.objectStore('downloads').getAll()
        req.onsuccess = () => resolve((req.result as AudioDownloadRecord[]) || [])
        req.onerror = () => resolve(null)
        tx.oncomplete = () => db.close()
      } catch {
        db.close()
        resolve(null)
      }
    })
    if (fromDb) {
      memoryRecords = new Map(fromDb.map((r) => [r.id, r]))
      return fromDb
    }
  }

  if (memoryRecords.size === 0) {
    loadMemoryFromLocalStorage()
  }
  return Array.from(memoryRecords.values())
}

async function saveMetaRecord(record: AudioDownloadRecord): Promise<void> {
  memoryRecords.set(record.id, record)
  syncLocalStorageFromMemory()

  const db = await openAudioMetaDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction('downloads', 'readwrite')
      tx.objectStore('downloads').put(record)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

async function deleteMetaRecord(id: string): Promise<void> {
  memoryRecords.delete(id)
  syncLocalStorageFromMemory()

  const db = await openAudioMetaDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction('downloads', 'readwrite')
      tx.objectStore('downloads').delete(id)
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => {
        db.close()
        resolve()
      }
    } catch {
      db.close()
      resolve()
    }
  })
}

export function clearAudioManagerMemoryState(): void {
  memoryRecords.clear()
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(QURAN_AUDIO_META_LS_KEY)
    }
  } catch {
    // Ignore
  }
}

// ─── Cache API Helpers ──────────────────────────────────────
async function openAudioCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null
  try {
    return await caches.open(QURAN_AUDIO_OFFLINE_CACHE)
  } catch {
    return null
  }
}

export async function isAyahAudioCached(
  absoluteAyah: number,
  reciter: string = DEFAULT_RECITER_ID
): Promise<boolean> {
  const cache = await openAudioCache()
  if (!cache) return false
  const url = getAyahAudioUrl(absoluteAyah, reciter)
  const match = await cache.match(url)
  return Boolean(match)
}

async function downloadAyahRange(
  kind: 'surah' | 'juz',
  targetNumber: number,
  range: { start: number; end: number; count: number },
  options: AudioDownloadOptions = {}
): Promise<AudioDownloadRecord> {
  const reciter = options.reciter || DEFAULT_RECITER_ID
  const concurrency = Math.max(1, Math.min(options.concurrency ?? 4, 8))
  const signal = options.signal

  const cache = await openAudioCache()
  const ayahNumbers: number[] = []
  for (let a = range.start; a <= range.end; a++) {
    ayahNumbers.push(a)
  }

  let completed = 0
  let failedCount = 0
  let bytesDownloaded = 0
  let cursor = 0

  const emitProgress = () => {
    options.onProgress?.({
      kind,
      targetNumber,
      reciter,
      completed,
      total: range.count,
      percent: range.count > 0 ? Math.round((completed / range.count) * 100) : 100,
      bytesDownloaded,
      failedCount,
    })
  }

  emitProgress()

  async function worker() {
    while (cursor < ayahNumbers.length) {
      if (signal?.aborted) {
        throw new DOMException('Muat turun dibatalkan', 'AbortError')
      }
      const idx = cursor++
      const absAyah = ayahNumbers[idx]
      const url = getAyahAudioUrl(absAyah, reciter)

      try {
        if (cache) {
          const existing = await cache.match(url)
          if (existing) {
            const lenHeader = existing.headers.get('content-length')
            bytesDownloaded += lenHeader ? Number(lenHeader) || ESTIMATED_BYTES_PER_AYAH : ESTIMATED_BYTES_PER_AYAH
            completed++
            emitProgress()
            continue
          }
        }

        const response = await fetch(url, { signal })
        if (!response.ok || response.status !== 200) {
          failedCount++
          continue
        }

        const clonedForSize = response.clone()
        const buf = await clonedForSize.arrayBuffer()
        bytesDownloaded += buf.byteLength

        if (cache) {
          await cache.put(url, response)
        }
        completed++
        emitProgress()
      } catch (err) {
        if (signal?.aborted || (err as { name?: string })?.name === 'AbortError') {
          throw err
        }
        failedCount++
        emitProgress()
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))

  const record: AudioDownloadRecord = {
    id: makeRecordId(kind, reciter, targetNumber),
    kind,
    targetNumber,
    reciter,
    downloadedAyahs: completed,
    totalAyahs: range.count,
    bytesDownloaded,
    complete: completed === range.count && failedCount === 0,
    updatedAt: Date.now(),
  }

  if (completed > 0) {
    await saveMetaRecord(record)
  }

  return record
}

// ─── Public Audio Download Manager API ──────────────────────
export async function downloadSurahAudio(
  surahNumber: number,
  options?: AudioDownloadOptions
): Promise<AudioDownloadRecord> {
  const range = getSurahAyahRange(surahNumber)
  return downloadAyahRange('surah', surahNumber, range, options)
}

export async function downloadJuzAudio(
  juzNumber: number,
  options?: AudioDownloadOptions
): Promise<AudioDownloadRecord> {
  const range = getJuzAyahRange(juzNumber)
  return downloadAyahRange('juz', juzNumber, range, options)
}

export async function deleteSurahAudio(
  surahNumber: number,
  reciter: string = DEFAULT_RECITER_ID
): Promise<void> {
  const range = getSurahAyahRange(surahNumber)
  const cache = await openAudioCache()
  if (cache) {
    for (let a = range.start; a <= range.end; a++) {
      await cache.delete(getAyahAudioUrl(a, reciter))
    }
  }
  await deleteMetaRecord(makeRecordId('surah', reciter, surahNumber))
}

export async function deleteJuzAudio(
  juzNumber: number,
  reciter: string = DEFAULT_RECITER_ID
): Promise<void> {
  const range = getJuzAyahRange(juzNumber)
  const cache = await openAudioCache()
  if (cache) {
    for (let a = range.start; a <= range.end; a++) {
      await cache.delete(getAyahAudioUrl(a, reciter))
    }
  }
  await deleteMetaRecord(makeRecordId('juz', reciter, juzNumber))
}

export async function clearAllDownloadedAudio(reciter?: string): Promise<void> {
  const all = await readAllMetaRecords()
  const targets = reciter ? all.filter((r) => r.reciter === reciter) : all

  const cache = await openAudioCache()
  if (cache) {
    if (!reciter && typeof caches !== 'undefined') {
      await caches.delete(QURAN_AUDIO_OFFLINE_CACHE)
    } else {
      for (const rec of targets) {
        const range =
          rec.kind === 'surah'
            ? getSurahAyahRange(rec.targetNumber)
            : getJuzAyahRange(rec.targetNumber)
        for (let a = range.start; a <= range.end; a++) {
          await cache.delete(getAyahAudioUrl(a, rec.reciter))
        }
      }
    }
  }

  for (const rec of targets) {
    await deleteMetaRecord(rec.id)
  }
}

export async function getAudioStorageSummary(
  reciter: string = DEFAULT_RECITER_ID
): Promise<AudioStorageSummary> {
  const all = await readAllMetaRecords()
  const records = all.filter((r) => r.reciter === reciter)
  const downloadedSurahCount = records.filter((r) => r.kind === 'surah' && r.complete).length
  const downloadedJuzCount = records.filter((r) => r.kind === 'juz' && r.complete).length
  const downloadedAyahCount = records.reduce((sum, r) => sum + r.downloadedAyahs, 0)
  const totalBytes = records.reduce((sum, r) => sum + r.bytesDownloaded, 0)

  return {
    reciter,
    downloadedSurahCount,
    downloadedJuzCount,
    downloadedAyahCount,
    totalBytes,
    records,
  }
}

