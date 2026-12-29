'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { CheckCircle2, Loader2, AlertCircle, BookOpen } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { getOfflinePage, stripLeadingBismillah } from '@/lib/quran/offline-store'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { toArabicIndicDigits, type VerseData } from './types'
import { segmentTajweedText, TAJWID_COLOR_MAP } from './tajweed-utils'
import { getArabicFontClass } from '@/components/quranpulse/malaysia-time'
import { MushafToolbar } from './MushafToolbar'

interface MushafAyahItem {
  number: number
  numberInSurah: number
  surahNumber: number
  surahNameAr: string
  surahNameMs: string
  text: string
  juz?: number
}

interface DigitalMushafViewProps {
  mushafPage: number
  setMushafPage: (page: number) => void
  selectedSurah: number
  fallbackVerses: VerseData[]
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  onSwitchToAyatView: (surahId: number) => void
  onBackToList?: () => void
  onMarkPageRead: (page: number) => void
}

const TOTAL_PAGES = 604

export function DigitalMushafView({
  mushafPage,
  setMushafPage,
  selectedSurah,
  fallbackVerses,
  showTajwid,
  setShowTajwid,
  onSwitchToAyatView,
  onBackToList,
  onMarkPageRead,
}: DigitalMushafViewProps) {
  const store = useQuranPulseStore()
  useWakeLock(true)

  const [pageState, setPageState] = useState<{
    page: number
    ayahs: MushafAyahItem[]
    errorMsg: string | null
    sourceLabel: 'offline-bundled' | 'api-page' | 'surah-fallback'
  }>({ page: 0, ayahs: [], errorMsg: null, sourceLabel: 'offline-bundled' })
  const [reloadTick, setReloadTick] = useState(0)

  const isLoading = pageState.page !== mushafPage
  const ayahs = useMemo(() => (isLoading ? [] : pageState.ayahs), [isLoading, pageState.ayahs])
  const errorMsg = isLoading ? null : pageState.errorMsg
  const sourceLabel = pageState.sourceLabel

  const [hideMode, setHideMode] = useState(false)
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set())

  const isFocusMode = store.focusMode
  const toggleFocus = useCallback(() => store.toggleFocusMode(), [store])
  const isPageMarked = store.isPageRead(mushafPage)

  const triggerReload = useCallback(() => {
    setPageState((prev) => ({ ...prev, page: 0 }))
    setReloadTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const targetPage = mushafPage

    ;(async () => {
      try {
        const offlineAyahs = await getOfflinePage(targetPage)
        if (!cancelled && offlineAyahs && offlineAyahs.length > 0) {
          const mapped: MushafAyahItem[] = offlineAyahs.map((a) => {
            const sMeta = SURAH_LIST.find((s) => s.id === a.surahNumber)
            return {
              number: a.number,
              numberInSurah: a.numberInSurah,
              surahNumber: a.surahNumber,
              surahNameAr: sMeta?.name || '',
              surahNameMs: sMeta?.nameMs || `Surah ${a.surahNumber}`,
              text: a.text,
              juz: sMeta?.juz[0],
            }
          })
          setPageState({ page: targetPage, ayahs: mapped, errorMsg: null, sourceLabel: 'offline-bundled' })
          return
        }

        const res = await fetch(`https://api.alquran.cloud/v1/page/${targetPage}/quran-uthmani`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        if (cancelled) return
        if (json.code === 200 && Array.isArray(json.data?.ayahs) && json.data.ayahs.length > 0) {
          const mapped: MushafAyahItem[] = json.data.ayahs.map(
            (a: {
              number: number
              numberInSurah: number
              text: string
              juz?: number
              surah?: { number: number; name: string; englishName?: string }
            }) => {
              const sNum = a.surah?.number ?? selectedSurah
              const sMeta = SURAH_LIST.find((s) => s.id === sNum)
              return {
                number: a.number,
                numberInSurah: a.numberInSurah,
                surahNumber: sNum,
                surahNameAr: a.surah?.name || sMeta?.name || '',
                surahNameMs: sMeta?.nameMs || a.surah?.englishName || `Surah ${sNum}`,
                text: stripLeadingBismillah(a.text, sNum, a.numberInSurah),
                juz: a.juz,
              }
            }
          )
          setPageState({ page: targetPage, ayahs: mapped, errorMsg: null, sourceLabel: 'api-page' })
          return
        }
        throw new Error('Data muka surat kosong')
      } catch (err) {
        if (cancelled || (err as { name?: string })?.name === 'AbortError') return
        if (fallbackVerses.length > 0) {
          const sMeta = SURAH_LIST.find((s) => s.id === selectedSurah)
          setPageState({
            page: targetPage,
            ayahs: fallbackVerses.map((v) => ({
              number: v.verseNumber,
              numberInSurah: v.verseNumber,
              surahNumber: selectedSurah,
              surahNameAr: sMeta?.name || '',
              surahNameMs: sMeta?.nameMs || `Surah ${selectedSurah}`,
              text: v.arabic,
              juz: sMeta?.juz[0],
            })),
            sourceLabel: 'surah-fallback',
            errorMsg: `Memaparkan teks surah semasa (${sMeta?.nameMs || selectedSurah}) secara luar talian.`,
          })
        } else {
          setPageState({
            page: targetPage,
            ayahs: [],
            sourceLabel: 'api-page',
            errorMsg: `Gagal memuatkan muka surat ${targetPage}.`,
          })
        }
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [mushafPage, fallbackVerses, selectedSurah, reloadTick])

  const groupedSections = useMemo(() => {
    const groups: { surahNumber: number; surahNameAr: string; surahNameMs: string; ayahs: MushafAyahItem[] }[] = []
    for (const a of ayahs) {
      const last = groups[groups.length - 1]
      if (last && last.surahNumber === a.surahNumber) {
        last.ayahs.push(a)
      } else {
        groups.push({
          surahNumber: a.surahNumber,
          surahNameAr: a.surahNameAr,
          surahNameMs: a.surahNameMs,
          ayahs: [a],
        })
      }
    }
    return groups
  }, [ayahs])

  const primarySurahId = groupedSections[0]?.surahNumber ?? selectedSurah
  const currentJuz = ayahs[0]?.juz

  const toggleRevealKey = (key: string) => {
    setRevealedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <MushafToolbar
        mushafPage={mushafPage}
        totalPages={TOTAL_PAGES}
        setMushafPage={setMushafPage}
        primarySurahId={primarySurahId}
        currentJuz={currentJuz}
        sourceLabel={sourceLabel}
        isFocusMode={isFocusMode}
        toggleFocus={toggleFocus}
        hideMode={hideMode}
        onToggleHideMode={() => { setHideMode((prev) => !prev); setRevealedKeys(new Set()) }}
        onRevealAll={() => setRevealedKeys(new Set(ayahs.map((a) => `${a.surahNumber}-${a.numberInSurah}`)))}
        onBlurAll={() => setRevealedKeys(new Set())}
        showTajwid={showTajwid}
        setShowTajwid={setShowTajwid}
        onSwitchToAyatView={onSwitchToAyatView}
        onBackToList={onBackToList}
        onResetRevealed={() => setRevealedKeys(new Set())}
      />

      {errorMsg && (
        <div
          className="flex items-start gap-2 rounded-xl px-3 py-2 text-xs"
          style={{
            border: '1px solid rgba(212, 175, 55, 0.35)',
            background: 'rgba(212, 175, 55, 0.1)',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <div className="flex-1">
            <p>{errorMsg}</p>
            <button
              type="button"
              onClick={triggerReload}
              className="mt-1 underline text-xs cursor-pointer"
              style={{ color: 'var(--qp-gold, #d4af37)' }}
            >
              Cuba muat semula muka {mushafPage}
            </button>
          </div>
        </div>
      )}

      <div
        className="glass-v7 w-full rounded-2xl p-5 min-h-[380px] shadow-inner"
        style={{
          background: 'var(--qp-card-bg, #050505)',
          border: '1px solid rgba(212, 175, 55, 0.25)',
        }}
        dir="rtl"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3" dir="ltr">
            <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Memuatkan muka surat {mushafPage}...</p>
          </div>
        ) : groupedSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-center" dir="ltr">
            <BookOpen className="h-8 w-8 opacity-40" />
            <p className="text-sm" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Tiada teks ayat untuk muka surat ini.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedSections.map((section) => (
              <div key={section.surahNumber} className="space-y-3">
                {(section.ayahs[0]?.numberInSurah === 1 || groupedSections.length > 1) && (
                  <div
                    className="rounded-xl px-4 py-2 text-center"
                    style={{
                      background: 'var(--qp-bg-medium, #0a0a0a)',
                      border: '1px solid rgba(212, 175, 55, 0.3)',
                    }}
                  >
                    <div className="font-arabic text-xl" style={{ color: 'var(--qp-gold, #d4af37)' }}>{section.surahNameAr}</div>
                    <div className="text-xs font-sans" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }} dir="ltr">
                      Surah {section.surahNumber} · {section.surahNameMs}
                    </div>
                  </div>
                )}

                {section.ayahs[0]?.numberInSurah === 1 && section.surahNumber !== 1 && section.surahNumber !== 9 && (
                  <p className="text-center font-arabic text-2xl py-1" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                  </p>
                )}

                <p
                  className={`font-arabic text-right select-text ${getArabicFontClass(store.arabicFontSize, store.elderlyMode)}`}
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  {section.ayahs.map((ayah) => {
                    const key = `${ayah.surahNumber}-${ayah.numberInSurah}`
                    const isBlurred = hideMode && !revealedKeys.has(key)
                    return (
                      <span
                        key={key}
                        onClick={hideMode ? () => toggleRevealKey(key) : undefined}
                        className={`inline rounded transition-all duration-200 ${hideMode ? 'cursor-pointer hover:bg-[#d4af37]/10' : ''} ${isBlurred ? 'blur-[6px] opacity-40 select-none' : ''}`}
                      >
                        {showTajwid && !isBlurred
                          ? segmentTajweedText(ayah.text).map((tok, idx) => (
                              <span key={idx} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
                                {tok.text}
                              </span>
                            ))
                          : ayah.text}{' '}
                        <span
                          className="inline-flex items-center justify-center text-[18px] mx-1 font-arabic"
                          style={{ color: 'var(--qp-gold, #d4af37)' }}
                        >
                          ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                        </span>{' '}
                      </span>
                    )
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {!isFocusMode && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="qp-tabular text-xs font-mono" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>1</span>
            <input
              type="range"
              min={1}
              max={TOTAL_PAGES}
              value={mushafPage}
              onChange={(e) => {
                setMushafPage(parseInt(e.target.value, 10))
                setRevealedKeys(new Set())
              }}
              className="flex-1 h-2 rounded-full appearance-none cursor-pointer accent-[#d4af37]"
              style={{ background: 'var(--qp-bg-light, #141417)' }}
              aria-label="Pilih muka surat Mushaf"
            />
            <span className="qp-tabular text-xs font-mono" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{TOTAL_PAGES}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Rasm Uthmani (604 muka)</span>
            <button
              type="button"
              onClick={() => onMarkPageRead(mushafPage)}
              className="qp-press min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer"
              style={
                isPageMarked
                  ? { background: 'rgba(27,107,90,0.18)', border: '1px solid rgba(27,107,90,0.45)', color: 'var(--qp-accent, #10b981)' }
                  : { background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', color: 'var(--qp-text, #f4f4f5)' }
              }
            >
              <CheckCircle2 className="h-4 w-4" />
              {isPageMarked ? 'Muka Ditanda Dibaca' : 'Tanda Muka Dibaca'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
