'use client'

import React, { useState } from 'react'
import { Award, BookOpen, ChevronDown, Plus, User, Users } from 'lucide-react'
import {
  LEARNER_PROFILE_LABELS,
  type KelasStudent,
  type LearnerProfileType,
} from '@/lib/kelas-mengaji-store'
import { DEFAULT_IQRA_PROFILE_ID, getOverallIqraCompletion, getProfileProgress, type IqraProgressSnapshot } from '@/lib/iqra-progress-store'
import { TOTAL_IQRA_PAGES } from '@/lib/iqra-book-data'

interface IqraFamilyBarProps {
  students: KelasStudent[]
  activeProfileId: string
  snapshot: Pick<IqraProgressSnapshot, 'profiles'>
  onSelectProfile: (profileId: string) => void
  onAddStudent: (input: { name: string; profile: LearnerProfileType }) => void
  onOpenKelasTab: () => void
  onOpenJuzAmma?: () => void
}

export function IqraFamilyBar({
  students,
  activeProfileId,
  snapshot,
  onSelectProfile,
  onAddStudent,
  onOpenKelasTab,
  onOpenJuzAmma,
}: IqraFamilyBarProps) {
  const [expanded, setExpanded] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [learnerType, setLearnerType] = useState<LearnerProfileType>('kids')

  const activeStudent = students.find((s) => s.id === activeProfileId) ?? null
  const activeProg = getProfileProgress(snapshot, activeProfileId)
  const activeSummary = getOverallIqraCompletion(activeProg.completedPages)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAddStudent({ name: trimmed, profile: learnerType })
    setName('')
    setShowAdd(false)
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--qp-card-bg)',
        border: activeStudent ? '1px solid var(--qp-accent-border)' : '1px solid var(--qp-border)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label="Buka atau tutup penukar profil keluarga"
        className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: activeStudent ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
              color: activeStudent ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
            }}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-text)' }}>
              {activeStudent
                ? `${activeStudent.name} (${LEARNER_PROFILE_LABELS[activeStudent.profile]})`
                : 'Profil Utama · Mod Keluarga'}
            </div>
            <div className="text-xs truncate tabular-nums" style={{ color: 'var(--qp-text-secondary)' }}>
              {activeSummary.completedCount}/{TOTAL_IQRA_PAGES} ms · Iqra&apos; {activeProg.currentBook} Ms {activeProg.currentPage}
            </div>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
          style={{ color: 'var(--qp-text-secondary)' }}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2.5 space-y-3 border-t" style={{ borderColor: 'var(--qp-border)' }}>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectProfile(DEFAULT_IQRA_PROFILE_ID)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                background: activeProfileId === DEFAULT_IQRA_PROFILE_ID ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                color: activeProfileId === DEFAULT_IQRA_PROFILE_ID ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
                border: `1px solid ${activeProfileId === DEFAULT_IQRA_PROFILE_ID ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
              }}
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Profil Utama</span>
            </button>

            {students.map((student) => {
              const selected = activeProfileId === student.id
              return (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => onSelectProfile(student.id)}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    background: selected ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                    color: selected ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
                    border: `1px solid ${selected ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                  }}
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate max-w-[120px]">{student.name}</span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{
                background: 'var(--qp-emerald-soft)',
                color: 'var(--qp-emerald-text)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tambah Murid</span>
            </button>
          </div>

          {showAdd && (
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama anak / murid (cth: Adam)"
                  aria-label="Nama anak atau murid"
                  className="flex-1 min-w-[150px] min-h-[42px] rounded-xl px-3 text-xs outline-none"
                  style={{
                    background: 'var(--qp-bg-medium)',
                    color: 'var(--qp-text)',
                    border: '1px solid var(--qp-border)',
                  }}
                />
                <select
                  value={learnerType}
                  onChange={(e) => setLearnerType(e.target.value === 'adult' ? 'adult' : 'kids')}
                  aria-label="Jenis profil pelajar"
                  className="min-h-[42px] rounded-xl px-2.5 text-xs outline-none"
                  style={{
                    background: 'var(--qp-bg-medium)',
                    color: 'var(--qp-text)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  <option value="kids">Kanak-kanak</option>
                  <option value="adult">Dewasa</option>
                </select>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: 'var(--qp-gold-bright)', color: '#141417' }}
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          {students.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--qp-gold)' }}>
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ringkasan Profil Kelas Mengaji</span>
              </div>
              {students.map((student) => {
                const prog = getProfileProgress(snapshot, student.id)
                const stats = getOverallIqraCompletion(prog.completedPages)
                return (
                  <div
                    key={student.id}
                    className="rounded-xl p-2.5 space-y-1"
                    style={{
                      background: 'var(--qp-bg-medium)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold truncate" style={{ color: 'var(--qp-text)' }}>
                        {student.name} · Iqra&apos; {prog.currentBook}
                      </span>
                      <span className="tabular-nums font-bold shrink-0" style={{ color: 'var(--qp-emerald-text)' }}>
                        {stats.completedCount}/{TOTAL_IQRA_PAGES} ms
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(stats.completedCount > 0 ? 4 : 0, stats.percent)}%`,
                          background: 'var(--qp-emerald-text)',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenKelasTab}
              className="min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                background: 'var(--qp-bg-medium)',
                color: 'var(--qp-text)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Rekod Kelas</span>
            </button>
            {onOpenJuzAmma && (
              <button
                type="button"
                onClick={onOpenJuzAmma}
                className="min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  background: 'var(--qp-accent-soft)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-accent-border)',
                }}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Juz Amma</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
