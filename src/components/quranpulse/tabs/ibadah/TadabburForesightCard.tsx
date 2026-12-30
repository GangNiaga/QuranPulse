'use client'

import { useState, useEffect } from 'react'
import {
  Sparkles,
  BookOpen,
  Save,
  Copy,
  Check,
  Download,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import {
  expandShorthandToTadabburNote,
  loadTadabburNotes,
  saveTadabburNote,
  deleteTadabburNote,
  exportTadabburNotesJson,
  type ExpandedTadabburResult,
  type LinkedVerse,
  type TadabburNote,
} from '@/lib/ai-edge/tadabbur-foresight'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

interface TadabburForesightCardProps {
  khutbahTitle?: string
  defaultExpanded?: boolean
}

const SURFACE_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function TadabburForesightCard({
  khutbahTitle,
  defaultExpanded = false,
}: TadabburForesightCardProps) {
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)

  const [expanded, setExpanded] = useState(defaultExpanded)
  const [title, setTitle] = useState('')
  const [shorthand, setShorthand] = useState('')
  const [result, setResult] = useState<ExpandedTadabburResult | null>(null)
  const [savedNotes, setSavedNotes] = useState<TadabburNote[]>([])
  const [copied, setCopied] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSavedNotes(loadTadabburNotes())
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  const handleOrganize = () => {
    if (!shorthand.trim()) return
    const next = expandShorthandToTadabburNote({
      title: title.trim() || undefined,
      shorthand,
      khutbahTitle,
      source: khutbahTitle ? 'Khutbah Jumaat' : 'Kuliah / Tadabbur',
    })
    setResult(next)
    setSavedFeedback(false)
  }

  const handleJumpToVerse = (verse: LinkedVerse) => {
    setLastRead(verse.surahId, verse.ayahNumber ?? 1)
    setActiveTab('quran')
  }

  const handleSave = () => {
    if (!result) return
    const note: TadabburNote = {
      ...result,
      id: `tf-${Date.now()}`,
      shorthand,
      khutbahTitle,
      source: khutbahTitle ? 'Khutbah Jumaat' : 'Kuliah / Tadabbur',
      createdAt: new Date().toISOString(),
    }
    const nextList = saveTadabburNote(note)
    setSavedNotes(nextList)
    setSavedFeedback(true)
    setTimeout(() => setSavedFeedback(false), 1800)
  }

  const handleCopyMarkdown = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.markdown)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  }

  const handleExportJson = () => {
    const json = exportTadabburNotesJson(savedNotes)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nota-tadabbur-foresight.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const handleDeleteNote = (id: string) => {
    setSavedNotes(deleteTadabburNote(id))
  }

  return (
    <div
      className="rounded-xl border overflow-hidden min-w-0"
      style={SURFACE_STYLE}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="qp-press flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
        style={{ color: 'var(--qp-text, #f4f4f5)' }}
        aria-expanded={expanded}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Sparkles
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
          />
          <span className="min-w-0">
            <span className="block text-xs font-bold truncate">
              Tadabbur Foresight · Nota Pantas
            </span>
            <span
              className="block text-[11px] truncate"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Susun poin ringkas khutbah atau kuliah menjadi nota tersusun
            </span>
          </span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {savedNotes.length > 0 && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold border"
              style={{
                color: 'var(--qp-gold, #d4af37)',
                borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
                background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, transparent)',
              }}
            >
              {savedNotes.length}
            </span>
          )}
          {expanded ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </span>
      </button>

      {expanded && (
        <div
          className="px-3.5 pb-3.5 pt-2 border-t space-y-3 min-w-0"
          style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
        >
          <p
            className="text-[11px] leading-relaxed"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Pemprosesan 100% tempatan · Sedia sambung Gemma 4 E2B apabila model dipasang
          </p>

          <div className="space-y-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={khutbahTitle ? `Tajuk (lalai: ${khutbahTitle})` : 'Tajuk nota (pilihan)'}
              className="w-full min-h-[44px] rounded-xl border px-3 text-xs outline-none min-w-0"
              style={{
                background: 'var(--qp-bg, #050505)',
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            />
            <textarea
              value={shorthand}
              onChange={(e) => setShorthand(e.target.value)}
              rows={3}
              placeholder="Contoh: jaga solat awal waktu, kurangkan mengumpat, Al-Kahfi 10, 2:255"
              className="w-full rounded-xl border p-3 text-xs leading-relaxed outline-none resize-y min-w-0"
              style={{
                background: 'var(--qp-bg, #050505)',
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleOrganize}
            disabled={!shorthand.trim()}
            className="qp-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
              borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 45%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Susun Nota</span>
          </button>

          {result && (
            <div
              className="rounded-xl border p-3 space-y-2.5 min-w-0"
              style={{
                background: 'var(--qp-bg, #050505)',
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
              }}
            >
              <div className="min-w-0">
                <h4
                  className="text-xs font-bold leading-snug break-words"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  {result.title}
                </h4>
              </div>

              {result.summaryPoints.length > 0 && (
                <div className="space-y-1">
                  <p
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--qp-gold, #d4af37)' }}
                  >
                    Ringkasan Isi
                  </p>
                  <ul
                    className="list-disc pl-4 space-y-1 text-xs leading-relaxed"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    {result.summaryPoints.map((pt, i) => (
                      <li key={i} className="break-words">{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.actionChecklist.length > 0 && (
                <div className="space-y-1">
                  <p
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    Langkah Muhasabah
                  </p>
                  <ul
                    className="space-y-1 text-xs leading-relaxed"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    {result.actionChecklist.map((step, i) => (
                      <li key={i} className="break-words">- {step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.linkedVerses.length > 0 && (
                <div className="space-y-1.5">
                  <p
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--qp-gold, #d4af37)' }}
                  >
                    Pautan Surah Dikesan
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.linkedVerses.map((v) => (
                      <button
                        key={`${v.surahId}-${v.ayahNumber ?? 'all'}`}
                        type="button"
                        onClick={() => handleJumpToVerse(v)}
                        className="qp-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer"
                        style={{
                          background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, transparent)',
                          borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                          color: 'var(--qp-text, #f4f4f5)',
                        }}
                      >
                        <BookOpen
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--qp-gold, #d4af37)' }}
                        />
                        <span className="truncate">{v.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSave}
                  className="qp-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                  style={{
                    ...SURFACE_STYLE,
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  {savedFeedback ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{savedFeedback ? 'Disimpan' : 'Simpan'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="qp-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                  style={{
                    ...SURFACE_STYLE,
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? 'Disalin' : 'Salin Markdown'}</span>
                </button>
              </div>
            </div>
          )}

          {savedNotes.length > 0 && (
            <div className="space-y-2 pt-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p
                  className="text-[11px] font-semibold"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  Nota Tersimpan ({savedNotes.length})
                </p>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="qp-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer"
                  style={{
                    ...SURFACE_STYLE,
                    color: 'var(--qp-gold, #d4af37)',
                  }}
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Eksport JSON</span>
                </button>
              </div>

              <div className="space-y-2">
                {savedNotes.slice(0, 5).map((note) => (
                  <div
                    key={note.id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 min-w-0"
                    style={{
                      background: 'var(--qp-bg, #050505)',
                      borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                    }}
                  >
                    <div className="min-w-0">
                      <p
                        className="text-xs font-semibold truncate"
                        style={{ color: 'var(--qp-text, #f4f4f5)' }}
                      >
                        {note.title}
                      </p>
                      <p
                        className="text-[11px] truncate"
                        style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                      >
                        {note.summaryPoints.length} isi · {note.linkedVerses.length} ayat
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(note.id)}
                      className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border cursor-pointer"
                      style={{
                        borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                        color: 'var(--qp-text-secondary, #a1a1aa)',
                      }}
                      aria-label={`Padam nota ${note.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
