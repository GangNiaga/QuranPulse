'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Award, Flag, Volume2 } from 'lucide-react'
import {
  IQRA_TALAQQI_GUIDANCE_MS,
  TAJWID_STYLES,
  toArabicIndic,
  type IqraBookPage,
  type IqraBookTheme,
  type IqraCell,
  type IqraPaperTheme,
  type TajwidTag,
} from '@/lib/iqra-book-data'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'
import { IQRA_PAPER_PALETTES } from './iqra-paper-palettes'

interface IqraBookSheetProps {
  theme: IqraBookTheme
  pageData: IqraBookPage
  pageKey: string
  paperTheme: IqraPaperTheme
  activeProfileName: string
  isEbtaBookPassed: boolean
  effectiveShowRumi: boolean
  showTajwidColor: boolean
  pageTajwidTags: TajwidTag[]
  pointerIdx: number
  stuckCells: string[]
  playingAudio: string | null
  cellIndexMap: Map<string, number>
  onTouchStart: (e: React.TouchEvent) => void
  onTouchEnd: (e: React.TouchEvent) => void
  onPlayAudio: (text: string, id: string, speed?: number) => void
  onCellActivate: (cell: IqraCell, flatIndex: number) => void
}

export function IqraBookSheet({
  theme,
  pageData,
  pageKey,
  paperTheme,
  activeProfileName,
  isEbtaBookPassed,
  effectiveShowRumi,
  showTajwidColor,
  pageTajwidTags,
  pointerIdx,
  stuckCells,
  playingAudio,
  cellIndexMap,
  onTouchStart,
  onTouchEnd,
  onPlayAudio,
  onCellActivate,
}: IqraBookSheetProps) {
  const paper = IQRA_PAPER_PALETTES[paperTheme]
  const isDarkPaper = paperTheme === 'dark'
  const colsCount = pageData.rows[0]?.length ?? 3

  return (
    <motion.section
      key={pageKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-label={`${theme.title} Halaman ${pageData.page}`}
      className="rounded-2xl overflow-hidden shadow-lg"
      style={{
        background: paper.pageBg,
        border: `1px solid ${paper.outerFrame}`,
        color: paper.ink,
      }}
    >
      {/* Authentic Darul Fikir Book Spine Header */}
      <div
        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-white"
        style={{ background: `linear-gradient(90deg, ${theme.spineHex}, ${theme.coverHex})` }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            dir="rtl"
            lang="ar"
            className="font-arabic text-xl font-bold leading-none shrink-0"
            aria-hidden="true"
          >
            {theme.arabicNumber}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">
              {theme.title} · {pageData.titleMs}
            </div>
            <div className="text-xs opacity-90 truncate">
              {theme.colorNameMs} · {activeProfileName}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0 leading-tight">
          <div dir="rtl" lang="ar" className="font-arabic text-lg font-bold leading-none">
            {toArabicIndic(pageData.page)}
          </div>
          <div className="text-xs opacity-90 tabular-nums">ms {pageData.page}</div>
        </div>
      </div>

      <div className="p-2.5 sm:p-4 space-y-2.5">
        {pageData.isEvaluasi && (
          <div
            className="rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"
            style={{
              background: isDarkPaper ? 'var(--qp-warn-bg)' : '#FEF3C7',
              border: `1px solid ${isDarkPaper ? 'var(--qp-warn-border)' : '#F59E0B'}`,
              color: isDarkPaper ? 'var(--qp-warn-text)' : '#78350F',
            }}
          >
            <span className="flex items-center gap-1.5">
              <Award className="h-4 w-4 shrink-0" />
              Mod Evaluasi (EBTA) · Rumi dikunci bagi uji kelancaran sebenar
            </span>
            {isEbtaBookPassed && <span className="text-xs font-bold">Lulus EBTA</span>}
          </div>
        )}

        {/* Kotak Pokok Bahasan */}
        <div
          className="rounded-xl p-2.5 sm:p-3 text-center"
          style={{ background: paper.boxBg, border: `2px solid ${theme.coverHex}` }}
        >
          <div className="flex items-center justify-between gap-2 mb-2 text-xs">
            <span
              className="font-semibold truncate"
              style={{ color: isDarkPaper ? 'var(--qp-gold)' : theme.accentTextHex }}
            >
              Pokok Bahasan{pageData.pokokBahasan.ruleTag ? ` · ${pageData.pokokBahasan.ruleTag}` : ''}
            </span>
            <button
              type="button"
              onClick={() =>
                onPlayAudio(pageData.pokokBahasan.display.join(' ، '), `pokok-${pageKey}`, 0.8)
              }
              aria-pressed={playingAudio === `pokok-${pageKey}`}
              className="relative inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-xl text-xs leading-tight font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                background:
                  playingAudio === `pokok-${pageKey}`
                    ? theme.coverHex
                    : isDarkPaper
                      ? 'var(--qp-card-bg)'
                      : '#FFFFFF',
                color:
                  playingAudio === `pokok-${pageKey}`
                    ? '#FFFFFF'
                    : isDarkPaper
                      ? 'var(--qp-text)'
                      : theme.accentTextHex,
                border: `1px solid ${playingAudio === `pokok-${pageKey}` ? theme.coverHex : paper.border}`,
              }}
            >
              <AudioPulseRing
                active={playingAudio === `pokok-${pageKey}`}
                color={theme.coverHex}
                rounded="xl"
                subtle
              />
              {playingAudio === `pokok-${pageKey}` ? (
                <AudioWaveform
                  active
                  bars={4}
                  size="xs"
                  color="#FFFFFF"
                  seed={`pokok-${pageKey}`}
                />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="relative z-10">
                {playingAudio === `pokok-${pageKey}` ? 'Bunyi...' : 'Dengar'}
              </span>
            </button>
          </div>

          <div dir="rtl" lang="ar" className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 py-1">
            {pageData.pokokBahasan.display.map((token, idx) => {
              const tokenId = `pokok-tok-${pageKey}-${idx}`
              const isPlaying = playingAudio === tokenId
              return (
                <button
                  key={`${tokenId}-${token}`}
                  type="button"
                  onClick={() => onPlayAudio(token, tokenId, 0.78)}
                  aria-label={`Dengar contoh ${token}`}
                  aria-pressed={isPlaying}
                  className="relative font-arabic text-3xl sm:text-4xl font-bold leading-relaxed min-h-[48px] min-w-[48px] px-2.5 py-1 rounded-xl cursor-pointer transition-transform active:scale-95"
                  style={{
                    color: paper.ink,
                    background: isPlaying ? paper.pointerBg : 'transparent',
                  }}
                >
                  <AudioPulseRing active={isPlaying} color={theme.coverHex} rounded="xl" subtle />
                  <span className="relative z-10">{token}</span>
                </button>
              )
            })}
          </div>

          {effectiveShowRumi && (
            <p className="text-xs mt-1.5 font-medium" style={{ color: paper.mutedInk }}>
              {pageData.pokokBahasan.rumiHint}
            </p>
          )}
        </div>

        {/* Tajwid Legend */}
        {showTajwidColor && pageTajwidTags.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs px-1"
            style={{ color: paper.mutedInk }}
          >
            <span className="font-semibold">Warna Tajwid:</span>
            {pageTajwidTags.map((tag) => {
              const st = TAJWID_STYLES[tag]
              const ink = isDarkPaper ? st.darkInk : st.lightInk
              return (
                <span key={tag} className="inline-flex items-center gap-1 font-medium">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ background: ink }}
                    aria-hidden="true"
                  />
                  <span style={{ color: ink }}>{st.labelMs}</span>
                </span>
              )
            })}
          </div>
        )}

        {/* RTL Practice Grid (6-8 Rows) */}
        <div
          dir="rtl"
          lang="ar"
          className="rounded-xl overflow-hidden"
          style={{ border: `1px solid ${paper.cellDivider}` }}
          data-testid="iqra-rtl-grid"
        >
          {pageData.rows.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))`,
                borderBottom:
                  rowIdx < pageData.rows.length - 1 ? `1px solid ${paper.cellDivider}` : 'none',
              }}
            >
              {row.map((cell, colIdx) => {
                const flatIndex = cellIndexMap.get(cell.id) ?? 0
                const isPointed = flatIndex === pointerIdx
                const isStuck = stuckCells.includes(cell.id)
                const isPlaying =
                  playingAudio === `cell-${cell.id}` || playingAudio === `ptr-${cell.id}`
                const tajwidStyle =
                  showTajwidColor && cell.tajwid ? TAJWID_STYLES[cell.tajwid] : null
                const inkColor = tajwidStyle
                  ? isDarkPaper
                    ? tajwidStyle.darkInk
                    : tajwidStyle.lightInk
                  : paper.ink
                const bg = isPointed
                  ? paper.pointerBg
                  : isStuck
                    ? paper.stuckBg
                    : tajwidStyle
                      ? tajwidStyle.tintBg
                      : 'transparent'

                return (
                  <button
                    key={cell.id}
                    type="button"
                    onClick={() => onCellActivate(cell, flatIndex)}
                    aria-label={`Baris ${rowIdx + 1} petak ${colIdx + 1}: ${cell.arabic}`}
                    aria-pressed={isPointed}
                    className="relative flex flex-col items-center justify-center px-1.5 py-3 min-h-[64px] sm:min-h-[76px] min-w-0 cursor-pointer transition-colors"
                    style={{
                      background: bg,
                      borderLeft:
                        colIdx < row.length - 1 ? `1px solid ${paper.cellDivider}` : 'none',
                      boxShadow: isPointed ? `inset 0 0 0 2px ${paper.pointerRing}` : 'none',
                    }}
                  >
                    {isStuck && (
                      <span
                        className="absolute top-1 left-1 inline-flex items-center px-1 py-0.5 rounded"
                        style={{
                          background: isDarkPaper ? 'var(--qp-warn-bg)' : '#FEF3C7',
                          color: isDarkPaper ? 'var(--qp-warn-text)' : '#92400E',
                        }}
                        title="Petak tersangkut (CBSA)"
                      >
                        <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}

                    <AudioPulseRing
                      active={isPlaying}
                      color={theme.coverHex}
                      rounded="none"
                      subtle
                    />
                    {isPlaying && (
                      <span className="absolute top-1.5 right-1.5 z-10 inline-flex" aria-hidden="true">
                        <AudioWaveform
                          active
                          bars={4}
                          size="xs"
                          color={theme.coverHex}
                          seed={`cell-${cell.id}`}
                        />
                      </span>
                    )}

                    <span
                      className={`font-arabic font-semibold text-center leading-relaxed break-words max-w-full ${
                        colsCount === 2 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[28px]'
                      }`}
                      style={{ color: inkColor }}
                    >
                      {cell.arabic}
                    </span>

                    {effectiveShowRumi && (
                      <span
                        dir="ltr"
                        className="text-xs mt-1 font-medium leading-tight text-center break-words max-w-full"
                        style={{ color: paper.mutedInk }}
                      >
                        {cell.rumi}
                      </span>
                    )}

                    {isPointed && (
                      <span
                        className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-8 rounded-full"
                        style={{ background: paper.pointerRing }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* Nota Guru / Ibu Bapa */}
        <div
          className="rounded-xl px-3 py-2.5 text-xs leading-relaxed space-y-1.5"
          style={{
            background: paper.noteBg,
            border: `1px solid ${paper.border}`,
            color: paper.mutedInk,
          }}
        >
          <p>
            <span className="font-bold" style={{ color: paper.ink }}>
              Panduan Guru / Ibu Bapa:{' '}
            </span>
            {pageData.teacherNote}
          </p>
          <p className="text-xs opacity-90">{IQRA_TALAQQI_GUIDANCE_MS}</p>
        </div>
      </div>
    </motion.section>
  )
}
