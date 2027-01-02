'use client'

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react'
import {
  IQRA_BOOK_THEMES,
  IQRA_TALAQQI_GUIDANCE_MS,
  buildWhatsAppTasmikReport,
  buildWhatsAppTasmikUrl,
  type IqraProgressRecord,
  type IqraProgressStatus,
} from '@/lib/iqra-book-data'
import { IQRA_STATUS_META } from './iqra-paper-palettes'
import { IqraRecordHistoryList } from './IqraRecordHistoryList'

interface IqraProgressCardModalProps {
  open: boolean
  initialBook: number
  initialPage: number
  initialStuckCount?: number
  activeProfileId: string
  activeProfileName: string
  records: IqraProgressRecord[]
  onClose: () => void
  onAddRecord: (input: {
    profileId: string
    profileName: string
    book: number
    page: number
    status: IqraProgressStatus
    stuckCount: number
    note: string
  }) => void
  onDeleteRecord: (id: string) => void
}

export function IqraProgressCardModal({
  open,
  initialBook,
  initialPage,
  initialStuckCount = 0,
  activeProfileId,
  activeProfileName,
  records,
  onClose,
  onAddRecord,
  onDeleteRecord,
}: IqraProgressCardModalProps) {
  const [book, setBook] = useState(initialBook)
  const [page, setPage] = useState(initialPage)
  const [status, setStatus] = useState<IqraProgressStatus>('lancar')
  const [note, setNote] = useState('')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [copiedReport, setCopiedReport] = useState(false)
  const [lastOpenState, setLastOpenState] = useState(false)

  if (open !== lastOpenState) {
    setLastOpenState(open)
    if (open) {
      setBook(initialBook)
      setPage(initialPage)
      setStatus(initialStuckCount > 0 ? 'ulang' : 'lancar')
      setNote('')
      setSavedNotice(null)
      setCopiedReport(false)
    }
  }

  const profileRecords = useMemo(
    () => records.filter((r) => r.profileId === activeProfileId),
    [records, activeProfileId]
  )

  const tasmikInput = useMemo(
    () => ({
      profileName: activeProfileName,
      currentBook: book,
      currentPage: page,
      records: profileRecords,
    }),
    [activeProfileName, book, page, profileRecords]
  )

  const whatsAppUrl = useMemo(() => buildWhatsAppTasmikUrl(tasmikInput), [tasmikInput])

  const handleCopyReport = async () => {
    const text = buildWhatsAppTasmikReport(tasmikInput)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedReport(true)
      setTimeout(() => setCopiedReport(false), 2400)
    } catch {
      setSavedNotice('Sila guna butang Kongsi WhatsApp untuk menghantar laporan.')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onAddRecord({
      profileId: activeProfileId,
      profileName: activeProfileName,
      book,
      page,
      status,
      stuckCount: initialStuckCount,
      note: note.trim(),
    })
    setNote('')
    setSavedNotice(
      status === 'lancar'
        ? `Direkod Lancar: Iqra' ${book} Ms ${page}.`
        : status === 'lulus-ebta'
          ? `Lulus EBTA Iqra' ${book} direkodkan.`
          : `Direkod Perlu Ulang: Iqra' ${book} Ms ${page}.`
    )
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Kad Kemajuan Iqra"
            className="relative w-full max-w-xl rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[88dvh] shadow-2xl"
            style={{
              background: 'var(--qp-card-bg)',
              color: 'var(--qp-text)',
              border: '1px solid var(--qp-border)',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="px-4 pt-2.5 pb-3.5 shrink-0"
              style={{ background: 'var(--qp-gold-bright)', color: '#141417' }}
            >
              <div className="flex justify-center pb-2 sm:hidden" aria-hidden="true">
                <div className="h-1.5 w-10 rounded-full bg-black/25" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-black/15 shrink-0">
                    <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">Kad Kemajuan Iqra&apos; 1–6</h3>
                    <p className="text-xs opacity-85 truncate">
                      {activeProfileName} · Laporan Tasmik
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup Kad Kemajuan Iqra"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center bg-black/15 shrink-0 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              className="p-4 overflow-y-auto space-y-4 qp-scroll"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <form
                onSubmit={handleSubmit}
                className="rounded-xl p-3.5 space-y-3"
                style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="kad-book" className="block text-xs font-bold mb-1" style={{ color: 'var(--qp-text-secondary)' }}>
                      Jilid Iqra&apos;
                    </label>
                    <select
                      id="kad-book"
                      value={book}
                      onChange={(e) => setBook(Number(e.target.value))}
                      className="w-full min-h-[42px] rounded-xl px-2.5 text-xs font-semibold outline-none"
                      style={{
                        background: 'var(--qp-card-bg)',
                        color: 'var(--qp-text)',
                        border: '1px solid var(--qp-border)',
                      }}
                    >
                      {IQRA_BOOK_THEMES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.colorNameMs})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="kad-page" className="block text-xs font-bold mb-1" style={{ color: 'var(--qp-text-secondary)' }}>
                      Muka Surat (1–32)
                    </label>
                    <input
                      id="kad-page"
                      type="number"
                      min={1}
                      max={32}
                      value={page}
                      onChange={(e) => setPage(Math.max(1, Math.min(32, Number(e.target.value) || 1)))}
                      className="w-full min-h-[42px] rounded-xl px-3 text-xs font-semibold tabular-nums outline-none"
                      style={{
                        background: 'var(--qp-card-bg)',
                        color: 'var(--qp-text)',
                        border: '1px solid var(--qp-border)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['lancar', 'ulang', 'lulus-ebta'] as IqraProgressStatus[]).map((st) => {
                    const active = status === st
                    const meta = IQRA_STATUS_META[st]
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(st)}
                        className="min-h-[42px] px-2 rounded-xl text-xs leading-tight font-bold flex items-center justify-center gap-1 cursor-pointer"
                        style={{
                          background: active ? meta.bg : 'var(--qp-card-bg)',
                          color: active ? meta.color : 'var(--qp-text-secondary)',
                          border: `1.5px solid ${active ? meta.border : 'var(--qp-border)'}`,
                        }}
                      >
                        {st === 'lancar' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        {st === 'ulang' && <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        {st === 'lulus-ebta' && <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{meta.shortLabel}</span>
                      </button>
                    )
                  })}
                </div>

                <input
                  type="text"
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  aria-label="Catatan guru atau ibu bapa"
                  placeholder="Catatan guru / ibu bapa (pilihan)"
                  className="w-full min-h-[42px] rounded-xl px-3 text-xs outline-none"
                  style={{
                    background: 'var(--qp-card-bg)',
                    color: 'var(--qp-text)',
                    border: '1px solid var(--qp-border)',
                  }}
                />

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: 'var(--qp-gold-bright)', color: '#141417' }}
                >
                  Simpan ke Kad Kemajuan
                </button>
                {savedNotice && (
                  <p className="text-xs font-semibold text-center" style={{ color: 'var(--qp-emerald-text)' }}>
                    {savedNotice}
                  </p>
                )}
              </form>

              {/* WhatsApp Tasmik Report */}
              <div
                className="rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                style={{
                  background: 'var(--qp-emerald-soft)',
                  border: '1px solid var(--qp-emerald-border)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold" style={{ color: 'var(--qp-emerald-text)' }}>
                    Kongsi Laporan Tasmik (WhatsApp)
                  </p>
                  <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                    Iqra&apos; {book} Ms {page} · {activeProfileName}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      background: 'var(--qp-card-bg)',
                      color: 'var(--qp-emerald-text)',
                      border: '1px solid var(--qp-emerald-border)',
                    }}
                  >
                    {copiedReport ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedReport ? 'Disalin' : 'Salin'}</span>
                  </button>
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    style={{ background: 'var(--qp-emerald-text)', color: '#061511' }}
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Records */}
              <IqraRecordHistoryList
                profileName={activeProfileName}
                records={profileRecords}
                onDeleteRecord={onDeleteRecord}
              />

              <p className="text-xs text-center leading-relaxed" style={{ color: 'var(--qp-text-muted)' }}>
                {IQRA_TALAQQI_GUIDANCE_MS}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
