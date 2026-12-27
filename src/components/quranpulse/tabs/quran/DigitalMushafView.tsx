'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, Minimize2,
  CheckCircle2, Loader2, AlertCircle, BookOpen, List, Sparkles,
} from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { toArabicIndicDigits, type VerseData } from './types'
import { segmentTajweedText, TAJWID_COLOR_MAP, TAJWID_RULE_LIST } from './tajweed-utils'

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
  onMarkPageRead,
}: DigitalMushafViewProps) {
  const store = useQuranPulseStore()
  useWakeLock(true)

  const [pageState, setPageState] = useState<{
    page: number
    ayahs: MushafAyahItem[]
    errorMsg: string | null
    sourceLabel: 'api-page' | 'surah-fallback'
  }>({ page: 0, ayahs: [], errorMsg: null, sourceLabel: 'api-page' })
  const [reloadTick, setReloadTick] = useState(0)

  const isLoading = pageState.page !== mushafPage
  const ayahs = isLoading ? [] : pageState.ayahs
  const errorMsg = isLoading ? null : pageState.errorMsg
  const sourceLabel = pageState.sourceLabel

  // Hide-Ayah / Blur Hafazan test mode
  const [hideMode, setHideMode] = useState(false)
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set())

  const isFocusMode = store.focusMode
  const toggleFocus = useCallback(() => {
    store.toggleFocusMode()
  }, [store])

  const isPageMarked = store.isPageRead(mushafPage)

  const triggerReload = useCallback(() => {
    setPageState(prev => ({ ...prev, page: 0 }))
    setReloadTick(t => t + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const targetPage = mushafPage
    fetch(`https://api.alquran.cloud/v1/page/${targetPage}/quran-uthmani`, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(json => {
        if (json.code === 200 && Array.isArray(json.data?.ayahs) && json.data.ayahs.length > 0) {
          const mapped: MushafAyahItem[] = json.data.ayahs.map((a: {
            number: number
            numberInSurah: number
            text: string
            juz?: number
            surah?: { number: number; name: string; englishName?: string }
          }) => {
            const sNum = a.surah?.number ?? selectedSurah
            const sMeta = SURAH_LIST.find(s => s.id === sNum)
            return {
              number: a.number,
              numberInSurah: a.numberInSurah,
              surahNumber: sNum,
              surahNameAr: a.surah?.name || sMeta?.name || '',
              surahNameMs: sMeta?.nameMs || a.surah?.englishName || `Surah ${sNum}`,
              text: a.text,
              juz: a.juz,
            }
          })
          setPageState({ page: targetPage, ayahs: mapped, errorMsg: null, sourceLabel: 'api-page' })
          return
        }
        throw new Error('Data muka surat kosong')
      })
      .catch(err => {
        if ((err as { name?: string })?.name === 'AbortError') return
        if (fallbackVerses.length > 0) {
          const sMeta = SURAH_LIST.find(s => s.id === selectedSurah)
          setPageState({
            page: targetPage,
            ayahs: fallbackVerses.map(v => ({
              number: v.verseNumber,
              numberInSurah: v.verseNumber,
              surahNumber: selectedSurah,
              surahNameAr: sMeta?.name || '',
              surahNameMs: sMeta?.nameMs || `Surah ${selectedSurah}`,
              text: v.arabic,
              juz: sMeta?.juz[0],
            })),
            sourceLabel: 'surah-fallback',
            errorMsg: `Tidak dapat memuatkan muka surat ${targetPage} secara dalam talian. Memaparkan teks surah semasa (${sMeta?.nameMs || selectedSurah}).`,
          })
        } else {
          setPageState({
            page: targetPage,
            ayahs: [],
            sourceLabel: 'api-page',
            errorMsg: `Gagal memuatkan muka surat ${targetPage}. Sila semak sambungan internet anda.`,
          })
        }
      })
    return () => controller.abort()
  }, [mushafPage, fallbackVerses, selectedSurah, reloadTick])

  // Group ayahs by surah cleanly while preserving order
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
    setRevealedKeys(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Top Toolbar */}
      {!isFocusMode && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSwitchToAyatView(primarySurahId)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-amber-500/40 transition-colors"
            >
              <List className="h-3.5 w-3.5 text-amber-400" />
              Ayat / WbW
            </button>
            <button
              type="button"
              onClick={() => {
                setHideMode(prev => !prev)
                setRevealedKeys(new Set())
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                hideMode
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              {hideMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hideMode ? 'Tutup Aktif' : 'Uji Hafazan'}
            </button>
            <button
              type="button"
              onClick={() => setShowTajwid(!showTajwid)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                showTajwid
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tajwid
            </button>
          </div>

          <button
            type="button"
            onClick={toggleFocus}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
            title="Mod Fokus"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fokus
          </button>
        </div>
      )}

      {/* Focus mode exit chip */}
      {isFocusMode && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-zinc-400">
            Muka {mushafPage}/{TOTAL_PAGES} {currentJuz ? `· Juz ${currentJuz}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setHideMode(prev => !prev)
                setRevealedKeys(new Set())
              }}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] border border-zinc-800 bg-zinc-900 text-zinc-300"
            >
              {hideMode ? <Eye className="h-3 w-3 text-amber-400" /> : <EyeOff className="h-3 w-3" />}
              {hideMode ? 'Tutup' : 'Kabur'}
            </button>
            <button
              type="button"
              onClick={toggleFocus}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] border border-amber-500/40 bg-amber-500/10 text-amber-300"
            >
              <Minimize2 className="h-3 w-3" /> Keluar Fokus
            </button>
          </div>
        </div>
      )}

      {/* Page Navigation Bar */}
      <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#0a0a0a] px-3 py-2">
        <button
          type="button"
          onClick={() => {
            setMushafPage(Math.max(1, mushafPage - 1))
            setRevealedKeys(new Set())
          }}
          disabled={mushafPage <= 1}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 disabled:opacity-30"
          aria-label="Muka surat sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-center">
          <div className="text-sm font-semibold text-white">
            Muka {mushafPage} <span className="text-zinc-500 font-normal">/ {TOTAL_PAGES}</span>
          </div>
          <div className="text-[10px] text-amber-400/90">
            {currentJuz ? `Juz ${currentJuz} · ` : ''}
            {sourceLabel === 'api-page' ? 'Susun atur teks API (bukan imej QPC 15-baris)' : 'Sandaran luar talian surah semasa'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMushafPage(Math.min(TOTAL_PAGES, mushafPage + 1))
            setRevealedKeys(new Set())
          }}
          disabled={mushafPage >= TOTAL_PAGES}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 disabled:opacity-30"
          aria-label="Muka surat seterusnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Tajwid Legend when active */}
      {showTajwid && !isFocusMode && (
        <div className="flex flex-wrap gap-2 px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-950">
          {TAJWID_RULE_LIST.map(rule => (
            <div key={rule.key} className="flex items-center gap-1" title={rule.description}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: rule.color }} />
              <span className="text-[10px] text-zinc-300">{rule.label}</span>
            </div>
          ))}
          <span className="w-full text-[9px] text-zinc-500">
            Pewarnaan heuristik berasaskan corak teks Uthmani — rujuk guru bertajwid untuk pengesahan penuh.
          </span>
        </div>
      )}

      {/* Hide-Ayah controls */}
      {hideMode && (
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/5 text-[11px] text-amber-300">
          <span>Ketik mana-mana ayat kabur untuk mendedahkannya</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRevealedKeys(new Set(ayahs.map(a => `${a.surahNumber}-${a.numberInSurah}`)))}
              className="underline hover:text-amber-200"
            >
              Dedah Semua
            </button>
            <button
              type="button"
              onClick={() => setRevealedKeys(new Set())}
              className="underline hover:text-amber-200"
            >
              Kabur Semua
            </button>
          </div>
        </div>
      )}

      {/* Warning banner on fallback/error */}
      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <div className="flex-1">
            <p>{errorMsg}</p>
            <button
              type="button"
              onClick={triggerReload}
              className="mt-1 underline text-amber-300 text-[11px]"
            >
              Cuba muat semula muka {mushafPage}
            </button>
          </div>
        </div>
      )}

      {/* Digital Mushaf Surface */}
      <div
        className="w-full rounded-2xl border border-amber-500/20 bg-[#050505] p-5 min-h-[380px] shadow-inner"
        dir="rtl"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3" dir="ltr">
            <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
            <p className="text-xs text-zinc-400">Memuatkan muka surat {mushafPage}...</p>
          </div>
        ) : groupedSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-center" dir="ltr">
            <BookOpen className="h-8 w-8 text-zinc-600" />
            <p className="text-sm text-zinc-400">Tiada teks ayat untuk muka surat ini.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedSections.map(section => (
              <div key={section.surahNumber} className="space-y-3">
                {/* Surah Header Frame */}
                {(section.ayahs[0]?.numberInSurah === 1 || groupedSections.length > 1) && (
                  <div className="rounded-xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 via-zinc-900 to-amber-500/10 px-4 py-2 text-center">
                    <div className="font-arabic text-xl text-amber-300">{section.surahNameAr}</div>
                    <div className="text-[10px] text-zinc-400 font-sans" dir="ltr">
                      Surah {section.surahNumber} · {section.surahNameMs}
                    </div>
                  </div>
                )}

                {/* Bismillah */}
                {section.ayahs[0]?.numberInSurah === 1 && section.surahNumber !== 1 && section.surahNumber !== 9 && (
                  <p className="text-center font-arabic text-2xl text-amber-400/90 py-1">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                  </p>
                )}

                {/* Flowing RTL Quranic Text */}
                <p className="font-arabic text-[24px] leading-[2.45] text-right text-zinc-100 select-text">
                  {section.ayahs.map(ayah => {
                    const key = `${ayah.surahNumber}-${ayah.numberInSurah}`
                    const isBlurred = hideMode && !revealedKeys.has(key)

                    return (
                      <span
                        key={key}
                        onClick={hideMode ? () => toggleRevealKey(key) : undefined}
                        className={`inline rounded transition-all duration-200 ${
                          hideMode ? 'cursor-pointer hover:bg-amber-500/10' : ''
                        } ${isBlurred ? 'blur-[6px] opacity-40 select-none' : ''}`}
                        title={hideMode ? (isBlurred ? 'Ketik untuk dedah ayat' : 'Ketik untuk kaburkan semula') : `Ayat ${ayah.numberInSurah}`}
                      >
                        {showTajwid && !isBlurred
                          ? segmentTajweedText(ayah.text).map((tok, idx) => (
                            <span
                              key={idx}
                              style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}
                            >
                              {tok.text}
                            </span>
                          ))
                          : ayah.text}
                        {' '}
                        <span className="inline-flex items-center justify-center text-amber-400 text-[18px] mx-1 font-arabic">
                          ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                        </span>
                        {' '}
                      </span>
                    )
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Slider & Mark Read Action */}
      {!isFocusMode && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-zinc-500 font-mono">1</span>
            <input
              type="range"
              min={1}
              max={TOTAL_PAGES}
              value={mushafPage}
              onChange={e => {
                setMushafPage(parseInt(e.target.value, 10))
                setRevealedKeys(new Set())
              }}
              className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer bg-zinc-800 accent-amber-400"
              aria-label="Pilih muka surat Mushaf"
            />
            <span className="text-[10px] text-zinc-500 font-mono">{TOTAL_PAGES}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-zinc-500">
              Sumber teks: api.alquran.cloud (quran-uthmani)
            </span>
            <button
              type="button"
              onClick={() => onMarkPageRead(mushafPage)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isPageMarked
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-amber-500/40'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isPageMarked ? 'Muka Ditanda Dibaca' : 'Tanda Muka Dibaca'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
