'use client'

import { useCallback, useEffect, useState } from 'react'
import { Moon, Sun, Clock } from 'lucide-react'
import {
  setDhikrNativePreferences,
  getDhikrNativePreferences,
  type DhikrSettings,
} from '@/lib/azan-native'

interface DhikrReminderCardProps {
  className?: string
}

const SURFACE_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

const FREQUENCIES: Array<{ value: 'daily' | 'weekly'; label: string }> = [
  { value: 'daily', label: 'setiap hari' },
  { value: 'weekly', label: 'setiap minggu' },
]

/**
 * Pengingat zikir harian/mingguan — tidak mengandungi ayat al-Quran dalam skrip Rumi,
 * tidak ada imej nabi/malaikat. Frase Arab + label Melayu rendah dipilih secara rawak
 * pada setiap pengingat oleh perkhidmatan native azan.
 */
export function DhikrReminderCard({ className }: DhikrReminderCardProps = {}) {
  const [settings, setSettings] = useState<DhikrSettings>({
    dhikrEnabled: false,
    dhikrTime: '',
    dhikrFrequency: 'daily',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const next = await getDhikrNativePreferences()
      setSettings({
        dhikrEnabled: Boolean(next.dhikrEnabled),
        dhikrTime: next.dhikrTime || '',
        dhikrFrequency: next.dhikrFrequency === 'weekly' ? 'weekly' : 'daily',
      })
    } catch {
      // Biarkan nilai lalai jika penyebut native tidak tersedia (web)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleToggle = useCallback(async () => {
    const nextEnabled = !settings.dhikrEnabled
    setSaving(true)
    try {
      const updated = await setDhikrNativePreferences({ dhikrEnabled: nextEnabled })
      setSettings(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    } catch {
      // Gagal disimpan natif — status akan dimuat semula pada muatan seterusnya
    } finally {
      setSaving(false)
    }
  }, [settings.dhikrEnabled])

  const handleTimeChange = useCallback(
    async (value: string) => {
      if (!settings.dhikrEnabled) return
      setSaving(true)
      try {
        const updated = await setDhikrNativePreferences({ dhikrTime: value })
        setSettings(updated)
        setSaved(true)
        setTimeout(() => setSaved(false), 1500)
      } catch {
        // Biarkan — paparan akan dikoreksi apabila muatan semula
      } finally {
        setSaving(false)
      }
    },
    [settings.dhikrEnabled]
  )

  const handleFrequencyChange = useCallback(
    async (value: string) => {
      if (!settings.dhikrEnabled) return
      setSaving(true)
      try {
        const updated = await setDhikrNativePreferences({
          dhikrFrequency: value as 'daily' | 'weekly',
        })
        setSettings(updated)
        setSaved(true)
        setTimeout(() => setSaved(false), 1500)
      } catch {
        // Biarkan
      } finally {
        setSaving(false)
      }
    },
    []
  )

  const frequencyLabel = FREQUENCIES.find((f) => f.value === settings.dhikrFrequency)?.label
  const timeDisplay = settings.dhikrTime || 'belum ditetapkan'

  return (
    <section
      className={`rounded-xl border overflow-hidden min-w-0 ${className ?? ''}`}
      style={SURFACE_STYLE}
    >
      <div
        className="flex items-center gap-2 px-3.5 py-3 border-b min-w-0"
        style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.06))' }}
      >
        <Sun className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <span className="text-xs font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          Pengingat Zikir
        </span>
        {loading && (
          <span className="ml-auto text-[10px] font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Memuat pengaturan…
          </span>
        )}
      </div>

      <div className="px-3.5 pb-3.5 pt-2.5 min-w-0" style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}>
        {loading ? (
          <p className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Sila tunggu saat pengaturan dimuatkan.
          </p>
        ) : (
          <>
            <div
              role="switch"
              aria-checked={settings.dhikrEnabled}
              aria-pressed={settings.dhikrEnabled}
              onClick={handleToggle}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleToggle()
                }
              }}
              className={`qp-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 cursor-pointer ${loading || saving ? 'opacity-60' : ''}`}
              style={{
                background: settings.dhikrEnabled
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)'
                  : 'var(--qp-bg, #050505)',
                borderColor: settings.dhikrEnabled
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                color: settings.dhikrEnabled
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text, #f4f4f5)',
              }}
            >
              {settings.dhikrEnabled ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="text-xs font-semibold">
                {settings.dhikrEnabled ? 'Matikan pengingat' : 'Nyalakan pengingat'}
              </span>
            </div>

            <p
              className="text-[11px] mt-2"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-live="polite"
            >
              {settings.dhikrEnabled
                ? `Bersuara pada ${timeDisplay}, ${frequencyLabel}. Satu ketikan untuk matikan.`
                : 'Pengingat mati. Nyalakan untuk terima pengingat zikir harian.'}
            </p>

            <div className="mt-3 space-y-2">
              <label
                className="block text-[11px] font-medium mb-1"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Masa
              </label>
              <input
                type="time"
                value={settings.dhikrTime}
                onChange={(e) => handleTimeChange(e.target.value)}
                disabled={!settings.dhikrEnabled || saving}
                className="w-full min-h-[44px] rounded-xl border px-3 text-xs outline-none"
                style={{
                  background: 'var(--qp-bg, #050505)',
                  borderColor:
                    !settings.dhikrEnabled
                      ? 'var(--qp-border, rgba(255, 255, 255, 0.06))'
                      : 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                  color: 'var(--qp-text, #f4f4f5)',
                  opacity: !settings.dhikrEnabled ? 0.5 : 1,
                }}
                aria-label="Masa pengingat zikir"
              />

              <label
                className="block text-[11px] font-medium mt-2 mb-1"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Kekerapan
              </label>
              <select
                value={settings.dhikrFrequency}
                onChange={(e) => handleFrequencyChange(e.target.value)}
                disabled={!settings.dhikrEnabled || saving}
                className="w-full min-h-[44px] rounded-xl border px-3 text-xs outline-none"
                style={{
                  background: 'var(--qp-bg, #050505)',
                  borderColor:
                    !settings.dhikrEnabled
                      ? 'var(--qp-border, rgba(255, 255, 255, 0.06))'
                      : 'var(--qp-border, rgba(255, 255, 255, 0.12))',
                  color: 'var(--qp-text, #f4f4f5)',
                  opacity: !settings.dhikrEnabled ? 0.5 : 1,
                }}
                aria-label="Kekerapan pengingat zikir"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {saved && (
              <p className="mt-2 text-[10px] font-semibold" style={{ color: 'var(--qp-success, #10b981)' }}>
                Disimpan
              </p>
            )}

            <p className="mt-3 text-[10px] leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Frase zikir dipilih secara rawak setiap kali — tidak ada ayat al-Quran dalam skrip Rumi dan
              tidak ada imej nabi atau malaikat. Notis diam, satu ketikan untuk tutup.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
