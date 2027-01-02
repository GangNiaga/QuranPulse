'use client'

import React, { useMemo, useRef, useState } from 'react'
import { CheckCircle2, ChevronLeft, Eye, EyeOff, Grid2X2, Palette } from 'lucide-react'
import {
  flattenPageCells,
  getIqraBookPage,
  getIqraBookTheme,
  getPageTajwidTags,
  getStuckCellsForPage,
  stepPointerIndex,
  type IqraCell,
  type IqraPaperTheme,
} from '@/lib/iqra-book-data'
import { IQRA_PAPER_PALETTES } from './iqra-paper-palettes'
import { IqraBookSheet } from './IqraBookSheet'
import { IqraEbtaPanel } from './IqraEbtaPanel'
import { IqraLidiDock } from './IqraLidiDock'
import { IqraPagePickerModal } from './IqraPagePickerModal'

interface IqraBookPageReaderProps {
  book: number
  page: number
  completedPages: Set<string>
  stuckCells: string[]
  ebtaPassed: number[]
  paperTheme: IqraPaperTheme
  playingAudio: string | null
  activeProfileName: string
  onBack: () => void
  onSelectPage: (page: number) => void
  onSelectBook: (book: number, page?: number) => void
  onPlayAudio: (text: string, id: string, speed?: number) => void
  onMarkComplete: () => void
  onToggleStuck: (cellId: string) => void
  onClearStuckPage: () => void
  onSetPaperTheme: (theme: IqraPaperTheme) => void
  onPassEbta: (book: number) => void
  onOpenProgressCard: (stuckCount: number) => void
  onOpenJuzAmma?: () => void
}

export function IqraBookPageReader({
  book,
  page,
  completedPages,
  stuckCells,
  ebtaPassed,
  paperTheme,
  playingAudio,
  activeProfileName,
  onBack,
  onSelectPage,
  onSelectBook,
  onPlayAudio,
  onMarkComplete,
  onToggleStuck,
  onClearStuckPage,
  onSetPaperTheme,
  onPassEbta,
  onOpenProgressCard,
  onOpenJuzAmma,
}: IqraBookPageReaderProps) {
  const theme = getIqraBookTheme(book)
  const pageData = useMemo(() => getIqraBookPage(book, page), [book, page])
  const flatCells = useMemo(() => flattenPageCells(pageData), [pageData])
  const pageKey = `${book}-${page}`
  const isCompleted = completedPages.has(pageKey)
  const isEbtaBookPassed = ebtaPassed.includes(book)
  const bookCompletedCount = useMemo(
    () => [...completedPages].filter((k) => k.startsWith(`${book}-`)).length,
    [completedPages, book]
  )
  const pageTajwidTags = useMemo(() => getPageTajwidTags(pageData), [pageData])
  const stuckOnPage = useMemo(() => getStuckCellsForPage(pageData, stuckCells), [pageData, stuckCells])

  // CBSA invariant: Rumi strictly OFF by default, and LOCKED off on Evaluasi pages
  const [showRumi, setShowRumi] = useState(false)
  const [showTajwidColor, setShowTajwidColor] = useState(book >= 2)
  const [pointerIdx, setPointerIdx] = useState<number>(0)
  const [markStuckMode, setMarkStuckMode] = useState(false)
  const [showPagePicker, setShowPagePicker] = useState(false)

  const [trackedPageKey, setTrackedPageKey] = useState(pageKey)
  if (trackedPageKey !== pageKey) {
    setTrackedPageKey(pageKey)
    setPointerIdx(0)
    if (pageData.isEvaluasi) {
      setShowRumi(false)
    }
  }

  const touchStartXRef = useRef<number | null>(null)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const delta = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (delta > 65 && page < theme.pages) onSelectPage(page + 1)
    else if (delta < -65 && page > 1) onSelectPage(page - 1)
  }

  const cellIndexMap = useMemo(() => {
    const map = new Map<string, number>()
    flatCells.forEach((c, i) => map.set(c.id, i))
    return map
  }, [flatCells])

  const effectiveShowRumi = pageData.isEvaluasi ? false : showRumi
  const currentCell = flatCells[pointerIdx] ?? flatCells[0]
  const currentCellStuck = currentCell ? stuckCells.includes(currentCell.id) : false

  const handleCellActivate = (cell: IqraCell, flatIndex: number) => {
    setPointerIdx(flatIndex)
    if (markStuckMode) {
      onToggleStuck(cell.id)
      return
    }
    onPlayAudio(cell.audioText, `cell-${cell.id}`, 0.85)
  }

  const handleStepPointer = (delta: 1 | -1) => {
    const nextIdx = stepPointerIndex(pointerIdx, flatCells.length, delta)
    setPointerIdx(nextIdx)
    const target = flatCells[nextIdx]
    if (target) onPlayAudio(target.audioText, `ptr-${target.id}`, 0.85)
  }

  const handleJumpToCell = (idx: number, cell: IqraCell) => {
    setPointerIdx(idx)
    onPlayAudio(cell.audioText, `stuck-${cell.id}`, 0.78)
  }

  return (
    <div className="space-y-3 pb-6" data-testid="iqra-book-reader">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            background: 'var(--qp-card-bg)',
            color: 'var(--qp-text)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Rak</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPagePicker(true)}
          aria-label="Pilih muka surat"
          className="flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap min-w-0 cursor-pointer"
          style={{
            background: `color-mix(in srgb, ${theme.coverHex} 16%, var(--qp-card-bg))`,
            color: 'var(--qp-text)',
            border: `1px solid color-mix(in srgb, ${theme.coverHex} 42%, transparent)`,
          }}
        >
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ background: theme.coverHex }}
            aria-hidden="true"
          />
          <span className="truncate">{theme.title}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums shrink-0">
            {page}/{theme.pages}
          </span>
          <Grid2X2 className="h-3.5 w-3.5 opacity-80 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onMarkComplete}
          aria-label={isCompleted ? 'Halaman selesai' : 'Tanda halaman selesai'}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] min-w-[42px] sm:px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            background: isCompleted ? 'var(--qp-emerald-soft)' : 'var(--qp-accent-soft)',
            color: isCompleted ? 'var(--qp-emerald-text)' : 'var(--qp-gold)',
            border: `1px solid ${isCompleted ? 'var(--qp-emerald-border)' : 'var(--qp-accent-border)'}`,
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{isCompleted ? 'Selesai' : 'Tanda'}</span>
        </button>
      </div>

      {/* Controls Toolbar: Paper Theme + Rumi (OFF by default) + Tajwid Color */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-0.5 p-0.5 rounded-xl"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
          role="group"
          aria-label="Tema kertas buku"
        >
          {(['sepia', 'white', 'dark'] as IqraPaperTheme[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetPaperTheme(mode)}
              className="px-2.5 min-h-[40px] rounded-lg text-xs leading-tight font-semibold whitespace-nowrap cursor-pointer"
              style={{
                background:
                  paperTheme === mode
                    ? mode === 'sepia'
                      ? '#FBF5E6'
                      : mode === 'white'
                        ? '#FFFFFF'
                        : '#141417'
                    : 'transparent',
                color:
                  paperTheme === mode
                    ? mode === 'dark'
                      ? '#f4f4f5'
                      : '#1E160D'
                    : 'var(--qp-text-secondary)',
                border:
                  paperTheme === mode ? '1px solid var(--qp-accent-border)' : '1px solid transparent',
              }}
            >
              {IQRA_PAPER_PALETTES[mode].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageData.isEvaluasi}
            onClick={() => setShowRumi((v) => !v)}
            aria-pressed={effectiveShowRumi}
            className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl text-xs leading-tight font-semibold whitespace-nowrap disabled:opacity-60 cursor-pointer"
            style={{
              background: effectiveShowRumi ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
              color: effectiveShowRumi ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
              border: `1px solid ${effectiveShowRumi ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
            }}
          >
            {effectiveShowRumi ? (
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {pageData.isEvaluasi
                ? 'Rumi Dikunci'
                : effectiveShowRumi
                  ? 'Rumi: Buka'
                  : 'Rumi: Tutup'}
            </span>
          </button>

          {pageTajwidTags.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTajwidColor((v) => !v)}
              aria-pressed={showTajwidColor}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl text-xs leading-tight font-semibold whitespace-nowrap cursor-pointer"
              style={{
                background: showTajwidColor ? 'var(--qp-emerald-soft)' : 'var(--qp-card-bg)',
                color: showTajwidColor ? 'var(--qp-emerald-text)' : 'var(--qp-text-secondary)',
                border: `1px solid ${showTajwidColor ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
              }}
            >
              <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tajwid</span>
            </button>
          )}
        </div>
      </div>

      {/* Physical Sheet */}
      <IqraBookSheet
        theme={theme}
        pageData={pageData}
        pageKey={pageKey}
        paperTheme={paperTheme}
        activeProfileName={activeProfileName}
        isEbtaBookPassed={isEbtaBookPassed}
        effectiveShowRumi={effectiveShowRumi}
        showTajwidColor={showTajwidColor}
        pageTajwidTags={pageTajwidTags}
        pointerIdx={pointerIdx}
        stuckCells={stuckCells}
        playingAudio={playingAudio}
        cellIndexMap={cellIndexMap}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onPlayAudio={onPlayAudio}
        onCellActivate={handleCellActivate}
      />

      {/* EBTA Assessment Panel on Evaluation pages */}
      {pageData.isEvaluasi && (
        <IqraEbtaPanel
          book={book}
          isPassed={isEbtaBookPassed}
          completedCount={bookCompletedCount}
          stuckCountOnPage={stuckOnPage.length}
          onPassEbta={(b) => {
            onPassEbta(b)
            onMarkComplete()
          }}
          onSelectBook={onSelectBook}
          onOpenJuzAmma={onOpenJuzAmma}
        />
      )}

      {/* Sticky Thumb-Zone Penunjuk Lidi Dock */}
      <IqraLidiDock
        theme={theme}
        page={page}
        pageKey={pageKey}
        totalCells={flatCells.length}
        pointerIdx={pointerIdx}
        currentCell={currentCell}
        currentCellStuck={currentCellStuck}
        stuckOnPage={stuckOnPage}
        markStuckMode={markStuckMode}
        playingAudio={playingAudio}
        cellIndexMap={cellIndexMap}
        onToggleMarkStuckMode={() => setMarkStuckMode((m) => !m)}
        onStepPointer={handleStepPointer}
        onPlayAudio={onPlayAudio}
        onToggleStuck={onToggleStuck}
        onClearStuckPage={onClearStuckPage}
        onJumpToCell={handleJumpToCell}
        onSelectPage={onSelectPage}
        onOpenProgressCard={onOpenProgressCard}
      />

      {/* Quick 32-Page Picker */}
      <IqraPagePickerModal
        open={showPagePicker}
        book={book}
        currentPage={page}
        theme={theme}
        completedPages={completedPages}
        onClose={() => setShowPagePicker(false)}
        onSelectPage={onSelectPage}
      />
    </div>
  )
}
