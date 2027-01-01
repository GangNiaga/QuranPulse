'use client'

import { useState } from 'react'
import { Save, StickyNote, Trash2 } from 'lucide-react'
import { useQuranReaderStore, makeAyahNoteKey } from '@/stores/quran-reader-store'
import { useKeyboardInset } from '@/hooks/useKeyboardInset'

interface QuranAyahNoteBoxProps {
  surahId: number
  ayahNumber: number
  editing: boolean
  setEditing: (v: boolean) => void
}

export function QuranAyahNoteBox({
  surahId,
  ayahNumber,
  editing,
  setEditing,
}: QuranAyahNoteBoxProps) {
  const noteKey = makeAyahNoteKey(surahId, ayahNumber)
  const savedNote = useQuranReaderStore((s) => s.ayahNotes[noteKey])
  const saveAyahNote = useQuranReaderStore((s) => s.saveAyahNote)
  const deleteAyahNote = useQuranReaderStore((s) => s.deleteAyahNote)
  const [draft, setDraft] = useState(savedNote?.text ?? '')

  useKeyboardInset()

  if (!editing && !savedNote) return null

  if (!editing && savedNote) {
    return (
      <div
        className="mt-2.5 rounded-xl p-2.5 qp-kb-lift"
        style={{
          background: 'var(--qp-bg-medium, #0a0a0a)',
          border: '1px solid color-mix(in srgb, var(--qp-gold) 30%, transparent)',
        }}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
          >
            <StickyNote className="h-3.5 w-3.5" /> Nota Tadabbur Lokal
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setDraft(savedNote.text)
              setEditing(true)
            }}
            className="text-xs underline cursor-pointer"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Sunting
          </button>
        </div>
        <p
          className="text-xs leading-relaxed whitespace-pre-wrap"
          style={{ color: 'var(--qp-text, #f4f4f5)' }}
        >
          {savedNote.text}
        </p>
      </div>
    )
  }

  return (
    <div
      className="mt-2.5 space-y-2 rounded-xl p-3 qp-kb-lift"
      style={{
        background: 'var(--qp-bg-medium, #0a0a0a)',
        border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <label className="block text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
        Nota / Tadabbur Ayat {surahId}:{ayahNumber} (100% Lokal)
      </label>
      <textarea
        rows={3}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Tulis pengajaran atau catatan tadabbur anda..."
        className="w-full rounded-xl p-2.5 text-xs outline-none"
        style={{
          background: 'var(--qp-bg-deep, #000000)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          color: 'var(--qp-text, #f4f4f5)',
        }}
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            saveAyahNote(surahId, ayahNumber, draft)
            setEditing(false)
          }}
          className="qp-press flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-black cursor-pointer"
          style={{ background: 'var(--qp-gold, #d4af37)' }}
        >
          <Save className="h-3.5 w-3.5" /> Simpan Nota
        </button>
        {savedNote && (
          <button
            type="button"
            onClick={() => {
              deleteAyahNote(surahId, ayahNumber)
              setDraft('')
              setEditing(false)
            }}
            className="qp-press flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 cursor-pointer"
            aria-label="Padam nota ayat"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="qp-press min-h-[44px] rounded-xl px-3 text-xs cursor-pointer"
          style={{
            background: 'var(--qp-bg-light, #141417)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          Batal
        </button>
      </div>
    </div>
  )
}
