import { describe, it, expect, beforeEach, afterEach } from 'bun:test'
import {
  expandShorthandToTadabburNote,
  detectLinkedVerses,
  loadTadabburNotes,
  saveTadabburNote,
  deleteTadabburNote,
  exportTadabburNotesJson,
  TADABBUR_NOTES_STORAGE_KEY,
  type TadabburNote,
} from '../src/lib/ai-edge/tadabbur-foresight'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

describe('tadabbur-foresight', () => {
  const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window')

  beforeEach(() => {
    const storage = createMemoryStorage()
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor)
    } else {
      delete (globalThis as { window?: unknown }).window
    }
  })

  it('expands comma/newline/semicolon shorthand into structured Malay notes', () => {
    const result = expandShorthandToTadabburNote({
      title: 'Khutbah Jumaat',
      shorthand: '- jaga solat awal waktu\nkurangkan mengumpat; perbanyakkan selawat, 2:255',
      khutbahTitle: 'Keutamaan Amanah',
    })

    expect(result.generatedBy).toBe('local-structured')
    expect(result.title).toBe('Khutbah Jumaat')
    expect(result.summaryPoints).toHaveLength(4)
    expect(result.summaryPoints[0]).toBe('Jaga solat awal waktu.')
    expect(result.actionChecklist.length).toBeGreaterThanOrEqual(3)
    expect(result.markdown).toContain('# Khutbah Jumaat')
    expect(result.markdown).toContain('## Ringkasan Isi')
    expect(result.markdown).toContain('## Langkah Muhasabah')
    expect(result.markdown).toContain('## Ayat & Surah Berkaitan')
  })

  it('auto-detects explicit numeric and named surah references', () => {
    const verses = detectLinkedVerses('Rujuk 2:255, Al-Kahfi 10 dan Surah Yasin sebelum tidur')
    expect(verses.some((v) => v.surahId === 2 && v.ayahNumber === 255)).toBe(true)
    expect(verses.some((v) => v.surahId === 18 && v.ayahNumber === 10)).toBe(true)
    expect(verses.some((v) => v.surahId === 36)).toBe(true)
  })

  it('round-trips and deletes notes in localStorage', () => {
    const expanded = expandShorthandToTadabburNote({
      shorthand: 'sabar hadapi ujian, Al-Baqarah 153',
    })
    const note: TadabburNote = {
      ...expanded,
      id: 'note-1',
      shorthand: 'sabar hadapi ujian, Al-Baqarah 153',
      createdAt: '2026-12-30T03:00:00.000Z',
    }

    saveTadabburNote(note)
    const loaded = loadTadabburNotes()
    expect(loaded).toHaveLength(1)
    expect(loaded[0].id).toBe('note-1')

    const raw = (globalThis as { window: { localStorage: Storage } }).window.localStorage.getItem(
      TADABBUR_NOTES_STORAGE_KEY
    )
    expect(raw).not.toBeNull()

    const exported = JSON.parse(exportTadabburNotesJson(loaded))
    expect(exported.count).toBe(1)
    expect(exported.schema).toBe('qp-tadabbur-foresight-v1')

    const afterDelete = deleteTadabburNote('note-1')
    expect(afterDelete).toHaveLength(0)
    expect(loadTadabburNotes()).toHaveLength(0)
  })
})
