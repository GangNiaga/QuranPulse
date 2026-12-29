import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import {
  KELAS_MENGAJI_STORAGE_KEY,
  createEmptyKelasMengajiState,
  loadKelasMengajiState,
  addStudentProfile,
  removeStudentProfile,
  setActiveLearnerProfile,
  recordTasmikSession,
  deleteTasmikSession,
  formatWhatsAppTasmikReport,
  buildWhatsAppShareUrl,
  getMalaysiaDateKey,
} from '@/lib/kelas-mengaji-store'

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  get length() {
    return this.map.size
  }
  clear() {
    this.map.clear()
  }
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value))
  }
}

describe('Fasa 3.2 — Mod Kelas Mengaji Store & WhatsApp Report Export', () => {
  const originalWindow = (globalThis as Record<string, unknown>).window
  const hadWindow = 'window' in globalThis

  beforeEach(() => {
    const storage = new MemoryStorage()
    ;(globalThis as Record<string, unknown>).window = { localStorage: storage }
  })

  afterEach(() => {
    if (hadWindow) {
      ;(globalThis as Record<string, unknown>).window = originalWindow
    } else {
      delete (globalThis as Record<string, unknown>).window
    }
  })

  test('persists student profiles and switches between Kanak-kanak and Dewasa modes locally', () => {
    const initial = loadKelasMengajiState()
    expect(initial.activeProfile).toBe('kids')
    expect(initial.students).toEqual([])

    const switched = setActiveLearnerProfile(initial, 'adult')
    expect(switched.activeProfile).toBe('adult')
    expect(loadKelasMengajiState().activeProfile).toBe('adult')

    const { state: withStudent, student } = addStudentProfile(switched, {
      name: 'Ahmad',
      profile: 'kids',
      guardianOrTeacher: 'Ustaz Hakim',
      currentIqraBook: 2,
      currentIqraPage: 14,
    })

    expect(student.name).toBe('Ahmad')
    expect(student.profile).toBe('kids')
    expect(withStudent.selectedStudentId).toBe(student.id)

    const reloaded = loadKelasMengajiState()
    expect(reloaded.students.length).toBe(1)
    expect(reloaded.students[0].name).toBe('Ahmad')
    expect(reloaded.students[0].currentIqraBook).toBe(2)
    expect(reloaded.students[0].currentIqraPage).toBe(14)

    const afterRemove = removeStudentProfile(reloaded, student.id)
    expect(afterRemove.students).toEqual([])
    expect(afterRemove.selectedStudentId).toBeNull()
    expect(loadKelasMengajiState().students.length).toBe(0)
  })

  test('records tasmik sessions, advances Iqra book/page, and deletes sessions cleanly', () => {
    const base = createEmptyKelasMengajiState()
    const { state: s1, student } = addStudentProfile(base, {
      name: 'Aisyah',
      profile: 'kids',
      currentIqraBook: 1,
      currentIqraPage: 5,
    })

    const { state: s2, record } = recordTasmikSession(s1, student.id, {
      iqraBook: 1,
      iqraPage: 9,
      grade: 'lancar',
      surahRef: 'Al-Fatihah 1-7',
      notes: 'Makhraj huruf ain sangat jelas',
      date: '2026-12-29',
    })

    expect(record.date).toBe('2026-12-29')
    expect(record.grade).toBe('lancar')

    const reloaded = loadKelasMengajiState()
    expect(reloaded.students[0].currentIqraBook).toBe(1)
    expect(reloaded.students[0].currentIqraPage).toBe(9)
    expect(reloaded.students[0].records.length).toBe(1)
    expect(reloaded.students[0].records[0].notes).toBe('Makhraj huruf ain sangat jelas')

    // Verify stored under expected localStorage key
    const raw = window.localStorage.getItem(KELAS_MENGAJI_STORAGE_KEY)
    expect(raw).not.toBeNull()

    const afterDelete = deleteTasmikSession(s2, student.id, record.id)
    expect(afterDelete.students[0].records.length).toBe(0)
  })

  test('formats concise Malay WhatsApp report and valid wa.me share URL', () => {
    const base = createEmptyKelasMengajiState()
    const { state: s1, student } = addStudentProfile(base, {
      name: 'Hafiz',
      profile: 'adult',
      guardianOrTeacher: 'Ustazah Mariam',
      currentIqraBook: 4,
      currentIqraPage: 12,
    })

    const { state: s2 } = recordTasmikSession(s1, student.id, {
      iqraBook: 4,
      iqraPage: 15,
      grade: 'baik',
      surahRef: 'Surah Al-Ikhlas',
      notes: 'Perkemas bacaan qalqalah',
      date: '2026-12-29',
    })

    const updatedStudent = s2.students[0]
    const report = formatWhatsAppTasmikReport(updatedStudent, { generatedDate: '2026-12-29' })
    expect(report).toContain('LAPORAN REKOD TASMIK & IQRA')
    expect(report).toContain('Nama Murid: Hafiz')
    expect(report).toContain('Profil: Dewasa')
    expect(report).toContain('Iqra 4 · Halaman 15')
    expect(report).toContain('Ustaz / Penjaga: Ustazah Mariam')
    expect(report).toContain('Perkemas bacaan qalqalah')
    expect(report).toContain('QuranPulse Malaysia')

    const shareUrl = buildWhatsAppShareUrl(report)
    expect(shareUrl.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(shareUrl.replace('https://wa.me/?text=', ''))).toBe(report)
  })

  test('derives Malaysia UTC+8 date key accurately across UTC midnight boundary', () => {
    // 2026-12-28T17:00:00Z === 2026-12-29 01:00 MYT
    const mytDate = getMalaysiaDateKey(new Date('2026-12-28T17:00:00Z'))
    expect(mytDate).toBe('2026-12-29')
  })

  test('TetapanTab Tentang & Pematuhan includes independent disclaimer, 5 HTTPS portals & honest pending KDN Akta 326 slot', () => {
    const tetapanPath = path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'TetapanTab.tsx')
    const source = fs.readFileSync(tetapanPath, 'utf8')

    expect(source).toContain('QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.')
    expect(source).toContain('https://www.e-solat.gov.my')
    expect(source).toContain('https://myhadith.islam.gov.my')
    expect(source).toContain('https://e-smaf.islam.gov.my')
    expect(source).toContain('https://muftiwp.gov.my')
    expect(source).toContain('https://www.islam.gov.my/ms/e-khutbah')
    expect(source).toContain('Perakuan LPPPQ KDN (Akta 326)')
    expect(source).toContain('Menunggu Perakuan')
    expect(source).not.toContain('Disahkan JAKIM')
    expect(source).not.toContain('Diluluskan KDN')
  })
})
