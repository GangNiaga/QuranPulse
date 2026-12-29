'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Calendar, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react'
import type { KhutbahEntry } from './types'
import { apiUrl } from '@/lib/api-client'

type ExtendedKhutbahEntry = Omit<KhutbahEntry, 'isFallback'> & {
  isFallback?: boolean
  summary?: string
  content?: string
}

const TYPE_LABELS: Record<KhutbahEntry['type'], { label: string; color: string }> = {
  friday: { label: 'Jumaat', color: '#d4af37' },
  eid: { label: 'Hari Raya', color: '#22c55e' },
  ramadan: { label: 'Ramadan', color: '#818cf8' },
}

export function KhutbahView() {
  const [entries, setEntries] = useState<ExtendedKhutbahEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFallback, setIsFallback] = useState(false)
  const [sourceLabel, setSourceLabel] = useState<string>('JAKIM e-Khutbah')

  const fetchKhutbah = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(apiUrl('/api/jakim/khutbah'))
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Gagal memuat khutbah`)
      }
      const data = await res.json()
      if (!data.success || !Array.isArray(data.data)) {
        throw new Error(data.error || 'Format data khutbah tidak sah')
      }
      const list = data.data as ExtendedKhutbahEntry[]
      const detectedFallback = Boolean(
        data.isFallback ||
        list.some(k => k.isFallback || k.id.startsWith('sample-') || /sample|offline|fallback/i.test(k.source || ''))
      )
      setEntries(list)
      setIsFallback(detectedFallback)
      setSourceLabel(data.source || list[0]?.source || 'JAKIM e-Khutbah')
    } catch (err) {
      setEntries([])
      setIsFallback(false)
      setError(err instanceof Error ? err.message : 'Ralat memuat khutbah')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchKhutbah()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchKhutbah])

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 pt-2 space-y-3"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#d4af37] shrink-0" />
            <span className="truncate">Khutbah Jumaat &amp; Hikmah</span>
          </h3>
          <p className="text-[10px] text-zinc-400">Sumber: {sourceLabel}</p>
        </div>
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          onClick={fetchKhutbah}
          disabled={loading}
          title="Muat semula"
          aria-label="Muat semula khutbah"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Direct Official HTTPS Portal Link to JAKIM e-Khutbah */}
      <a
        href="https://www.islam.gov.my/ms/e-khutbah"
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-3.5 py-2.5 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20"
      >
        <span className="truncate">Portal Rasmi e-Khutbah JAKIM (HTTPS)</span>
        <ExternalLink className="h-4 w-4 shrink-0" />
      </a>

      {/* Honest fallback banner */}
      {isFallback && !loading && (
        <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-[11px] text-amber-200 leading-relaxed">
            <strong className="block font-semibold text-amber-300">Data Sampel / Offline</strong>
            API e-Khutbah JAKIM tidak dapat dicapai buat masa ini. Entri di bawah adalah sampel rujukan tempatan, bukan teks rasmi minggu semasa.
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-2.5">
          {[0, 1].map(i => (
            <div key={i} className="h-24 rounded-xl bg-zinc-900/70 border border-white/5 animate-pulse" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="rounded-xl p-4 bg-rose-500/10 border border-rose-500/30 text-center space-y-2">
          <p className="text-xs text-rose-300">{error}</p>
          <button
            className="px-3 py-1.5 rounded-lg text-[11px] font-medium bg-rose-500/20 text-rose-200 border border-rose-500/30"
            onClick={fetchKhutbah}
          >
            Cuba Lagi
          </button>
        </div>
      )}

      {!loading && !error && entries.length === 0 && (
        <div className="rounded-xl p-8 bg-zinc-900/60 border border-white/5 text-center">
          <p className="text-xs text-zinc-400">Tiada rekod khutbah tersedia buat masa ini.</p>
        </div>
      )}

      {!loading && !error && entries.map((item, idx) => {
        const typeMeta = TYPE_LABELS[item.type] || TYPE_LABELS.friday
        const entryIsSample = Boolean(item.isFallback || item.id.startsWith('sample-') || /sample|offline/i.test(item.source || ''))
        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            className="rounded-xl p-4 bg-[#111114] border border-white/10 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="text-[9px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: `${typeMeta.color}1a`, color: typeMeta.color, border: `1px solid ${typeMeta.color}33` }}
                  >
                    {typeMeta.label}
                  </span>
                  {entryIsSample && (
                    <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Sampel
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-semibold text-white leading-snug">
                  {item.titleMs || item.title}
                </h4>
              </div>
            </div>

            {(item.summary || item.content) && (
              <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {item.summary || item.content}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" /> {item.date}
              </span>
              {item.contentUrl && /^https?:\/\//i.test(item.contentUrl) && (
                <a
                  href={item.contentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#d4af37] hover:underline"
                >
                  Baca di Portal <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
