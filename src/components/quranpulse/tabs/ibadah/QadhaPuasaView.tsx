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
  'Uzur syar\'ie (Haid/Nifas)',
  'Musafir',
  'Sakit',
  'Hamil / Menyusu',
]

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
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 pt-1 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Balance Summary Hero */}
      <section className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-zinc-100">Penjejak Qadha Puasa</h3>
            <p className="text-xs text-zinc-400">
              Rekod hari tinggal puasa Ramadhan &amp; baki ganti secara 100% lokal di peranti.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-white/10 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300">
            Lokal Sahaja
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 p-3">
            <div className="text-2xl font-bold tabular-nums text-[#d4af37]">{balance.remaining}</div>
            <div className="mt-0.5 text-[11px] font-medium text-zinc-300">Baki Qadha</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-950 p-3">
            <div className="text-2xl font-bold tabular-nums text-zinc-100">{balance.totalOwed}</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">Jumlah Hari</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-2xl font-bold tabular-nums text-emerald-300">{balance.totalCompleted}</div>
            <div className="mt-0.5 text-[11px] text-emerald-200">Telah Diganti</div>
          </div>
        </div>

        {balance.totalOwed > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Kemajuan Ganti Puasa</span>
              <span className="font-semibold text-[#d4af37]">{completionPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className="h-full rounded-full bg-[#d4af37] transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Quick Mod Uzur Sync Card (100% Local) */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
            <Heart className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100">Mod Uzur / Haid (Jeda Streak Solat)</div>
            <p className="mt-0.5 text-xs text-zinc-400">
              {uzurMode.active
                ? `Aktif sejak ${uzurMode.startedDate || 'hari ini'} — streak solat anda dilindungi.`
                : 'Aktifkan semasa uzur syar\'ie agar streak solat tidak terputus.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={uzurMode.active}
          onClick={() => toggleUzurMode(getLocalDateKey(new Date()))}
          className={`relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer ${
            uzurMode.active ? 'border-rose-400 bg-rose-500/25' : 'border-white/15 bg-zinc-900'
          }`}
          aria-label="Togol Mod Uzur atau Haid"
        >
          <span
            className={`h-7 w-7 rounded-full transition-transform ${
              uzurMode.active ? 'translate-x-5 bg-rose-300' : 'translate-x-0 bg-zinc-500'
            }`}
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
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          Tandakan +1 Hari Qadha Selesai Hari Ini
        </button>
      )}

      {/* Add Qadha Entry Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-[#d4af37]" />
          <h4 className="text-xs font-semibold text-zinc-100">Catat Rekod Qadha Puasa</h4>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setEntryType('owed')}
            className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              entryType === 'owed'
                ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            + Tambah Hari Tinggal
          </button>
          <button
            type="button"
            onClick={() => setEntryType('completed')}
            className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              entryType === 'completed'
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            ✓ Rekod Hari Diganti
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="qadha-days" className="mb-1 block text-xs text-zinc-400">
              Bilangan Hari
            </label>
            <input
              id="qadha-days"
              type="number"
              min={1}
              max={60}
              value={daysInput}
              onChange={(e) => setDaysInput(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-[#d4af37]/50"
            />
          </div>
          <div>
            <label htmlFor="qadha-date" className="mb-1 block text-xs text-zinc-400">
              Tarikh (Opsyenal)
            </label>
            <input
              id="qadha-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-[#d4af37]/50"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="qadha-reason" className="block text-xs text-zinc-400">
            Sebab / Catatan (Opsyenal)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`min-h-[36px] rounded-lg border px-2.5 text-xs transition-colors cursor-pointer ${
                  reason === preset
                    ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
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
            className="min-h-[44px] w-full rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
          />
        </div>

        <button
          type="submit"
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] text-xs font-bold text-black hover:bg-[#e5c454] cursor-pointer"
        >
          Simpan Rekod Qadha
        </button>
      </form>

      {/* History List */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-zinc-200">
            Sejarah Rekod ({qadhaEntries.length})
          </h4>
        </div>

        {qadhaEntries.length === 0 ? (
          <p className="py-3 text-center text-xs text-zinc-500">
            Tiada rekod qadha puasa setakat ini.
          </p>
        ) : (
          <div className="space-y-2">
            {qadhaEntries.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-zinc-950 px-3 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        item.type === 'completed'
                          ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#d4af37]/35 bg-[#d4af37]/15 text-[#d4af37]'
                      }`}
                    >
                      {item.type === 'completed' ? `Ganti -${item.days} hari` : `Tinggal +${item.days} hari`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                      <Calendar className="h-3 w-3" /> {item.date}
                    </span>
                  </div>
                  {item.reason && <p className="truncate text-xs text-zinc-300">{item.reason}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => deleteQadhaPuasaEntry(item.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-white/5 hover:text-red-400 cursor-pointer"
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
      <div className="rounded-xl border border-white/8 bg-zinc-950 p-3 flex items-start gap-2 text-xs text-zinc-400 leading-relaxed">
        <Info className="h-4 w-4 shrink-0 text-[#d4af37] mt-0.5" />
        <div>
          <span className="font-semibold text-zinc-200">Panduan Ringkas Mazhab Al-Syafi&apos;i:</span>{' '}
          Puasa Ramadhan yang ditinggalkan wajib diqadha sebelum tibanya Ramadhan berikutnya. Data disimpan secara peribadi di peranti anda sahaja.
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
        <ShieldCheck className="h-3.5 w-3.5 text-[#d4af37]" />
        100% Simpanan Lokal · Sifar Penjejakan Awan
      </div>
    </motion.div>
  )
}
