'use client'

import { useState, useMemo } from 'react'
import {
  Users, UserPlus, CheckCircle2, Share2, Copy, Trash2,
  BookOpen, Smile, User, Calendar, ClipboardCheck,
} from 'lucide-react'
import {
  loadKelasMengajiState,
  saveKelasMengajiState,
  addStudentProfile,
  removeStudentProfile,
  recordTasmikSession,
  deleteTasmikSession,
  setActiveLearnerProfile,
  formatWhatsAppTasmikReport,
  buildWhatsAppShareUrl,
  TASMIK_GRADE_LABELS,
  LEARNER_PROFILE_LABELS,
  type KelasMengajiState,
  type LearnerProfileType,
  type TasmikGrade,
} from '@/lib/kelas-mengaji-store'
import { toast } from '@/hooks/use-toast'

interface IqraKelasMengajiViewProps {
  learningMode: 'kids' | 'adult'
  setLearningMode: (mode: 'kids' | 'adult') => void
  onOpenIqraBook?: (book: number, page: number) => void
}

const GRADE_STYLES: Record<TasmikGrade, string> = {
  lancar: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  baik: 'border-[#d4af37]/40 bg-[#d4af37]/15 text-[#d4af37]',
  ulang: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
}

export function IqraKelasMengajiView({
  learningMode,
  setLearningMode,
  onOpenIqraBook,
}: IqraKelasMengajiViewProps) {
  const [state, setState] = useState<KelasMengajiState>(() => loadKelasMengajiState())
  const [showAddForm, setShowAddForm] = useState(false)

  // Add student form fields
  const [studentName, setStudentName] = useState('')
  const [studentProfile, setStudentProfile] = useState<LearnerProfileType>(learningMode)
  const [guardianOrTeacher, setGuardianOrTeacher] = useState('')
  const [initialBook, setInitialBook] = useState(1)
  const [initialPage, setInitialPage] = useState(1)

  // Tasmik record form fields
  const [tasmikBook, setTasmikBook] = useState(1)
  const [tasmikPage, setTasmikPage] = useState(1)
  const [tasmikSurahRef, setTasmikSurahRef] = useState('')
  const [tasmikGrade, setTasmikGrade] = useState<TasmikGrade>('baik')
  const [tasmikNotes, setTasmikNotes] = useState('')

  const selectedStudent = useMemo(
    () => state.students.find((s) => s.id === state.selectedStudentId) ?? state.students[0] ?? null,
    [state.students, state.selectedStudentId]
  )

  const handleSelectProfileMode = (mode: LearnerProfileType) => {
    setLearningMode(mode)
    setStudentProfile(mode)
    setState((prev) => setActiveLearnerProfile(prev, mode))
  }

  const handleSelectStudent = (studentId: string) => {
    const target = state.students.find((s) => s.id === studentId)
    const next: KelasMengajiState = { ...state, selectedStudentId: studentId }
    saveKelasMengajiState(next)
    setState(next)
    if (target) {
      setTasmikBook(target.currentIqraBook)
      setTasmikPage(target.currentIqraPage)
      setLearningMode(target.profile)
    }
  }

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault()
    if (!studentName.trim()) {
      toast({ title: 'Nama diperlukan', description: 'Sila masukkan nama murid atau anak.' })
      return
    }
    const res = addStudentProfile(state, {
      name: studentName,
      profile: studentProfile,
      guardianOrTeacher,
      currentIqraBook: initialBook,
      currentIqraPage: initialPage,
    })
    setState(res.state)
    setLearningMode(res.student.profile)
    setTasmikBook(res.student.currentIqraBook)
    setTasmikPage(res.student.currentIqraPage)
    setStudentName('')
    setGuardianOrTeacher('')
    setInitialBook(1)
    setInitialPage(1)
    setShowAddForm(false)
    toast({
      title: 'Profil murid disimpan',
      description: `${res.student.name} (${LEARNER_PROFILE_LABELS[res.student.profile]}) disimpan secara lokal.`,
    })
  }

  const handleLogTasmik = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStudent) return
    const res = recordTasmikSession(state, selectedStudent.id, {
      iqraBook: tasmikBook,
      iqraPage: tasmikPage,
      grade: tasmikGrade,
      surahRef: tasmikSurahRef,
      notes: tasmikNotes,
    })
    setState(res.state)
    setTasmikSurahRef('')
    setTasmikNotes('')
    toast({
      title: 'Rekod tasmik dicatat',
      description: `Iqra ${res.record.iqraBook} Hal. ${res.record.iqraPage} · ${TASMIK_GRADE_LABELS[res.record.grade]}`,
    })
  }

  const handleShareWhatsApp = () => {
    if (!selectedStudent) return
    const report = formatWhatsAppTasmikReport(selectedStudent)
    const url = buildWhatsAppShareUrl(report)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleCopyReport = async () => {
    if (!selectedStudent) return
    const report = formatWhatsAppTasmikReport(selectedStudent)
    try {
      await navigator.clipboard.writeText(report)
      toast({ title: 'Laporan disalin', description: 'Sedia ditampal ke WhatsApp ibu bapa atau ustaz.' })
    } catch {
      toast({ title: 'Tidak dapat menyalin', description: 'Gunakan butang Kongsi WhatsApp secara terus.' })
    }
  }

  return (
    <div className="space-y-4">
      {/* Header & Profile Mode Toggle (Kanak-kanak vs Dewasa) */}
      <section className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-[#d4af37]" />
              <h3 className="truncate text-sm font-bold text-zinc-100">Mod Kelas Mengaji &amp; Tasmik</h3>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Rekod halaman Iqra &amp; tasmik murid atau anak secara lokal di peranti, serta eksport laporan WhatsApp kepada ibu bapa atau ustaz.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSelectProfileMode('kids')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              learningMode === 'kids'
                ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Smile className="h-4 w-4" /> Profil Kanak-kanak
          </button>
          <button
            type="button"
            onClick={() => handleSelectProfileMode('adult')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              learningMode === 'adult'
                ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <User className="h-4 w-4" /> Profil Dewasa
          </button>
        </div>
      </section>

      {/* Student Selector + Add Student Trigger */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-200">
            Senarai Murid / Profil ({state.students.length})
          </span>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> {showAddForm ? 'Tutup' : 'Tambah Murid'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreateStudent} className="space-y-2.5 rounded-xl border border-white/10 bg-zinc-950 p-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                Nama Murid / Anak
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Cth: Ahmad / Aisyah"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Kategori</label>
                <select
                  value={studentProfile}
                  onChange={(e) => setStudentProfile(e.target.value === 'adult' ? 'adult' : 'kids')}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black px-2.5 text-xs text-zinc-100 outline-none"
                >
                  <option value="kids">Kanak-kanak</option>
                  <option value="adult">Dewasa</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Ustaz / Penjaga (Opsyenal)</label>
                <input
                  type="text"
                  value={guardianOrTeacher}
                  onChange={(e) => setGuardianOrTeacher(e.target.value)}
                  placeholder="Cth: Ustaz Haziq"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Buku Iqra Mula</label>
                <select
                  value={initialBook}
                  onChange={(e) => setInitialBook(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black px-2.5 text-xs text-zinc-100 outline-none"
                >
                  {[1, 2, 3, 4, 5, 6].map((b) => (
                    <option key={b} value={b}>Iqra {b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Halaman Mula</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={initialPage}
                  onChange={(e) => setInitialPage(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-black px-3 text-xs text-zinc-100 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] text-xs font-bold text-black hover:bg-[#e5c454] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Simpan Profil Murid
            </button>
          </form>
        )}

        {state.students.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-zinc-950 p-4 text-center space-y-2">
            <p className="text-xs text-zinc-400">
              Belum ada profil murid ditambah. Cipta profil anak atau murid untuk mula merekod halaman Iqra &amp; tasmik harian.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#d4af37] px-4 text-xs font-bold text-black cursor-pointer"
            >
              <UserPlus className="h-4 w-4" /> Cipta Profil Pertama
            </button>
          </div>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {state.students.map((s) => {
              const active = selectedStudent?.id === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectStudent(s.id)}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                      : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <span className="text-xs font-semibold">{s.name}</span>
                  <span className="rounded-md bg-black/40 px-1.5 py-0.5 text-xs text-zinc-400">
                    Iqra {s.currentIqraBook} · {s.currentIqraPage}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Active Student Tasmik Tracker & WhatsApp Report Export */}
      {selectedStudent && (
        <>
          <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="truncate text-sm font-bold text-zinc-100">{selectedStudent.name}</h4>
                  <span className="rounded-full border border-white/10 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-300">
                    {LEARNER_PROFILE_LABELS[selectedStudent.profile]}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#d4af37]">
                  Semasa: Iqra {selectedStudent.currentIqraBook} · Halaman {selectedStudent.currentIqraPage}
                </p>
                {selectedStudent.guardianOrTeacher && (
                  <p className="text-xs text-zinc-500">Ustaz / Penjaga: {selectedStudent.guardianOrTeacher}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenIqraBook && (
                  <button
                    type="button"
                    onClick={() => onOpenIqraBook(selectedStudent.currentIqraBook, selectedStudent.currentIqraPage)}
                    className="flex min-h-[44px] items-center gap-1 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 text-xs font-semibold text-[#d4af37] cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> Buka
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => removeStudentProfile(prev, selectedStudent.id))
                    toast({ title: 'Profil murid dipadam' })
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-950 text-zinc-400 hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                  aria-label={`Padam profil ${selectedStudent.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 1-Click WhatsApp Export & Copy Report */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
              >
                <Share2 className="h-4 w-4" /> Laporan WhatsApp
              </button>
              <button
                type="button"
                onClick={() => void handleCopyReport()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:border-[#d4af37]/40 cursor-pointer"
              >
                <Copy className="h-4 w-4" /> Salin Teks
              </button>
            </div>
          </section>

          {/* Log New Tasmik Session */}
          <form onSubmit={handleLogTasmik} className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#d4af37]" />
              <h4 className="text-xs font-semibold text-zinc-100">Catat Sesi Tasmik Baharu</h4>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Buku Iqra</label>
                <select
                  value={tasmikBook}
                  onChange={(e) => setTasmikBook(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none"
                >
                  {[1, 2, 3, 4, 5, 6].map((b) => (
                    <option key={b} value={b}>Iqra {b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Halaman</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={tasmikPage}
                  onChange={(e) => setTasmikPage(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Penilaian Bacaan</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['lancar', 'baik', 'ulang'] as TasmikGrade[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTasmikGrade(g)}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      tasmikGrade === g
                        ? GRADE_STYLES[g]
                        : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {g === 'lancar' ? 'Lancar' : g === 'baik' ? 'Baik' : 'Perlu Ulang'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={tasmikSurahRef}
                onChange={(e) => setTasmikSurahRef(e.target.value)}
                placeholder="Rujukan Surah / Ayat (opsyenal)"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
              <input
                type="text"
                value={tasmikNotes}
                onChange={(e) => setTasmikNotes(e.target.value)}
                placeholder="Catatan makhraj / mad (opsyenal)"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] text-xs font-bold text-black hover:bg-[#e5c454] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Simpan Rekod Tasmik
            </button>
          </form>

          {/* Recent Tasmik History */}
          <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">
                Sejarah Tasmik ({selectedStudent.records.length})
              </span>
            </div>

            {selectedStudent.records.length === 0 ? (
              <p className="py-3 text-center text-xs text-zinc-500">
                Belum ada rekod tasmik dicatat untuk {selectedStudent.name}.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedStudent.records.slice(0, 15).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-white/8 bg-zinc-950 p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-zinc-100">
                          Iqra {r.iqraBook} · Hal. {r.iqraPage}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${GRADE_STYLES[r.grade]}`}>
                          {TASMIK_GRADE_LABELS[r.grade]}
                        </span>
                      </div>
                      {r.surahRef && <p className="text-xs text-[#d4af37]">{r.surahRef}</p>}
                      {r.notes && <p className="text-xs text-zinc-400">{r.notes}</p>}
                      <div className="flex items-center gap-1 text-xs text-zinc-500">
                        <Calendar className="h-3 w-3" /> {r.date}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setState((prev) => deleteTasmikSession(prev, selectedStudent.id, r.id))}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/5 hover:text-red-400 cursor-pointer"
                      aria-label="Padam rekod tasmik"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
