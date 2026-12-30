'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Calendar,
  PlusCircle,
  CheckCircle2,
  Trash2,
  Heart,
  Info,
  ShieldCheck,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { getLocalDateKey } from './qibla-utils'

const COMMON_REASONS = [
  "Uzur syar'ie (Haid/Nifas)",
  'Musafir',
  'Sakit',
  'Hamil / Menyusu',
]

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

const SUB_SURFACE = {
  background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function QadhaPuasaView() {
  const qadhaEntries = useQuranPulseStore((s) => s.qadhaPuasaEntries)
  const addQadhaPuasaEntry = useQuranPulseStore((s) => s.addQadhaPuasaEntry)
  const deleteQadhaPuasaEntry = useQuranPulseStore((s) => s.deleteQadhaPuasaEntry)
  const uzurMode = useQuranPulseStore((s) => s.uzurMode)
  const toggleUzurMode = useQuranPulseStore((s) => s.toggleUzurMode)

  const [daysInput, setDaysInput] = useState(1)
  const [entryType, setEntryType] = useState<'owed' | 'completed'>('owed')
  const [reason, setReason] = useState('')
  const [dateInput, setDateInput] = useState(() => getLocalDateKey(new Date()))

  const balance = useMemo(() => {
    let totalOwed = 0
    let totalCompleted = 0
    for (const e of qadhaEntries) {
      if (e.type === 'owed') totalOwed += e.days
      else totalCompleted += e.days
    }
    return {
      totalOwed,
      totalCompleted,
      remaining: Math.max(0, totalOwed - totalCompleted),
    }
  }, [qadhaEntries])

  const completionPct =
    balance.totalOwed > 0
      ? Math.min(100, Math.round((balance.totalCompleted / balance.totalOwed) * 100))
      : 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    addQadhaPuasaEntry({
      days: daysInput,
      type: entryType,
      reason: reason.trim() || undefined,
      date: dateInput || getLocalDateKey(new Date()),
    })
    setDaysInput(1)
    setReason('')
  }

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-12 pt-3 space-y-4"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Balance Summary Hero */}
      <section className="glass-v7 rounded-2xl border p-4 space-y-3" style={CARD_SURFACE}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Penjejak Qadha Puasa
            </h3>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Rekod hari tinggal puasa Ramadhan &amp; baki ganti secara 100% lokal di peranti.
            </p>
          </div>
          <span
            className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium"
            style={{ ...SUB_SURFACE, color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Lokal Sahaja
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div
            className="rounded-xl border p-3"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 12%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
            }}
          >
            <div
              className="text-2xl font-bold tabular-nums"
              style={{ color: 'var(--qp-gold, #d4af37)' }}
            >
              {balance.remaining}
            </div>
            <div className="mt-0.5 text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Baki Qadha
            </div>
          </div>
          <div className="rounded-xl border p-3" style={SUB_SURFACE}>
            <div
              className="text-2xl font-bold tabular-nums"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {balance.totalOwed}
            </div>
            <div className="mt-0.5 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Jumlah Hari
            </div>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{
              background: 'color-mix(in srgb, #10b981 12%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, #10b981 35%, transparent)',
            }}
          >
            <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-300">
              {balance.totalCompleted}
            </div>
            <div className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-200">Telah Diganti</div>
          </div>
        </div>

        {balance.totalOwed > 0 && (
          <div className="space-y-1">
            <div
              className="flex items-center justify-between text-xs"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              <span>Kemajuan Ganti Puasa</span>
              <span className="font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                {completionPct}%
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${completionPct}%`, background: 'var(--qp-gold, #d4af37)' }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Quick Mod Uzur Sync Card (100% Local) */}
      <section
        className="rounded-2xl border p-3.5 flex items-center justify-between gap-3"
        style={CARD_SURFACE}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/12 text-rose-500">
            <Heart className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Mod Uzur / Haid (Jeda Streak Solat)
            </div>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {uzurMode.active
                ? `Aktif sejak ${uzurMode.startedDate || 'hari ini'} — streak solat anda dilindungi.`
                : "Aktifkan semasa uzur syar'ie agar streak solat tidak terputus."}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={uzurMode.active}
          onClick={() => toggleUzurMode(getLocalDateKey(new Date()))}
          className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
          style={{
            background: uzurMode.active
              ? 'color-mix(in srgb, #f43f5e 25%, transparent)'
              : 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
            borderColor: uzurMode.active
              ? '#f43f5e'
              : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
          }}
          aria-label="Togol Mod Uzur atau Haid"
        >
          <span
            className={`h-7 w-7 rounded-full transition-transform ${
              uzurMode.active ? 'translate-x-5' : 'translate-x-0'
            }`}
            style={{
              background: uzurMode.active ? '#f43f5e' : 'var(--qp-text-secondary, #71717a)',
            }}
          />
        </button>
      </section>

      {/* Quick +1 Replaced Button when remaining > 0 */}
      {balance.remaining > 0 && (
        <button
          type="button"
          onClick={() =>
            addQadhaPuasaEntry({
              days: 1,
              type: 'completed',
              reason: 'Puasa Qadha selesai',
              date: getLocalDateKey(new Date()),
            })
          }
          className="qp-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          Tandakan +1 Hari Qadha Selesai Hari Ini
        </button>
      )}

      {/* Add Qadha Entry Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl border p-4 space-y-3" style={CARD_SURFACE}>
        <div className="flex items-center gap-2">
          <PlusCircle className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <h4 className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Catat Rekod Qadha Puasa
          </h4>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setEntryType('owed')}
            className="qp-press min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer"
            style={
              entryType === 'owed'
                ? {
                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                  }
                : { ...SUB_SURFACE, color: 'var(--qp-text-secondary, #a1a1aa)' }
            }
          >
            + Tambah Hari Tinggal
          </button>
          <button
            type="button"
            onClick={() => setEntryType('completed')}
            className="qp-press min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer"
            style={
              entryType === 'completed'
                ? {
                    background: 'color-mix(in srgb, #10b981 16%, transparent)',
                    borderColor: 'color-mix(in srgb, #10b981 50%, transparent)',
                    color: '#10b981',
                  }
                : { ...SUB_SURFACE, color: 'var(--qp-text-secondary, #a1a1aa)' }
            }
          >
            ✓ Rekod Hari Diganti
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="qadha-days"
              className="mb-1 block text-xs"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Bilangan Hari
            </label>
            <input
              id="qadha-days"
              type="number"
              min={1}
              max={60}
              value={daysInput}
              onChange={(e) => setDaysInput(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[44px] w-full rounded-xl border px-3 text-sm outline-none"
              style={{ ...SUB_SURFACE, color: 'var(--qp-text, #f4f4f5)' }}
            />
          </div>
          <div>
            <label
              htmlFor="qadha-date"
              className="mb-1 block text-xs"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Tarikh (Opsyenal)
            </label>
            <input
              id="qadha-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border px-3 text-xs outline-none"
              style={{ ...SUB_SURFACE, color: 'var(--qp-text, #f4f4f5)' }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="qadha-reason"
            className="block text-xs"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Sebab / Catatan (Opsyenal)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className="qp-press min-h-[40px] rounded-lg border px-2.5 text-xs transition-colors cursor-pointer"
                style={
                  reason === preset
                    ? {
                        background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
                        borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 45%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                      }
                    : { ...SUB_SURFACE, color: 'var(--qp-text-secondary, #a1a1aa)' }
                }
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            id="qadha-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Cth: Ramadhan 1447H"
            className="min-h-[44px] w-full rounded-xl border px-3 text-xs outline-none"
            style={{ ...SUB_SURFACE, color: 'var(--qp-text, #f4f4f5)' }}
          />
        </div>

        <button
          type="submit"
          className="qp-press flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-black cursor-pointer"
          style={{ background: 'var(--qp-gold, #d4af37)' }}
        >
          Simpan Rekod Qadha
        </button>
      </form>

      {/* History List */}
      <section className="rounded-2xl border p-4 space-y-2.5" style={CARD_SURFACE}>
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Sejarah Rekod ({qadhaEntries.length})
          </h4>
        </div>

        {qadhaEntries.length === 0 ? (
          <p className="py-3 text-center text-xs" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
            Tiada rekod qadha puasa setakat ini.
          </p>
        ) : (
          <div className="space-y-2">
            {qadhaEntries.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                style={SUB_SURFACE}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="rounded-full border px-2 py-0.5 text-xs font-semibold"
                      style={
                        item.type === 'completed'
                          ? {
                              background: 'color-mix(in srgb, #10b981 15%, transparent)',
                              borderColor: 'color-mix(in srgb, #10b981 35%, transparent)',
                              color: '#10b981',
                            }
                          : {
                              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 15%, transparent)',
                              borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                              color: 'var(--qp-gold, #d4af37)',
                            }
                      }
                    >
                      {item.type === 'completed'
                        ? `Ganti -${item.days} hari`
                        : `Tinggal +${item.days} hari`}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-xs"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    >
                      <Calendar className="h-3 w-3" /> {item.date}
                    </span>
                  </div>
                  {item.reason && (
                    <p className="truncate text-xs" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {item.reason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteQadhaPuasaEntry(item.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:text-red-500 cursor-pointer"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  aria-label="Padam rekod qadha"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Syafi'i Fiqh Note */}
      <div
        className="rounded-xl border p-3 flex items-start gap-2 text-xs leading-relaxed"
        style={{ ...SUB_SURFACE, color: 'var(--qp-text-secondary, #a1a1aa)' }}
      >
        <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <div>
          <span className="font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Panduan Ringkas Mazhab Al-Syafi&apos;i:
          </span>{' '}
          Puasa Ramadhan yang ditinggalkan wajib diqadha sebelum tibanya Ramadhan berikutnya. Data
          disimpan secara peribadi di peranti anda sahaja.
        </div>
      </div>

      <div
        className="flex items-center justify-center gap-1.5 text-xs"
        style={{ color: 'var(--qp-text-muted, #71717a)' }}
      >
        <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        100% Simpanan Lokal · Sifar Penjejakan Awan
      </div>
    </motion.div>
  )
}
