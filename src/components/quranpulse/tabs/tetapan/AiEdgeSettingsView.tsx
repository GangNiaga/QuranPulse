'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Cpu,
  HardDrive,
  Wifi,
  WifiOff,
  Download,
  Trash2,
  Gauge,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Smartphone,
  RefreshCw,
} from 'lucide-react'
import { detectDeviceCapabilities } from '@/lib/ai-edge/device-capabilities'
import { EDGE_MODEL_REGISTRY } from '@/lib/ai-edge/model-registry'
import {
  listCachedModels,
  downloadOptInModel,
  deleteCachedModel,
  getTotalCachedBytes,
} from '@/lib/ai-edge/model-cache-manager'
import { runHardwareBenchmark } from '@/lib/ai-edge/hardware-benchmark'
import {
  loadEdgePreferences,
  saveEdgePreferences,
} from '@/lib/ai-edge/edge-router'
import type {
  BenchmarkResult,
  DeviceCapabilities,
  EdgeModelId,
  EdgePreferenceState,
  ModelCacheState,
} from '@/lib/ai-edge/types'

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
  color: 'var(--qp-text, #f4f4f5)',
} as const

const SUB_SURFACE_STYLE = {
  background: 'var(--qp-bg-medium, #111114)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'Tidak diketahui'
  if (bytes < 1024) return `${bytes} B`
  const mb = bytes / (1024 * 1024)
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

function getTierLabel(tier: BenchmarkResult['tier']): string {
  if (tier === 'high') return 'Tinggi (Sedia WebGPU)'
  if (tier === 'mid') return 'Sederhana (Lancar CPU/WASM)'
  return 'Asas (Mod Ringan / Deterministik)'
}

export function AiEdgeSettingsView() {
  const [caps, setCaps] = useState<DeviceCapabilities | null>(null)
  const [capsLoading, setCapsLoading] = useState(true)

  const [prefs, setPrefs] = useState<EdgePreferenceState>(() => loadEdgePreferences())
  const [quickActionsEnabled, setQuickActionsEnabled] = useState(true)

  const [cacheStates, setCacheStates] = useState<Record<string, ModelCacheState>>({})
  const [totalCachedBytes, setTotalCachedBytes] = useState(0)
  const [busyModelId, setBusyModelId] = useState<EdgeModelId | null>(null)
  const [modelFeedback, setModelFeedback] = useState<Record<string, string>>({})

  const [benchmarkResult, setBenchmarkResult] = useState<BenchmarkResult | null>(null)
  const [benchmarkRunning, setBenchmarkRunning] = useState(false)

  const refreshCache = useCallback(async () => {
    const [list, total] = await Promise.all([listCachedModels(), getTotalCachedBytes()])
    const map: Record<string, ModelCacheState> = {}
    for (const item of list) {
      map[item.modelId] = item
    }
    setCacheStates(map)
    setTotalCachedBytes(total)
  }, [])

  const refreshCapabilities = useCallback(async () => {
    setCapsLoading(true)
    try {
      const detected = await detectDeviceCapabilities()
      setCaps(detected)
    } finally {
      setCapsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      detectDeviceCapabilities(),
      listCachedModels(),
      getTotalCachedBytes(),
    ])
      .then(([detected, list, total]) => {
        if (cancelled) return
        setCaps(detected)
        const map: Record<string, ModelCacheState> = {}
        for (const item of list) {
          map[item.modelId] = item
        }
        setCacheStates(map)
        setTotalCachedBytes(total)
      })
      .finally(() => {
        if (!cancelled) setCapsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const updatePrefs = (next: EdgePreferenceState) => {
    setPrefs(next)
    saveEdgePreferences(next)
  }

  const handleDownloadModel = async (modelId: EdgeModelId) => {
    setBusyModelId(modelId)
    setModelFeedback((prev) => ({ ...prev, [modelId]: '' }))
    try {
      const result = await downloadOptInModel(modelId)
      if (!result.ok || result.state.status === 'error') {
        setModelFeedback((prev) => ({
          ...prev,
          [modelId]:
            result.error ||
            result.state.error ||
            'Muat turun gagal. Pastikan NEXT_PUBLIC_EDGE_MODEL_BASE_URL telah dikonfigurasi.',
        }))
      } else if (result.state.status === 'cached') {
        setModelFeedback((prev) => ({
          ...prev,
          [modelId]: 'Model berjaya disimpan dalam cache peranti.',
        }))
      }
      await refreshCache()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Muat turun tidak dapat dilaksanakan.'
      setModelFeedback((prev) => ({ ...prev, [modelId]: msg }))
    } finally {
      setBusyModelId(null)
    }
  }

  const handleDeleteModel = async (modelId: EdgeModelId) => {
    setBusyModelId(modelId)
    setModelFeedback((prev) => ({ ...prev, [modelId]: '' }))
    try {
      await deleteCachedModel(modelId)
      setModelFeedback((prev) => ({
        ...prev,
        [modelId]: 'Cache model telah dipadam daripada peranti.',
      }))
      await refreshCache()
    } finally {
      setBusyModelId(null)
    }
  }

  const handleRunBenchmark = async () => {
    setBenchmarkRunning(true)
    try {
      const res = await runHardwareBenchmark(250)
      setBenchmarkResult(res)
    } finally {
      setBenchmarkRunning(false)
    }
  }

  const edgeFirstOn = prefs.enabled && prefs.mode === 'edge-first'
  const ustazOfflineOn = prefs.enabled && prefs.allowCloudFallback

  const storageAvailable =
    caps && caps.storageQuotaBytes !== null && caps.storageUsageBytes !== null
      ? Math.max(0, caps.storageQuotaBytes - caps.storageUsageBytes)
      : null

  return (
    <div className="space-y-4 pb-12" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
      {/* ═══ A. STATUS PERANTI SEBENAR ═══ */}
      <section
        aria-label="Status Peranti Sebenar"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <h3 className="text-sm font-bold truncate">Status Peranti Sebenar</h3>
          </div>
          <button
            type="button"
            onClick={() => void refreshCapabilities()}
            disabled={capsLoading}
            className="qp-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-medium cursor-pointer"
            style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text-secondary, #a1a1aa)' }}
            aria-label="Segar semula status peranti"
          >
            {capsLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              WebGPU
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading ? 'Mengesan...' : caps?.webgpu ? 'Tersedia' : 'Tidak tersedia'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              WebNN
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading ? 'Mengesan...' : caps?.webnn ? 'Tersedia' : 'Tidak tersedia'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              RAM Peranti
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading
                ? 'Mengesan...'
                : caps?.deviceMemoryGb !== null && caps?.deviceMemoryGb !== undefined
                  ? `${caps.deviceMemoryGb} GB`
                  : 'Tidak dilaporkan'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Teras CPU
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading
                ? 'Mengesan...'
                : caps?.hardwareConcurrency !== null && caps?.hardwareConcurrency !== undefined
                  ? `${caps.hardwareConcurrency} teras`
                  : 'Tidak dilaporkan'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              <Smartphone className="h-3 w-3 shrink-0" /> Platform
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading
                ? 'Mengesan...'
                : caps?.isNativeCapacitor
                  ? `Native ${caps.platform.toUpperCase()}`
                  : caps?.platform === 'web'
                    ? 'Pelayar Web'
                    : 'Node/SSR'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
            <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {caps?.online ? <Wifi className="h-3 w-3 shrink-0" /> : <WifiOff className="h-3 w-3 shrink-0" />}
              Rangkaian
            </div>
            <div className="mt-0.5 text-xs font-semibold">
              {capsLoading ? 'Mengesan...' : caps?.online ? 'Dalam Talian' : 'Luar Talian'}
            </div>
          </div>
        </div>

        <div className="rounded-xl border p-2.5 flex items-center justify-between gap-2" style={SUB_SURFACE_STYLE}>
          <div className="flex items-center gap-2 min-w-0">
            <HardDrive className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <div className="min-w-0">
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Storan Tersedia / Digunakan Cache Model
              </div>
              <div className="text-xs font-semibold truncate">
                {formatBytes(storageAvailable)} / {formatBytes(totalCachedBytes)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ B. MOD PENGHALAAN AI ═══ */}
      <section
        aria-label="Mod Penghalaan AI"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <h3 className="text-sm font-bold">Mod Penghalaan AI</h3>

        <div className="divide-y" style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}>
          <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
            <div className="min-w-0">
              <div className="text-xs font-semibold">Edge-First (Utamakan Peranti)</div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Cuba enjin lokal dahulu sebelum awan
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={edgeFirstOn}
              onClick={() =>
                updatePrefs({
                  ...prefs,
                  enabled: true,
                  mode: edgeFirstOn ? 'cloud-first' : 'edge-first',
                })
              }
              className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
              style={{
                background: edgeFirstOn
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                  : 'var(--qp-bg-medium, #111114)',
                borderColor: edgeFirstOn
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
              }}
              aria-label="Togol Edge-First Utamakan Peranti"
            >
              <span
                className={`h-7 w-7 rounded-full transition-transform ${
                  edgeFirstOn ? 'translate-x-5' : 'translate-x-0'
                }`}
                style={{
                  background: edgeFirstOn
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #71717a)',
                }}
              />
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-3 py-2.5"
            style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold">Ustaz AI Fallback Luar Talian</div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Benarkan sandaran awan jika model lokal tiada
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ustazOfflineOn}
              onClick={() =>
                updatePrefs({
                  ...prefs,
                  allowCloudFallback: !prefs.allowCloudFallback,
                })
              }
              className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
              style={{
                background: ustazOfflineOn
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                  : 'var(--qp-bg-medium, #111114)',
                borderColor: ustazOfflineOn
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
              }}
              aria-label="Togol Ustaz AI Fallback Luar Talian"
            >
              <span
                className={`h-7 w-7 rounded-full transition-transform ${
                  ustazOfflineOn ? 'translate-x-5' : 'translate-x-0'
                }`}
                style={{
                  background: ustazOfflineOn
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #71717a)',
                }}
              />
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-3 py-2.5 last:pb-0"
            style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold">Aksi Pantas</div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Cadangan arahan ringkas berasaskan peranti
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={quickActionsEnabled}
              onClick={() => setQuickActionsEnabled((v) => !v)}
              className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
              style={{
                background: quickActionsEnabled
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                  : 'var(--qp-bg-medium, #111114)',
                borderColor: quickActionsEnabled
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
              }}
              aria-label="Togol Aksi Pantas"
            >
              <span
                className={`h-7 w-7 rounded-full transition-transform ${
                  quickActionsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
                style={{
                  background: quickActionsEnabled
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #71717a)',
                }}
              />
            </button>
          </div>
        </div>
      </section>

      {/* ═══ C. KATALOG MODEL OPT-IN ═══ */}
      <section
        aria-label="Katalog Model Opt-In"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold">Katalog Model Opt-In (Tidak Dibungkus Dalam APK)</h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Model dimuat turun hanya atas pilihan pengguna melalui{' '}
            <span className="font-mono text-[11px]">NEXT_PUBLIC_EDGE_MODEL_BASE_URL</span>.
          </p>
        </div>

        <div className="space-y-2.5">
          {EDGE_MODEL_REGISTRY.map((model) => {
            const state = cacheStates[model.id]
            const isCached = state?.status === 'cached'
            const isBusy = busyModelId === model.id
            const feedback = modelFeedback[model.id] || state?.error

            return (
              <div
                key={model.id}
                className="rounded-xl border p-3 space-y-2"
                style={SUB_SURFACE_STYLE}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-snug">{model.displayName}</div>
                    <div
                      className="mt-0.5 text-[11px]"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    >
                      Saiz anggaran ~{model.approxSizeMb} MB · Min RAM {model.minRamGb} GB
                    </div>
                  </div>
                  <span
                    className="shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                    style={{
                      borderColor: isCached
                        ? 'color-mix(in srgb, #10b981 45%, transparent)'
                        : 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                      color: isCached ? '#10b981' : 'var(--qp-text-secondary, #a1a1aa)',
                    }}
                  >
                    {isCached ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Disimpan
                      </>
                    ) : (
                      'Belum dimuat turun'
                    )}
                  </span>
                </div>

                {feedback && (
                  <div
                    className="flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px]"
                    style={{
                      borderColor:
                        state?.status === 'error'
                          ? 'color-mix(in srgb, #f59e0b 45%, transparent)'
                          : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                    }}
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                    <span>{feedback}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDownloadModel(model.id)}
                    className="qp-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-black cursor-pointer disabled:opacity-60"
                    style={{ background: 'var(--qp-gold, #d4af37)' }}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{isCached ? 'Muat Turun Semula' : 'Muat Turun'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || (!isCached && (state?.cachedBytes ?? 0) === 0)}
                    onClick={() => void handleDeleteModel(model.id)}
                    className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    style={{
                      background: 'var(--qp-card-bg, #0a0a0a)',
                      borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                      color: 'var(--qp-text, #f4f4f5)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Padam Cache</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ═══ D. UJIAN KELAJUAN PERKAKASAN (BENCHMARK) ═══ */}
      <section
        aria-label="Ujian Kelajuan Perkakasan"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <h3 className="text-sm font-bold">Ujian Kelajuan Perkakasan (Benchmark)</h3>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Menjalankan kiraan titik matriks Float32 sebenar di peranti tanpa memuat turun sebarang
          model.
        </p>

        <button
          type="button"
          disabled={benchmarkRunning}
          onClick={() => void handleRunBenchmark()}
          className="qp-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-black cursor-pointer disabled:opacity-60"
          style={{ background: 'var(--qp-gold, #d4af37)' }}
        >
          {benchmarkRunning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menjalankan Benchmark...</span>
            </>
          ) : (
            <>
              <Gauge className="h-4 w-4" />
              <span>Jalankan Benchmark</span>
            </>
          )}
        </button>

        {benchmarkResult && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Masa Pelaksanaan
              </div>
              <div className="mt-0.5 text-xs font-bold font-mono">
                {benchmarkResult.durationMs.toFixed(2)} ms
              </div>
            </div>
            <div className="rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Kelajuan
              </div>
              <div className="mt-0.5 text-xs font-bold font-mono">
                {benchmarkResult.opsPerSec.toLocaleString('ms-MY')} ops/s
              </div>
            </div>
            <div className="col-span-2 rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Tahap Disyorkan
              </div>
              <div className="mt-0.5 text-xs font-semibold">
                {getTierLabel(benchmarkResult.tier)}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ═══ E. FOOTER PDPA / ASWJ ═══ */}
      <footer
        className="rounded-2xl border p-3.5 flex items-start gap-2.5"
        style={CARD_STYLE}
      >
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Model opt-in kekal dalam storan peranti pengguna. 0 iklan, 0 penghantaran data peribadi,
          selaras prinsip PDPA 2024 dan panduan Ahli Sunnah Wal Jamaah (ASWJ).
        </p>
      </footer>
    </div>
  )
}
