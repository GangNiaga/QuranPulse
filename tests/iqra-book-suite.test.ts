import { describe, test, expect, beforeEach } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import {
  ALL_IQRA_BOOK_PAGES,
  IQRA_BOOK_THEMES,
  IQRA_TALAQQI_GUIDANCE_MS,
  PAGES_PER_BOOK,
  TOTAL_IQRA_BOOKS,
  TOTAL_IQRA_PAGES,
  buildWhatsAppTasmikReport,
  buildWhatsAppTasmikUrl,
  computeBookProgressStats,
  createSanitizedProgressRecord,
  flattenPageCells,
  getIqraBookPage,
  getPageTajwidTags,
  getPagesForBook,
  getStuckCellsForPage,
  stepPointerIndex,
  toArabicIndic,
  toggleStuckCellId,
} from '@/lib/iqra-book-data'
import {
  DEFAULT_IQRA_PROFILE_ID,
  buildStuckQueueEntries,
  clearStuckCellsForPage,
  getBookUnlockStatus,
  getOverallIqraCompletion,
  getProfileProgress,
  parseIqraCellId,
  sanitizeProfileId,
  useIqraProgressStore,
} from '@/lib/iqra-progress-store'
import { resolveHijaiyahAudioUrl, hasHijaiyahAudio } from '@/lib/hijaiyah-audio'

describe("Buku Iqra' 1–6 Syllabus & Authentic Progression", () => {
  test('contains all 6 jilid with 32 pages each (192 total) and Darul Fikir colors', () => {
    expect(TOTAL_IQRA_BOOKS).toBe(6)
    expect(PAGES_PER_BOOK).toBe(32)
    expect(TOTAL_IQRA_PAGES).toBe(192)
    expect(IQRA_BOOK_THEMES.length).toBe(6)
    expect(ALL_IQRA_BOOK_PAGES.length).toBe(192)

    const expectedColors = [
      'Kulit Merah',
      'Kulit Hijau',
      'Kulit Oren',
      'Kulit Biru',
      'Kulit Ungu',
      'Kulit Kuning',
    ]

    IQRA_BOOK_THEMES.forEach((book, idx) => {
      expect(book.id).toBe(idx + 1)
      expect(book.pages).toBe(32)
      expect(book.colorNameMs).toBe(expectedColors[idx])

      const pages = getPagesForBook(book.id)
      expect(pages.length).toBe(32)
      pages.forEach((p, pi) => {
        expect(p.page).toBe(pi + 1)
        expect(p.pokokBahasan.display.length).toBeGreaterThanOrEqual(1)
        expect(p.rows.length).toBeGreaterThanOrEqual(6)
        expect(p.rows.length).toBeLessThanOrEqual(8)
        expect(p.teacherNote.length).toBeGreaterThan(10)
      })
    })
  })

  test("Iqra' 1 enforces Fathah-only on p.1–31, EBTA on p.31, and 28-letter chart on p.32", () => {
    const forbidden = /[\u064B\u064C\u064D\u064F\u0650\u0652\u0651]/
    for (let p = 1; p <= 31; p++) {
      const page = getIqraBookPage(1, p)
      const cells = flattenPageCells(page)
      expect(cells.length).toBeGreaterThanOrEqual(18)
      for (const cell of cells) {
        expect(forbidden.test(cell.arabic)).toBe(false)
        expect(cell.rumi.includes('alifa')).toBe(false)
        expect(cell.arabic.trim().length).toBeGreaterThan(0)
      }
    }

    expect(getIqraBookPage(1, 1).pokokBahasan.display).toEqual(['اَ', 'بَ'])
    expect(getIqraBookPage(1, 31).isEvaluasi).toBe(true)
    expect(getIqraBookPage(1, 32).isReferenceChart).toBe(true)
    expect(flattenPageCells(getIqraBookPage(1, 32)).length).toBe(28)
  })

  test("Iqra' 2–6 preserve authentic Ustaz As'ad Humam tajwid milestones and EBTA p.32", () => {
    expect(getPageTajwidTags(getIqraBookPage(2, 17))).toContain('mad')
    expect(getIqraBookPage(2, 32).isEvaluasi).toBe(true)

    const b3p1Text = flattenPageCells(getIqraBookPage(3, 1))
      .map((c) => c.arabic)
      .join(' ')
    expect(b3p1Text.includes('\u0650')).toBe(true)
    expect(getIqraBookPage(3, 32).isEvaluasi).toBe(true)

    expect(getPageTajwidTags(getIqraBookPage(4, 1))).toContain('tanwin')
    expect(getPageTajwidTags(getIqraBookPage(4, 23))).toContain('qalqalah')
    expect(getIqraBookPage(4, 32).isEvaluasi).toBe(true)

    expect(getPageTajwidTags(getIqraBookPage(5, 1))).toContain('lam')
    expect(getPageTajwidTags(getIqraBookPage(5, 6))).toContain('waqaf')
    expect(getPageTajwidTags(getIqraBookPage(5, 11))).toContain('ghunnah')
    expect(getIqraBookPage(5, 32).isEvaluasi).toBe(true)

    expect(getPageTajwidTags(getIqraBookPage(6, 1))).toContain('iqlab')
    expect(getPageTajwidTags(getIqraBookPage(6, 6))).toContain('ikhfa')
    expect(getIqraBookPage(6, 32).isEvaluasi).toBe(true)
  })

  test('Arabic-Indic conversion and RTL pointer stepping clamp safely', () => {
    expect(toArabicIndic(1)).toBe('١')
    expect(toArabicIndic(32)).toBe('٣٢')
    expect(toArabicIndic(192)).toBe('١٩٢')

    expect(stepPointerIndex(null, 18, 1)).toBe(0)
    expect(stepPointerIndex(0, 18, 1)).toBe(1)
    expect(stepPointerIndex(17, 18, 1)).toBe(17)
    expect(stepPointerIndex(0, 18, -1)).toBe(0)
    expect(stepPointerIndex(5, 18, -1)).toBe(4)
  })
})

describe('CBSA Stuck-Cell Queue, EBTA Gating & Multi-Profile Scoping', () => {
  beforeEach(() => {
    useIqraProgressStore.setState({
      activeProfileId: DEFAULT_IQRA_PROFILE_ID,
      paperTheme: 'dark',
      profiles: {
        [DEFAULT_IQRA_PROFILE_ID]: {
          completedPages: [],
          stuckCells: [],
          ebtaPassed: [],
          currentBook: 1,
          currentPage: 1,
          records: [],
        },
      },
    })
  })

  test('toggles, parses, groups, and clears CBSA stuck cells across pages', () => {
    const p1 = getIqraBookPage(1, 1)
    const p2 = getIqraBookPage(2, 3)
    const id1 = p1.rows[0][0].id
    const id2 = p2.rows[0][0].id

    expect(parseIqraCellId(id1)).toEqual({ book: 1, page: 1 })
    expect(parseIqraCellId('invalid-id')).toBeNull()

    let stuck: string[] = []
    stuck = toggleStuckCellId(stuck, id1)
    stuck = toggleStuckCellId(stuck, id2)
    expect(getStuckCellsForPage(p1, stuck).length).toBe(1)

    const queue = buildStuckQueueEntries(stuck)
    expect(queue.length).toBe(2)
    expect(queue[0].book).toBe(1)
    expect(queue[1].book).toBe(2)

    const clearedPage1 = clearStuckCellsForPage(stuck, 1, 1)
    expect(clearedPage1).toEqual([id2])
  })

  test('EBTA mastery & progressive unlock status gate Jilid 2–6 cleanly', () => {
    // Fresh learner: only Book 1 open
    expect(getBookUnlockStatus(1, [], []).unlocked).toBe(true)
    expect(getBookUnlockStatus(2, [], []).unlocked).toBe(false)

    // Reaching 50% (16/32) on Book 1 unlocks Book 2
    const halfBook1 = Array.from({ length: 16 }, (_, i) => `1-${i + 1}`)
    const b2AfterHalf = getBookUnlockStatus(2, halfBook1, [])
    expect(b2AfterHalf.unlocked).toBe(true)
    expect(getBookUnlockStatus(1, halfBook1, []).ebtaReady).toBe(false)

    // Passing EBTA on Book 1 unlocks Book 2 even with fewer pages marked
    const b2AfterEbta = getBookUnlockStatus(2, ['1-31'], [1])
    expect(b2AfterEbta.unlocked).toBe(true)
    expect(getBookUnlockStatus(1, ['1-31'], [1]).ebtaPassed).toBe(true)

    const stats = computeBookProgressStats(1, ['1-1', '1-2', '1-3', '1-4', '2-1'], [1])
    expect(stats.completedCount).toBe(4)
    expect(stats.percent).toBe(13)
    expect(stats.ebtaPassed).toBe(true)
  })

  test('scopes completion, stuck cells, EBTA, and records per Family/Kelas Mengaji profile', () => {
    const store = useIqraProgressStore.getState()
    const childId = sanitizeProfileId('murid-adam-01')

    store.markPageComplete(DEFAULT_IQRA_PROFILE_ID, 1, 1)
    store.toggleStuckCell(DEFAULT_IQRA_PROFILE_ID, getIqraBookPage(1, 1).rows[0][0].id)
    store.markEbtaPassed(childId, 1, 'Adam')

    const utama = getProfileProgress(useIqraProgressStore.getState(), DEFAULT_IQRA_PROFILE_ID)
    const adam = getProfileProgress(useIqraProgressStore.getState(), childId)

    expect(utama.completedPages).toEqual(['1-1'])
    expect(utama.ebtaPassed).toEqual([])
    expect(utama.stuckCells.length).toBe(1)

    expect(adam.ebtaPassed).toEqual([1])
    expect(adam.stuckCells).toEqual([])
    expect(adam.records.length).toBe(1)
    expect(adam.records[0].status).toBe('lulus-ebta')
    expect(getOverallIqraCompletion(adam.completedPages).totalPages).toBe(192)
  })
})

describe('WhatsApp Tasmik Report, Audio Safety & Malaysia Compliance', () => {
  test('sanitizes records and builds valid wa.me report with talaqqi guidance', () => {
    const rec = createSanitizedProgressRecord({
      profileId: 'murid-123!@#',
      profileName: '  Aisyah  ',
      book: 99,
      page: 0,
      status: 'lulus-ebta',
      stuckCount: 2,
      note: 'A'.repeat(250),
      date: '02 Jan 2027',
    })
    expect(rec.profileId).toBe('murid-123')
    expect(rec.profileName).toBe('Aisyah')
    expect(rec.book).toBe(6)
    expect(rec.page).toBe(1)
    expect(rec.note.length).toBe(200)

    const report = buildWhatsAppTasmikReport({
      profileName: 'Aisyah',
      currentBook: 2,
      currentPage: 10,
      records: [rec],
      dateLabel: '02 Jan 2027',
    })
    expect(report).toContain("Laporan Tasmik & Kemajuan Iqra'")
    expect(report).toContain('Aisyah')
    expect(report).toContain('talaqqi & musyafahah')

    const url = buildWhatsAppTasmikUrl({
      profileName: 'Aisyah',
      currentBook: 2,
      currentPage: 10,
      records: [rec],
      dateLabel: '02 Jan 2027',
    })
    expect(url.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(url.replace('https://wa.me/?text=', ''))).toBe(report)
  })

  test('handles missing sin.mp3 gracefully without crashing', () => {
    expect(resolveHijaiyahAudioUrl('sin')).toBeNull()
    expect(resolveHijaiyahAudioUrl('س')).toBeNull()
    expect(hasHijaiyahAudio('س')).toBe(false)
    expect(resolveHijaiyahAudioUrl('ب')).toBe('/audio/hijaiyah/ba.mp3')
  })

  test('Iqra components default Rumi OFF, never render Rumi without Arabic, stay <400 lines, and include talaqqi note', () => {
    const iqraDir = path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'iqra')
    const createdFiles = [
      'IqraBookPageReader.tsx',
      'IqraBookSheet.tsx',
      'IqraLidiDock.tsx',
      'IqraPagePickerModal.tsx',
      'IqraBookShelf.tsx',
      'IqraCbsaQueue.tsx',
      'IqraEbtaPanel.tsx',
      'IqraProgressCardModal.tsx',
      'IqraRecordHistoryList.tsx',
      'IqraFamilyBar.tsx',
      'iqra-paper-palettes.ts',
    ]

    for (const file of createdFiles) {
      const src = fs.readFileSync(path.join(iqraDir, file), 'utf8')
      const lineCount = src.split(/\r?\n/).length
      expect(lineCount).toBeLessThan(400)
      expect(src.includes(': any')).toBe(false)
      expect(src.includes('as any')).toBe(false)
      expect(src.includes('@ts-ignore')).toBe(false)
    }

    const readerSrc = fs.readFileSync(path.join(iqraDir, 'IqraBookPageReader.tsx'), 'utf8')
    expect(readerSrc).toContain('const [showRumi, setShowRumi] = useState(false)')
    expect(readerSrc).toContain('pageData.isEvaluasi ? false : showRumi')

    const sheetSrc = fs.readFileSync(path.join(iqraDir, 'IqraBookSheet.tsx'), 'utf8')
    expect(sheetSrc).toContain('dir="rtl"')
    expect(sheetSrc).toContain('lang="ar"')
    expect(sheetSrc).toContain('IQRA_TALAQQI_GUIDANCE_MS')

    const ebtaSrc = fs.readFileSync(path.join(iqraDir, 'IqraEbtaPanel.tsx'), 'utf8')
    expect(ebtaSrc).toContain('IQRA_TALAQQI_GUIDANCE_MS')

    expect(IQRA_TALAQQI_GUIDANCE_MS).toContain('talaqqi & musyafahah')
  })
})
