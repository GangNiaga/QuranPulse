'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Palette, Check, Sparkles, X } from 'lucide-react'

export type AppThemeId = 'auto-solat' | 'navy' | 'raudhah' | 'oled' | 'parchment' | 'sapphire'

export interface ThemeOption {
  id: AppThemeId
  name: string
  desc: string
  bgDeep: string
  bgMedium: string
  accent: string
  gold: string
  badge: string
}

export const THEMES: ThemeOption[] = [
  {
    id: 'oled',
    name: 'Calm OLED Obsidian',
    desc: 'Hitam pekat Calm OLED (#000000) dengan aksen emas (var(--qp-gold)) — pasangan mod gelap rasmi',
    bgDeep: '#000000',
    bgMedium: '#0a0a0a',
    accent: 'var(--qp-gold)',
    gold: 'var(--qp-gold)',
    badge: 'Dark Default'
  },
  {
    id: 'raudhah',
    name: 'Raudhah V2027',
    desc: 'Ivory hangat (#FAFAF5), Deep Raudhah Teal (#1B6B5A) & Islamic Gold (var(--qp-gold-bright))',
    bgDeep: '#FAFAF5',
    bgMedium: '#F5F0E8',
    accent: '#1B6B5A',
    gold: 'var(--qp-gold-bright)',
    badge: 'V2027 Light'
  },
  {
    id: 'auto-solat',
    name: 'Auto (Ikut Waktu Solat)',
    desc: 'Siang (Subuh/Syuruk–Maghrib) guna Raudhah V2027; Malam (Maghrib–Subuh) guna Calm OLED',
    bgDeep: '#101414',
    bgMedium: '#1B6B5A',
    accent: 'var(--qp-gold-bright)',
    gold: 'var(--qp-gold)',
    badge: 'Auto MYT'
  },
  {
    id: 'parchment',
    name: 'Makkah Parchment',
    desc: 'Kertas sepia lembut mesra mata untuk bacaan siang berpanjangan',
    bgDeep: '#fbf7ee',
    bgMedium: '#f3ece0',
    accent: '#b45309',
    gold: '#92400e',
    badge: 'Light'
  },
  {
    id: 'navy',
    name: 'Midnight Navy',
    desc: 'Nuansa biru malam gelap yang tenang',
    bgDeep: '#0b0e1b',
    bgMedium: '#14192d',
    accent: '#3b82f6',
    gold: 'var(--qp-gold)',
    badge: 'Dark'
  },
  {
    id: 'sapphire',
    name: 'Royal Sapphire',
    desc: 'Warna biru nilam moden berestetik kontemporari',
    bgDeep: '#081229',
    bgMedium: '#0f1c3f',
    accent: '#6366f1',
    gold: 'var(--qp-gold-light)',
    badge: 'Night'
  }
]

function parseClockToMinutes(hhmm?: string | null): number | null {
  if (!hhmm) return null
  const [hStr, mStr] = hhmm.trim().split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

export function resolveEffectiveTheme(
  themeId: AppThemeId,
  prayerWindow?: { subuh?: string; syuruk?: string; maghrib?: string },
  now: Date = new Date()
): Exclude<AppThemeId, 'auto-solat'> {
  if (themeId !== 'auto-solat') return themeId

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const rawH = Number(parts.find((p) => p.type === 'hour')?.value ?? '0')
  const h = rawH === 24 ? 0 : rawH
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')
  const nowMinutes = h * 60 + m

  // Daytime window: Subuh/Syuruk -> Maghrib (fallback 06:00 - 19:15 MYT)
  const dayStart =
    parseClockToMinutes(prayerWindow?.syuruk) ??
    parseClockToMinutes(prayerWindow?.subuh) ??
    6 * 60
  const dayEnd = parseClockToMinutes(prayerWindow?.maghrib) ?? 19 * 60 + 15

  const isDaytime = nowMinutes >= dayStart && nowMinutes < dayEnd
  return isDaytime ? 'raudhah' : 'oled'
}

export function applyTheme(
  themeId: AppThemeId,
  prayerWindow?: { subuh?: string; syuruk?: string; maghrib?: string }
) {
  if (typeof document === 'undefined') return
  const effectiveTheme = resolveEffectiveTheme(themeId, prayerWindow)
  const scheme = effectiveTheme === 'parchment' || effectiveTheme === 'raudhah' ? 'light' : 'dark'
  document.documentElement.style.colorScheme = scheme
  document.documentElement.classList.toggle('dark', scheme === 'dark')
  document.documentElement.setAttribute('data-theme', effectiveTheme)
  document.documentElement.setAttribute('data-theme-pref', themeId)
  document.body.setAttribute('data-theme', effectiveTheme)
  document.body.className =
    document.body.className.replace(/theme-[\w-]+/g, '').trim() + ` theme-${effectiveTheme}`

  let colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (!colorSchemeMeta) {
    colorSchemeMeta = document.createElement('meta')
    colorSchemeMeta.name = 'color-scheme'
    document.head.appendChild(colorSchemeMeta)
  }
  colorSchemeMeta.content = scheme

  try {
    localStorage.setItem('quranpulse_theme', themeId)
  } catch {
    // Ignore private-mode storage errors
  }
}

interface ThemeSwitcherModalProps {
  isOpen: boolean
  onClose: () => void
}

export function ThemeSwitcherModal({ isOpen, onClose }: ThemeSwitcherModalProps) {
  const [currentTheme, setCurrentTheme] = useState<AppThemeId>(() => {
    if (typeof window === 'undefined') return 'oled'
    const saved = localStorage.getItem('quranpulse_theme') as AppThemeId | null
    return saved && THEMES.some((t) => t.id === saved) ? saved : 'oled'
  })

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  const handleSelectTheme = (id: AppThemeId) => {
    setCurrentTheme(id)
    applyTheme(id)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-label="Pilih Tema QuranPulse"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 14 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="relative w-full max-w-md overflow-hidden rounded-3xl p-5 shadow-2xl glass-v7 overscroll-contain"
          style={{
            background: 'var(--qp-bg-medium, #0a0a0a)',
            color: 'var(--qp-text, #f4f4f5)',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between pb-3.5"
            style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))',
                  color: 'var(--qp-gold, #d4af37)',
                }}
              >
                <Palette className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="flex items-center gap-1.5 text-base font-bold truncate">
                  Pilih Tema QuranPulse
                  <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold-bright, #d4af37)' }} />
                </h3>
                <p className="text-xs truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Raudhah V2027, Calm OLED &amp; Auto Ikut Waktu Solat
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full qp-press cursor-pointer"
              style={{
                color: 'var(--qp-text-secondary, #a1a1aa)',
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
              }}
              aria-label="Tutup pemilih tema"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Theme List */}
          <div className="mt-4 max-h-[60vh] space-y-2.5 overflow-y-auto pr-1 overscroll-contain qp-scroll">
            {THEMES.map((theme) => {
              const isSelected = currentTheme === theme.id
              const isLightPreview = theme.id === 'parchment' || theme.id === 'raudhah'
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectTheme(theme.id)}
                  className="relative flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left qp-press cursor-pointer"
                  style={{
                    background: theme.bgDeep,
                    borderColor: isSelected
                      ? theme.gold
                      : isLightPreview
                        ? 'rgba(45, 42, 38, 0.16)'
                        : 'rgba(255, 255, 255, 0.12)',
                    boxShadow: isSelected ? `0 0 0 1px ${theme.gold}` : undefined,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Swatch */}
                    <div
                      className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border shadow-inner"
                      style={{ borderColor: isLightPreview ? 'rgba(45,42,38,0.18)' : 'rgba(255,255,255,0.2)' }}
                    >
                      <div className="absolute inset-0" style={{ background: theme.bgDeep }} />
                      <div className="absolute bottom-0 right-0 h-5 w-5 rounded-tl-lg" style={{ background: theme.accent }} />
                      <div className="absolute top-1 left-1 h-3 w-3 rounded-full" style={{ background: theme.gold }} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: isLightPreview ? '#2D2A26' : '#f4f4f5' }}
                        >
                          {theme.name}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            background: isLightPreview ? 'rgba(27, 107, 90, 0.12)' : 'rgba(255, 255, 255, 0.12)',
                            color: isLightPreview ? '#1B6B5A' : 'var(--qp-gold-light)',
                          }}
                        >
                          {theme.badge}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 text-xs leading-snug"
                        style={{ color: isLightPreview ? '#534E46' : 'rgba(244,244,245,0.72)' }}
                      >
                        {theme.desc}
                      </p>
                    </div>
                  </div>

                  {/* Active Indicator */}
                  {isSelected && (
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full shadow-md"
                      style={{ background: theme.gold, color: '#000000' }}
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Footer */}
          <div
            className="mt-6 pt-4 flex justify-end"
            style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] py-3 rounded-2xl font-bold text-sm transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                background: 'var(--qp-gold, #d4af37)',
                color: '#000000',
              }}
            >
              Simpan &amp; Gunakan Tema
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
