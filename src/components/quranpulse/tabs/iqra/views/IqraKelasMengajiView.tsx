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
  lancar: 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]',
  baik: 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]',
  ulang: 'border-[var(--qp-warn-border)] bg-[var(--qp-warn-bg)] text-[var(--qp-warn-text)]',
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
    <div className="space-y-4 pb-10">
      {/* Header & Profile Mode Toggle (Kanak-kanak vs Dewasa) */}
      <section className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
              <h3 className="truncate text-sm font-bold text-[var(--qp-text)]">Mod Kelas Mengaji &amp; Tasmik</h3>
            </div>
            <p className="mt-1 text-xs text-[var(--qp-text-secondary)]">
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
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <Smile className="h-4 w-4" /> Profil Kanak-kanak
          </button>
          <button
            type="button"
            onClick={() => handleSelectProfileMode('adult')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              learningMode === 'adult'
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <User className="h-4 w-4" /> Profil Dewasa
          </button>
        </div>
      </section>

      {/* Student Selector + Add Student Trigger */}
      <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--qp-text)]">
            Senarai Murid / Profil ({state.students.length})
          </span>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 text-xs font-semibold text-[var(--qp-gold)] hover:opacity-90 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> {showAddForm ? 'Tutup' : 'Tambah Murid'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreateStudent} className="space-y-2.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--qp-text-secondary)]">
                Nama Murid / Anak
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Cth: Ahmad / Aisyah"
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--qp-text-secondary)]">Kategori</label>
                <select
                  value={studentProfile}
                  onChange={(e) => setStudentProfile(e.target.value === 'adult' ? 'adult' : 'kids')}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-2.5 text-xs text-[var(--qp-text)] outline-none"
                >
                  <option value="kids">Kanak-kanak</option>
                  <option value="adult">Dewasa</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--qp-text-secondary)]">Ustaz / Penjaga (Opsyenal)</label>
                <input
                  type="text"
                  value={guardianOrTeacher}
                  onChange={(e) => setGuardianOrTeacher(e.target.value)}
                  placeholder="Cth: Ustaz Haziq"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--qp-text-secondary)]">Buku Iqra Mula</label>
                <select
                  value={initialBook}
                  onChange={(e) => setInitialBook(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-2.5 text-xs text-[var(--qp-text)] outline-none"
                >
                  {[1, 2, 3, 4, 5, 6].map((b) => (
                    <option key={b} value={b}>Iqra {b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--qp-text-secondary)]">Halaman Mula</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={initialPage}
                  onChange={(e) => setInitialPage(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-3 text-xs text-[var(--qp-text)] outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] text-xs font-bold text-[#141417] hover:opacity-90 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Simpan Profil Murid
            </button>
          </form>
        )}

        {state.students.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-4 text-center space-y-2">
            <p className="text-xs text-[var(--qp-text-secondary)]">
              Belum ada profil murid ditambah. Cipta profil anak atau murid untuk mula merekod halaman Iqra &amp; tasmik harian.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-4 text-xs font-bold text-[#141417] cursor-pointer"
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
                      ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                      : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text)] hover:border-[var(--qp-accent-border)]'
                  }`}
                >
                  <span className="text-xs font-semibold">{s.name}</span>
                  <span className="rounded-md bg-[var(--qp-surface-subtle)] px-1.5 py-0.5 text-xs text-[var(--qp-text-secondary)]">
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
          <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="truncate text-sm font-bold text-[var(--qp-text)]">{selectedStudent.name}</h4>
                  <span className="rounded-full border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-2 py-0.5 text-xs text-[var(--qp-text-secondary)]">
                    {LEARNER_PROFILE_LABELS[selectedStudent.profile]}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[var(--qp-gold)]">
                  Semasa: Iqra {selectedStudent.currentIqraBook} · Halaman {selectedStudent.currentIqraPage}
                </p>
                {selectedStudent.guardianOrTeacher && (
                  <p className="text-xs text-[var(--qp-text-muted)]">Ustaz / Penjaga: {selectedStudent.guardianOrTeacher}</p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenIqraBook && (
                  <button
                    type="button"
                    onClick={() => onOpenIqraBook(selectedStudent.currentIqraBook, selectedStudent.currentIqraPage)}
                    className="flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 text-xs font-semibold text-[var(--qp-gold)] cursor-pointer"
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
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:border-rose-500/40 hover:text-rose-500 cursor-pointer"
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
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-[#141417] hover:bg-emerald-400 cursor-pointer"
              >
                <Share2 className="h-4 w-4" /> Laporan WhatsApp
              </button>
              <button
                type="button"
                onClick={() => void handleCopyReport()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs font-semibold text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] cursor-pointer"
              >
                <Copy className="h-4 w-4" /> Salin Teks
              </button>
            </div>
          </section>

          {/* Log New Tasmik Session */}
          <form onSubmit={handleLogTasmik} className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[var(--qp-gold)]" />
              <h4 className="text-xs font-semibold text-[var(--qp-text)]">Catat Sesi Tasmik Baharu</h4>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-[var(--qp-text-secondary)]">Buku Iqra</label>
                <select
                  value={tasmikBook}
                  onChange={(e) => setTasmikBook(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-2.5 text-xs text-[var(--qp-text)] outline-none"
                >
                  {[1, 2, 3, 4, 5, 6].map((b) => (
                    <option key={b} value={b}>Iqra {b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--qp-text-secondary)]">Halaman</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={tasmikPage}
                  onChange={(e) => setTasmikPage(Number(e.target.value) || 1)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--qp-text-secondary)]">Penilaian Bacaan</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['lancar', 'baik', 'ulang'] as TasmikGrade[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTasmikGrade(g)}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      tasmikGrade === g
                        ? GRADE_STYLES[g]
                        : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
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
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
              />
              <input
                type="text"
                value={tasmikNotes}
                onChange={(e) => setTasmikNotes(e.target.value)}
                placeholder="Catatan makhraj / mad (opsyenal)"
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] text-xs font-bold text-[#141417] hover:opacity-90 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Simpan Rekod Tasmik
            </button>
          </form>

          {/* Recent Tasmik History */}
          <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--qp-text)]">
                Sejarah Tasmik ({selectedStudent.records.length})
              </span>
            </div>

            {selectedStudent.records.length === 0 ? (
              <p className="py-3 text-center text-xs text-[var(--qp-text-muted)]">
                Belum ada rekod tasmik dicatat untuk {selectedStudent.name}.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedStudent.records.slice(0, 15).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-[var(--qp-text)]">
                          Iqra {r.iqraBook} · Hal. {r.iqraPage}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${GRADE_STYLES[r.grade]}`}>
                          {TASMIK_GRADE_LABELS[r.grade]}
                        </span>
                      </div>
                      {r.surahRef && <p className="text-xs text-[var(--qp-gold)]">{r.surahRef}</p>}
                      {r.notes && <p className="text-xs text-[var(--qp-text-secondary)]">{r.notes}</p>}
                      <div className="flex items-center gap-1 text-xs text-[var(--qp-text-muted)]">
                        <Calendar className="h-3 w-3" /> {r.date}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setState((prev) => deleteTasmikSession(prev, selectedStudent.id, r.id))}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--qp-text-muted)] hover:bg-[var(--qp-surface-subtle)] hover:text-rose-500 cursor-pointer"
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
