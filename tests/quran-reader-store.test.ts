import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  useQuranReaderStore,
  exportQuranReaderData,
  importQuranReaderData,
  makeAyahNoteKey,
} from '@/stores/quran-reader-store'

const originalLocalStorage = globalThis.localStorage

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(k: string) { return map.has(k) ? map.get(k)! : null },
    key(i: number) { return Array.from(map.keys())[i] ?? null },
    removeItem(k: string) { map.delete(k) },
    setItem(k: string, v: string) { map.set(k, String(v)) },
  }
}

function resetStoreState() {
  useQuranReaderStore.setState({
    lastReadSurah: 1,
    lastReadAyah: 1,
    lastReadUpdatedAt: 0,
    khatamPlan: null,
    dailyAyahLogs: {},
    ayahNotes: {},
    autoScrollEnabled: false,
    autoScrollSpeed: 'sederhana',
    landscapeFullscreen: false,
    muallimEnabled: false,
    muallimPauseMultiplier: 1,
    ayahRepeatCount: 1,
    hafazanGoals: [],
    activeHafazanGoalId: null,
    quizHistory: [],
  })
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
  resetStoreState()
})

afterEach(() => {
  resetStoreState()
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  })
})

describe('useQuranReaderStore & JSON Export/Import', () => {
  test('saves and deletes local tadabbur notes per ayah without login', () => {
    const store = useQuranReaderStore.getState()
    store.saveAyahNote(18, 10, 'Doa Ashabul Kahfi memohon rahmat dan petunjuk.')

    const key = makeAyahNoteKey(18, 10)
    expect(useQuranReaderStore.getState().ayahNotes[key]?.text).toContain('Ashabul Kahfi')

    store.deleteAyahNote(18, 10)
    expect(useQuranReaderStore.getState().ayahNotes[key]).toBeUndefined()
  })

  test('clamps revision repeat count strictly within 1..20', () => {
    const store = useQuranReaderStore.getState()
    store.setAyahRepeatCount(20)
    expect(useQuranReaderStore.getState().ayahRepeatCount).toBe(20)
    store.setAyahRepeatCount(99)
    expect(useQuranReaderStore.getState().ayahRepeatCount).toBe(20)
    store.setAyahRepeatCount(0)
    expect(useQuranReaderStore.getState().ayahRepeatCount).toBe(1)
  })

  test('creates custom-order Hafazan goal and updates resume session position', () => {
    const store = useQuranReaderStore.getState()
    const goal = store.createHafazanGoal('Pilihan Jumaat', [67, 36, 18])
    expect(goal).not.toBeNull()
    expect(goal?.surahIds).toEqual([67, 36, 18])
    expect(goal?.currentSurahId).toBe(67)

    store.updateHafazanGoalProgress(goal!.id, 36, 12, true)
    const updated = useQuranReaderStore.getState().hafazanGoals[0]
    expect(updated.currentSurahId).toBe(36)
    expect(updated.currentAyah).toBe(12)
    expect(updated.completedAyahKeys).toContain('36:12')
  })

  test('round-trips exportQuranReaderData and importQuranReaderData (standalone & nested)', () => {
    const store = useQuranReaderStore.getState()
    store.setLastReadPosition(36, 58)
    store.startKhatamPlan('khatam-120', undefined, '2026-12-01')
    store.logAyahsRead(12, '2026-12-28')
    store.saveAyahNote(36, 58, 'Salam sejahtera dari Tuhan Yang Maha Penyayang.')
    store.setMuallimEnabled(true)
    store.setMuallimPauseMultiplier(1.5)
    store.setAyahRepeatCount(7)
    store.createHafazanGoal('Juz Amma Pilihan', [112, 113, 114])

    const exported = exportQuranReaderData()
    expect(exported.schema).toBe('quranpulse-reader-v1')
    expect(exported.lastReadSurah).toBe(36)
    expect(exported.lastReadAyah).toBe(58)
    expect(Object.keys(exported.ayahNotes).length).toBe(1)
    expect(exported.preferences.muallimPauseMultiplier).toBe(1.5)
    expect(exported.preferences.ayahRepeatCount).toBe(7)

    // Reset then import nested inside Tetapan backup shape `{ quranReader: exported }`
    resetStoreState()
    const res = importQuranReaderData({ quranReader: exported })
    expect(res.imported).toBe(true)
    expect(res.notesCount).toBe(1)
    expect(res.goalsCount).toBe(1)

    const restored = useQuranReaderStore.getState()
    expect(restored.lastReadSurah).toBe(36)
    expect(restored.lastReadAyah).toBe(58)
    expect(restored.ayahNotes['36:58']?.text).toContain('Salam sejahtera')
    expect(restored.muallimEnabled).toBe(true)
    expect(restored.muallimPauseMultiplier).toBe(1.5)
    expect(restored.ayahRepeatCount).toBe(7)
    expect(restored.khatamPlan?.presetId).toBe('khatam-120')
  })
})
