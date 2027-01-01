'use client'

import { Bookmark, BookMarked, StickyNote, Trash2 } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'

interface QuranBookmarksViewProps {
  openSurah: (id: number, targetVerse?: number) => void
}

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

export function QuranBookmarksView({ openSurah }: QuranBookmarksViewProps) {
  const bookmarkedSurahsState = useQuranPulseStore((s) => s.bookmarkedSurahs)
  const bookmarkedVersesList = useQuranPulseStore((s) => s.bookmarkedVerses)
  const toggleSurahBookmark = useQuranPulseStore((s) => s.toggleSurahBookmark)
  const toggleVerseBookmark = useQuranPulseStore((s) => s.toggleVerseBookmark)
  const ayahNotes = useQuranReaderStore((s) => s.ayahNotes)
  const deleteAyahNote = useQuranReaderStore((s) => s.deleteAyahNote)

  const bookmarkedSurahs = SURAH_LIST.filter((s) =>
    bookmarkedSurahsState.some((b) => b.surahId === s.id)
  )
  const notesList = Object.values(ayahNotes).sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="space-y-4 pb-10">
      {/* Local Notes / Tadabbur Section */}
      <div>
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
          <StickyNote className="h-4 w-4" /> Nota Tadabbur Lokal ({notesList.length})
        </h3>
        {notesList.length === 0 ? (
          <div className="rounded-xl p-4 text-center" style={CARD_STYLE}>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Belum ada nota tadabbur. Ketik ikon nota pada mana-mana ayat untuk menyimpan catatan 100% lokal.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {notesList.map((note) => {
              const surah = SURAH_LIST.find((s) => s.id === note.surahId)
              return (
                <div
                  key={`${note.surahId}:${note.ayahNumber}`}
                  className="flex items-start justify-between gap-2 rounded-xl p-3"
                  style={CARD_STYLE}
                >
                  <button
                    type="button"
                    className="flex-1 min-w-0 text-left cursor-pointer"
                    onClick={() => openSurah(note.surahId, note.ayahNumber)}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                      {surah?.nameMs || `Surah ${note.surahId}`} : Ayat {note.ayahNumber}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {note.text}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAyahNote(note.surahId, note.ayahNumber)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-red-500/15 hover:text-red-500 cursor-pointer"
                    style={{ color: 'var(--qp-text-muted, #71717a)' }}
                    aria-label={`Padam nota ${note.surahId}:${note.ayahNumber}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bookmarked Surahs */}
      <div>
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
          <BookMarked className="h-4 w-4" /> Surah Ditanda ({bookmarkedSurahs.length})
        </h3>
        {bookmarkedSurahs.length === 0 ? (
          <div className="rounded-xl p-4 text-center" style={CARD_STYLE}>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Belum ada surah ditanda</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {bookmarkedSurahs.map((surah) => (
              <div
                key={surah.id}
                className="flex items-center justify-between rounded-xl p-2.5"
                style={CARD_STYLE}
              >
                <button
                  type="button"
                  className="flex min-h-[44px] flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
                  onClick={() => openSurah(surah.id)}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-xs font-bold"
                    style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                  >
                    {surah.id}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {surah.nameMs}
                    </div>
                    <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      {surah.versesCount} ayat
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleSurahBookmark(surah.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                  aria-label={`Buang tanda Surah ${surah.nameMs}`}
                >
                  <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} fill="var(--qp-gold, #d4af37)" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bookmarked Verses */}
      <div>
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} /> Ayat Ditanda ({bookmarkedVersesList.length})
        </h3>
        {bookmarkedVersesList.length === 0 ? (
          <div className="rounded-xl p-4 text-center" style={CARD_STYLE}>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Belum ada ayat ditanda</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {bookmarkedVersesList.map((bv, i) => {
              const surah = SURAH_LIST.find((s) => s.id === bv.surahId)
              return (
                <div
                  key={`${bv.surahId}-${bv.verseNumber}-${i}`}
                  className="flex items-center justify-between rounded-xl p-2.5"
                  style={CARD_STYLE}
                >
                  <button
                    type="button"
                    className="min-h-[44px] flex-1 text-left cursor-pointer min-w-0"
                    onClick={() => openSurah(bv.surahId, bv.verseNumber)}
                  >
                    <div className="truncate text-sm font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {surah?.nameMs} : {bv.verseNumber}
                    </div>
                    <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      Ayat {bv.verseNumber}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVerseBookmark(bv.surahId, bv.verseNumber)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                    aria-label={`Buang tanda Ayat ${bv.surahId}:${bv.verseNumber}`}
                  >
                    <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} fill="var(--qp-gold, #d4af37)" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
