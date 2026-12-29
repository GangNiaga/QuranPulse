'use client'

import { Bookmark, BookMarked, StickyNote, Trash2 } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'

interface QuranBookmarksViewProps {
  openSurah: (id: number, targetVerse?: number) => void
}

export function QuranBookmarksView({ openSurah }: QuranBookmarksViewProps) {
  const store = useQuranPulseStore()
  const ayahNotes = useQuranReaderStore((s) => s.ayahNotes)
  const deleteAyahNote = useQuranReaderStore((s) => s.deleteAyahNote)

  const bookmarkedSurahs = SURAH_LIST.filter((s) => store.isSurahBookmarked(s.id))
  const bookmarkedVersesList = store.bookmarkedVerses
  const notesList = Object.values(ayahNotes).sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="space-y-4">
      {/* Local Notes / Tadabbur Section */}
      <div>
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-[#d4af37]">
          <StickyNote className="h-4 w-4" /> Nota Tadabbur Lokal ({notesList.length})
        </h3>
        {notesList.length === 0 ? (
          <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
            <p className="text-xs text-zinc-400">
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
                  className="flex items-start justify-between gap-2 rounded-xl p-3 bg-[#0a0a0a] border border-zinc-800"
                >
                  <button
                    type="button"
                    className="flex-1 min-w-0 text-left cursor-pointer"
                    onClick={() => openSurah(note.surahId, note.ayahNumber)}
                  >
                    <div className="text-xs font-semibold text-[#d4af37]">
                      {surah?.nameMs || `Surah ${note.surahId}`} : Ayat {note.ayahNumber}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-200 line-clamp-3">
                      {note.text}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAyahNote(note.surahId, note.ayahNumber)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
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
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-[#d4af37]">
          <BookMarked className="h-4 w-4" /> Surah Ditanda ({bookmarkedSurahs.length})
        </h3>
        {bookmarkedSurahs.length === 0 ? (
          <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
            <p className="text-xs text-zinc-400">Belum ada surah ditanda</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {bookmarkedSurahs.map((surah) => (
              <div
                key={surah.id}
                className="flex items-center justify-between rounded-xl p-2.5 bg-[#0a0a0a] border border-zinc-800"
              >
                <button
                  type="button"
                  className="flex min-h-[44px] flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
                  onClick={() => openSurah(surah.id)}
                >
                  <div className="h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
                    {surah.id}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{surah.nameMs}</div>
                    <span className="text-xs text-zinc-400">{surah.versesCount} ayat</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => store.toggleSurahBookmark(surah.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                  aria-label={`Buang tanda Surah ${surah.nameMs}`}
                >
                  <Bookmark className="h-4 w-4 text-[#d4af37]" fill="#d4af37" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bookmarked Verses */}
      <div>
        <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-zinc-200">
          <Bookmark className="h-4 w-4 text-[#d4af37]" /> Ayat Ditanda ({bookmarkedVersesList.length})
        </h3>
        {bookmarkedVersesList.length === 0 ? (
          <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
            <p className="text-xs text-zinc-400">Belum ada ayat ditanda</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {bookmarkedVersesList.map((bv, i) => {
              const surah = SURAH_LIST.find((s) => s.id === bv.surahId)
              return (
                <div
                  key={`${bv.surahId}-${bv.verseNumber}-${i}`}
                  className="flex items-center justify-between rounded-xl p-2.5 bg-[#0a0a0a] border border-zinc-800"
                >
                  <button
                    type="button"
                    className="min-h-[44px] flex-1 text-left cursor-pointer min-w-0"
                    onClick={() => openSurah(bv.surahId, bv.verseNumber)}
                  >
                    <div className="truncate text-sm font-medium text-white">
                      {surah?.nameMs} : {bv.verseNumber}
                    </div>
                    <span className="text-xs text-zinc-400">Ayat {bv.verseNumber}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => store.toggleVerseBookmark(bv.surahId, bv.verseNumber)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                    aria-label={`Buang tanda Ayat ${bv.surahId}:${bv.verseNumber}`}
                  >
                    <Bookmark className="h-4 w-4 text-[#d4af37]" fill="#d4af37" />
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
