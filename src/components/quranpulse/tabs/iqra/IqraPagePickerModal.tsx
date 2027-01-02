'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { toArabicIndic, type IqraBookTheme } from '@/lib/iqra-book-data'

interface IqraPagePickerModalProps {
  open: boolean
  book: number
  currentPage: number
  theme: IqraBookTheme
  completedPages: Set<string>
  onClose: () => void
  onSelectPage: (page: number) => void
}

export function IqraPagePickerModal({
  open,
  book,
  currentPage,
  theme,
  completedPages,
  onClose,
  onSelectPage,
}: IqraPagePickerModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Pilih Halaman ${theme.title}`}
            className="relative w-full max-w-lg rounded-t-3xl sm:rounded-2xl px-4 pt-2 sm:p-5 max-h-[82dvh] overflow-y-auto qp-scroll"
            style={{
              background: 'var(--qp-card-bg)',
              border: '1px solid var(--qp-border)',
              color: 'var(--qp-text)',
              paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <div className="flex justify-center pt-1 pb-2 sm:hidden" aria-hidden="true">
              <div className="h-1.5 w-10 rounded-full bg-white/20" />
            </div>

            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">
                  Pilih Muka Surat · {theme.title}
                </h3>
                <p className="text-xs truncate" style={{ color: 'var(--qp-text-secondary)' }}>
                  {theme.subtitle} ({theme.pages} ms)
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pemilih muka surat"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{ background: 'var(--qp-bg-medium)', color: 'var(--qp-text)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {Array.from({ length: theme.pages }, (_, idx) => {
                const pNum = idx + 1
                const isCurrent = pNum === currentPage
                const isDone = completedPages.has(`${book}-${pNum}`)
                const isEbta = pNum === theme.ebtaPage

                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => {
                      onSelectPage(pNum)
                      onClose()
                    }}
                    className="min-h-[48px] rounded-xl flex flex-col items-center justify-center text-xs font-bold tabular-nums cursor-pointer transition-colors"
                    style={{
                      background: isCurrent
                        ? theme.coverHex
                        : isEbta
                          ? 'var(--qp-accent-soft)'
                          : isDone
                            ? 'var(--qp-emerald-soft)'
                            : 'var(--qp-bg-medium)',
                      color: isCurrent
                        ? '#FFFFFF'
                        : isEbta
                          ? 'var(--qp-gold)'
                          : isDone
                            ? 'var(--qp-emerald-text)'
                            : 'var(--qp-text)',
                      border: `1px solid ${
                        isCurrent
                          ? 'rgba(255,255,255,0.35)'
                          : isEbta
                            ? 'var(--qp-accent-border)'
                            : isDone
                              ? 'var(--qp-emerald-border)'
                              : 'var(--qp-border)'
                      }`,
                    }}
                  >
                    <span>{pNum}</span>
                    <span className="text-xs leading-tight font-medium opacity-90 flex items-center justify-center">
                      {isEbta ? (
                        'EBTA'
                      ) : isDone ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        toArabicIndic(pNum)
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
