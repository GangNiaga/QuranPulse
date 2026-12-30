'use client'

import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { HardDrive, X } from 'lucide-react'
import type { Reciter } from './types'

const QuranVoiceSearch = dynamic(() => import('../../QuranVoiceSearch'), { ssr: false })
const OfflineAudioManager = dynamic(
  () => import('./OfflineAudioManager').then((m) => m.OfflineAudioManager),
  { ssr: false }
)

interface QuranModalsProps {
  showOfflineManager: boolean
  setShowOfflineManager: (v: boolean) => void
  showVoiceSearch: boolean
  setShowVoiceSearch: (v: boolean) => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  openSurah: (surahId: number, targetVerse?: number) => void
}

export function QuranModals({
  showOfflineManager,
  setShowOfflineManager,
  showVoiceSearch,
  setShowVoiceSearch,
  reciter,
  setReciter,
  openSurah,
}: QuranModalsProps) {
  return (
    <>
      {/* Offline 114-Surah & Audio Download Manager Sheet */}
      <AnimatePresence>
        {showOfflineManager && (
          <motion.div
            className="fixed inset-0 z-[85] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Pengurus Al-Quran & Audio Luar Talian"
          >
            <div className="absolute inset-0" onClick={() => setShowOfflineManager(false)} />
            <motion.div
              className="relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border sm:rounded-3xl"
              style={{
                background: 'var(--qp-bg-medium, #0a0a0a)',
                borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
              initial={{ y: 32, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{ borderColor: 'var(--qp-border, rgba(255,255,255,0.1))' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <HardDrive className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  <h3 className="truncate text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Storan Luar Talian &amp; Audio
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOfflineManager(false)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border cursor-pointer"
                  style={{
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    color: 'var(--qp-text-secondary, #a1a1aa)',
                  }}
                  aria-label="Tutup pengurus luar talian"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="qp-scroll flex-1 overflow-y-auto p-4">
                <OfflineAudioManager
                  reciter={reciter}
                  onReciterChange={(reciterId) => {
                    if (
                      reciterId === 'ar.alafasy' ||
                      reciterId === 'ar.abdurrahmaansudais' ||
                      reciterId === 'ar.husary' ||
                      reciterId === 'ar.hudhaify'
                    ) {
                      setReciter(reciterId)
                    }
                  }}
                  onSelectSurah={(surahNumber) => {
                    setShowOfflineManager(false)
                    openSurah(surahNumber)
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QuranVoiceSearch Modal */}
      <AnimatePresence>
        {showVoiceSearch && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowVoiceSearch(false)} />
            <motion.div
              className="relative w-full max-w-md z-10"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <QuranVoiceSearch
                onClose={() => setShowVoiceSearch(false)}
                onSelectResult={(surahId, verseNumber) => {
                  setShowVoiceSearch(false)
                  openSurah(surahId, verseNumber)
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
