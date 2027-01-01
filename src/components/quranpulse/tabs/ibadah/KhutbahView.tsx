'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Calendar, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react'
import type { KhutbahEntry } from './types'
import { apiUrl } from '@/lib/api-client'
import { TadabburForesightCard } from './TadabburForesightCard'

type ExtendedKhutbahEntry = Omit<KhutbahEntry, 'isFallback'> & {
  isFallback?: boolean
  summary?: string
  content?: string
}

const TYPE_LABELS: Record<KhutbahEntry['type'], { label: string; color: string }> = {
  friday: { label: 'Jumaat', color: 'var(--qp-gold-bright)' },
  eid: { label: 'Hari Raya', color: '#10b981' },
  ramadan: { label: 'Ramadan', color: '#6366f1' },
}

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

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
          list.some(
            (k) =>
              k.isFallback ||
              k.id.startsWith('sample-') ||
              /sample|offline|fallback/i.test(k.source || '')
          )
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
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-12 pt-3 space-y-3"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="text-sm font-bold flex items-center gap-2"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <span className="truncate">Khutbah Jumaat &amp; Hikmah</span>
          </h3>
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Sumber: {sourceLabel}
          </p>
        </div>
        <button
          type="button"
          className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer"
          style={{ ...CARD_SURFACE, color: 'var(--qp-text, #f4f4f5)' }}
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
        className="qp-press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
        style={{
          background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 12%, var(--qp-card-bg, #0a0a0a))',
          borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
          color: 'var(--qp-gold, #d4af37)',
        }}
      >
        <span className="truncate">Portal Rasmi e-Khutbah JAKIM (HTTPS)</span>
        <ExternalLink className="h-4 w-4 shrink-0" />
      </a>

      <TadabburForesightCard khutbahTitle={entries[0]?.titleMs || entries[0]?.title} />

      {/* Honest fallback banner */}
      {isFallback && !loading && (
        <div
          className="rounded-xl p-3 border flex items-start gap-2.5"
          style={{
            background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
          }}
        >
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            <strong className="block font-semibold">Data Sampel / Offline</strong>
            <span style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              API e-Khutbah JAKIM tidak dapat dicapai buat masa ini. Entri di bawah adalah sampel
              rujukan tempatan, bukan teks rasmi minggu semasa.
            </span>
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-2.5">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 rounded-xl border animate-pulse" style={CARD_SURFACE} />
          ))}
        </div>
      )}

      {error && !loading && (
        <div
          className="rounded-xl p-4 border text-center space-y-2.5"
          style={{
            background: 'color-mix(in srgb, #f43f5e 12%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #f43f5e 40%, transparent)',
          }}
        >
          <p className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {error}
          </p>
          <button
            type="button"
            className="qp-press inline-flex min-h-[44px] items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
            style={{
              background: 'color-mix(in srgb, #f43f5e 16%, transparent)',
              borderColor: 'color-mix(in srgb, #f43f5e 40%, transparent)',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            onClick={fetchKhutbah}
          >
            Cuba Lagi
          </button>
        </div>
      )}

      {!loading && !error && entries.length === 0 && (
        <div className="rounded-xl p-8 border text-center" style={CARD_SURFACE}>
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Tiada rekod khutbah tersedia buat masa ini.
          </p>
        </div>
      )}

      {!loading &&
        !error &&
        entries.map((item, idx) => {
          const typeMeta = TYPE_LABELS[item.type] || TYPE_LABELS.friday
          const entryIsSample = Boolean(
            item.isFallback ||
              item.id.startsWith('sample-') ||
              /sample|offline/i.test(item.source || '')
          )
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="rounded-xl p-4 border space-y-2.5"
              style={CARD_SURFACE}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: `${typeMeta.color}1a`,
                        color: typeMeta.color,
                        border: `1px solid ${typeMeta.color}40`,
                      }}
                    >
                      {typeMeta.label}
                    </span>
                    {entryIsSample && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/35">
                        Sampel
                      </span>
                    )}
                  </div>
                  <h4
                    className="text-sm font-semibold leading-snug"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    {item.titleMs || item.title}
                  </h4>
                </div>
              </div>

              {(item.summary || item.content) && (
                <p
                  className="text-xs leading-relaxed whitespace-pre-wrap"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  {item.summary || item.content}
                </p>
              )}

              <div
                className="flex items-center justify-between pt-2 border-t text-xs"
                style={{
                  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> {item.date}
                </span>
                {item.contentUrl && /^https?:\/\//i.test(item.contentUrl) && (
                  <a
                    href={item.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 px-2 font-semibold hover:underline"
                    style={{ color: 'var(--qp-gold, #d4af37)' }}
                  >
                    Baca di Portal <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </motion.div>
          )
        })}
    </motion.div>
  )
}
