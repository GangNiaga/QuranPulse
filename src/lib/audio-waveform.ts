// ─── Matematik Gelombang Audio & Denyut Tilawah Tulen ─────────────────────────
// Penjanaan bar harmonik deterministik untuk pemain tilawah al-Quran dan Iqra'.

export interface WaveformBarSpec {
  index: number
  /** Skala menegak minimum ketika rehat (0.18..0.55) */
  minScale: number
  /** Skala menegak puncak semasa bacaan aktif (0.45..1.0) */
  maxScale: number
  /** Sela mula animasi berperingkat dalam ms (negatif untuk fasa segera organik) */
  delayMs: number
  /** Tempoh satu kitaran pernafasan penuh dalam ms */
  durationMs: number
}

export interface PulseRingTiming {
  /** Tempoh asas kitaran dalam ms */
  durationMs: number
  /** Sela masa gegelang sepusat kedua dalam ms */
  secondRingDelayMs: number
}

/**
 * Hash rentetan deterministik (FNV-1a 32-bit) supaya setiap ayat/latihan
 * menghasilkan siluet gelombang organik yang stabil merentas render semula.
 */
export function hashSeed(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Mengekang kelajuan main balik dalam julat tilawah yang disokong (0.5x – 2.0x).
 */
export function clampPlaybackSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 0) return 1.0
  return Math.max(0.5, Math.min(2.0, speed))
}

/**
 * Menjana spesifikasi bar gelombang harmonik deterministik berpemberat tengah
 * untuk maklum balas bacaan al-Quran dan Iqra' yang tenang.
 */
export function generateWaveformBars(
  barCount: number,
  seed: string = 'quranpulse',
  options?: { speed?: number; loading?: boolean }
): WaveformBarSpec[] {
  const count = Math.max(3, Math.min(40, Math.round(barCount || 5)))
  const speed = clampPlaybackSpeed(options?.speed ?? 1.0)
  const isLoading = Boolean(options?.loading)
  const baseHash = hashSeed(seed || 'quranpulse')

  const bars: WaveformBarSpec[] = []
  for (let i = 0; i < count; i++) {
    const normalizedPos = count === 1 ? 0.5 : i / (count - 1)
    const arch = 0.58 + 0.42 * Math.sin(normalizedPos * Math.PI)

    const pseudo = ((baseHash ^ Math.imul(i + 1, 2654435761)) >>> 0) / 0xffffffff
    const harmonic = 0.5 + 0.5 * Math.sin((i + 1) * 1.45 + (baseHash % 7))

    const rawMax = isLoading
      ? 0.36 + 0.24 * arch
      : Math.min(1, Math.max(0.42, arch * (0.68 + 0.32 * (0.6 * harmonic + 0.4 * pseudo))))
    const rawMin = isLoading
      ? 0.2
      : Math.min(rawMax - 0.16, Math.max(0.18, rawMax * 0.32))

    const baseDuration = isLoading
      ? 1150
      : Math.round((820 + Math.round(pseudo * 420)) / Math.sqrt(speed))
    const durationMs = Math.max(520, Math.min(1650, baseDuration))
    const delayMs = -Math.round((i * 115 + (baseHash % 90)) % durationMs)

    bars.push({
      index: i,
      minScale: Math.round(rawMin * 100) / 100,
      maxScale: Math.round(rawMax * 100) / 100,
      delayMs,
      durationMs,
    })
  }

  return bars
}

/**
 * Mengira tempoh gegelang denyut akustik sepusat mengikut kelajuan bacaan.
 */
export function computePulseRingTimings(speed: number = 1.0): PulseRingTiming {
  const safeSpeed = clampPlaybackSpeed(speed)
  const durationMs = Math.round(
    Math.max(1100, Math.min(2500, 1850 / Math.sqrt(safeSpeed)))
  )
  return {
    durationMs,
    secondRingDelayMs: Math.round(durationMs * 0.48),
  }
}

/**
 * Memformat saat main balik audio kepada format `m:ss`.
 */
export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Mengira nisbah kemajuan audio ternormal (0..1) dengan selamat.
 */
export function computeProgressRatio(currentTime: number, duration: number): number {
  if (
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    currentTime <= 0
  ) {
    return 0
  }
  return Math.max(0, Math.min(1, currentTime / duration))
}
