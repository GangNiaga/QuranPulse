// ─── QuranPulse Mod Kelas Mengaji (Local-First Tasmik & Child/Adult Profiles) ───
// Pure localStorage state & WhatsApp progress report generator for parents / ustaz.
// Privacy-first: 0 cloud upload, 0 mandatory login, 0 hardcoded personal family data.

export type LearnerProfileType = 'kids' | 'adult'
export type TasmikGrade = 'lancar' | 'baik' | 'ulang'

export interface TasmikEntry {
  id: string
  /** YYYY-MM-DD in Asia/Kuala_Lumpur (MYT) */
  date: string
  iqraBook: number
  iqraPage: number
  surahRef?: string
  grade: TasmikGrade
  notes?: string
  createdAt: number
}

export interface KelasStudent {
  id: string
  name: string
  profile: LearnerProfileType
  guardianOrTeacher?: string
  currentIqraBook: number
  currentIqraPage: number
  records: TasmikEntry[]
  createdAt: number
}

export interface KelasMengajiState {
  activeProfile: LearnerProfileType
  students: KelasStudent[]
  selectedStudentId: string | null
}

export const KELAS_MENGAJI_STORAGE_KEY = 'quranpulse_kelas_mengaji_v1'

export const TASMIK_GRADE_LABELS: Record<TasmikGrade, string> = {
  lancar: 'Lancar (Mumtaz)',
  baik: 'Baik (Jayyid)',
  ulang: 'Perlu Ulang',
}

export const LEARNER_PROFILE_LABELS: Record<LearnerProfileType, string> = {
  kids: 'Kanak-kanak',
  adult: 'Dewasa',
}

export function getMalaysiaDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(date)
}

export function createEmptyKelasMengajiState(): KelasMengajiState {
  return {
    activeProfile: 'kids',
    students: [],
    selectedStudentId: null,
  }
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

function clampIqraBook(book: number): number {
  if (!Number.isFinite(book)) return 1
  return Math.max(1, Math.min(6, Math.round(book)))
}

function clampIqraPage(page: number): number {
  if (!Number.isFinite(page)) return 1
  return Math.max(1, Math.min(60, Math.round(page)))
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function loadKelasMengajiState(): KelasMengajiState {
  const storage = getStorage()
  if (!storage) return createEmptyKelasMengajiState()

  try {
    const raw = storage.getItem(KELAS_MENGAJI_STORAGE_KEY)
    if (!raw) return createEmptyKelasMengajiState()
    const parsed = JSON.parse(raw) as Partial<KelasMengajiState>
    const activeProfile: LearnerProfileType =
      parsed.activeProfile === 'adult' ? 'adult' : 'kids'
    const students: KelasStudent[] = Array.isArray(parsed.students)
      ? parsed.students
          .filter((s): s is KelasStudent => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string'))
          .map((s) => ({
            id: s.id,
            name: s.name.trim(),
            profile: s.profile === 'adult' ? 'adult' : 'kids',
            guardianOrTeacher: typeof s.guardianOrTeacher === 'string' ? s.guardianOrTeacher.trim() : undefined,
            currentIqraBook: clampIqraBook(s.currentIqraBook),
            currentIqraPage: clampIqraPage(s.currentIqraPage),
            records: Array.isArray(s.records) ? s.records : [],
            createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
          }))
      : []

    const selectedStudentId =
      typeof parsed.selectedStudentId === 'string' &&
      students.some((s) => s.id === parsed.selectedStudentId)
        ? parsed.selectedStudentId
        : students[0]?.id ?? null

    return { activeProfile, students, selectedStudentId }
  } catch {
    return createEmptyKelasMengajiState()
  }
}

export function saveKelasMengajiState(state: KelasMengajiState): void {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(KELAS_MENGAJI_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function setActiveLearnerProfile(
  state: KelasMengajiState,
  profile: LearnerProfileType
): KelasMengajiState {
  const next: KelasMengajiState = { ...state, activeProfile: profile }
  saveKelasMengajiState(next)
  return next
}

export function addStudentProfile(
  state: KelasMengajiState,
  input: {
    name: string
    profile: LearnerProfileType
    guardianOrTeacher?: string
    currentIqraBook?: number
    currentIqraPage?: number
  }
): { state: KelasMengajiState; student: KelasStudent } {
  const cleanName = input.name.trim()
  if (!cleanName) {
    throw new Error('Nama murid atau ahli keluarga diperlukan.')
  }

  const student: KelasStudent = {
    id: makeId('murid'),
    name: cleanName,
    profile: input.profile === 'adult' ? 'adult' : 'kids',
    guardianOrTeacher: input.guardianOrTeacher?.trim() || undefined,
    currentIqraBook: clampIqraBook(input.currentIqraBook ?? 1),
    currentIqraPage: clampIqraPage(input.currentIqraPage ?? 1),
    records: [],
    createdAt: Date.now(),
  }

  const next: KelasMengajiState = {
    ...state,
    activeProfile: student.profile,
    students: [student, ...state.students],
    selectedStudentId: student.id,
  }
  saveKelasMengajiState(next)
  return { state: next, student }
}

export function removeStudentProfile(
  state: KelasMengajiState,
  studentId: string
): KelasMengajiState {
  const remaining = state.students.filter((s) => s.id !== studentId)
  const nextSelected =
    state.selectedStudentId === studentId
      ? remaining[0]?.id ?? null
      : state.selectedStudentId
  const next: KelasMengajiState = {
    ...state,
    students: remaining,
    selectedStudentId: nextSelected,
  }
  saveKelasMengajiState(next)
  return next
}

export function recordTasmikSession(
  state: KelasMengajiState,
  studentId: string,
  input: {
    iqraBook: number
    iqraPage: number
    grade: TasmikGrade
    surahRef?: string
    notes?: string
    date?: string
  }
): { state: KelasMengajiState; record: TasmikEntry } {
  const target = state.students.find((s) => s.id === studentId)
  if (!target) {
    throw new Error('Profil murid tidak ditemui.')
  }

  const record: TasmikEntry = {
    id: makeId('tasmik'),
    date: input.date?.trim() || getMalaysiaDateKey(),
    iqraBook: clampIqraBook(input.iqraBook),
    iqraPage: clampIqraPage(input.iqraPage),
    surahRef: input.surahRef?.trim() || undefined,
    grade: input.grade,
    notes: input.notes?.trim() || undefined,
    createdAt: Date.now(),
  }

  const nextStudents = state.students.map((s) => {
    if (s.id !== studentId) return s
    return {
      ...s,
      currentIqraBook: record.iqraBook,
      currentIqraPage: record.iqraPage,
      records: [record, ...s.records].slice(0, 100),
    }
  })

  const next: KelasMengajiState = {
    ...state,
    students: nextStudents,
  }
  saveKelasMengajiState(next)
  return { state: next, record }
}

export function deleteTasmikSession(
  state: KelasMengajiState,
  studentId: string,
  recordId: string
): KelasMengajiState {
  const next: KelasMengajiState = {
    ...state,
    students: state.students.map((s) =>
      s.id === studentId
        ? { ...s, records: s.records.filter((r) => r.id !== recordId) }
        : s
    ),
  }
  saveKelasMengajiState(next)
  return next
}

export function formatWhatsAppTasmikReport(
  student: KelasStudent,
  options?: { generatedDate?: string; maxRecords?: number }
): string {
  const todayKey = options?.generatedDate || getMalaysiaDateKey()
  const maxRecords = options?.maxRecords ?? 5
  const recent = student.records.slice(0, maxRecords)

  const lines: string[] = [
    '*LAPORAN REKOD TASMIK & IQRA*',
    `Tarikh Laporan: ${todayKey}`,
    `Nama Murid: ${student.name}`,
    `Profil: ${LEARNER_PROFILE_LABELS[student.profile]}`,
    `Tahap Semasa: Iqra ${student.currentIqraBook} · Halaman ${student.currentIqraPage}`,
  ]

  if (student.guardianOrTeacher) {
    lines.push(`Ustaz / Penjaga: ${student.guardianOrTeacher}`)
  }

  lines.push('')

  if (recent.length === 0) {
    lines.push('Belum ada rekod tasmik dicatat.')
  } else {
    lines.push(`*Rekod Tasmik Terkini (${recent.length} sesi):*`)
    for (const r of recent) {
      const surahPart = r.surahRef ? ` (${r.surahRef})` : ''
      const notesPart = r.notes ? ` — ${r.notes}` : ''
      lines.push(
        `- ${r.date}: Iqra ${r.iqraBook} Hal. ${r.iqraPage}${surahPart} · ${TASMIK_GRADE_LABELS[r.grade]}${notesPart}`
      )
    }
  }

  lines.push('')
  lines.push('Dihasilkan secara lokal melalui QuranPulse Malaysia (0 Iklan · 0 Penjejakan).')
  return lines.join('\n')
}

export function buildWhatsAppShareUrl(reportText: string): string {
  return `https://wa.me/?text=${encodeURIComponent(reportText)}`
}
