'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect, useMemo } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_KL, getCurrentPrayerIndex } from '@/lib/quran-data'
import type { PrayerTimes, JakimZone } from './types'
import { jakimService } from '@/lib/jakim-service'

type ExtendedPrayerTimes = Omit<PrayerTimes, 'isFallback' | 'source'> & {
  isFallback?: boolean
  source?: string
}

export function usePrayerTimes() {
  const { selectedZone: prayerZone, setSelectedZone: setPrayerZone } = useQuranPulseStore()
  const [livePrayers, setLivePrayers] = useState<ExtendedPrayerTimes | null>(null)
  const [loading, setLoading] = useState(true)
  const [isFallback, setIsFallback] = useState(false)
  const [source, setSource] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showZonePicker, setShowZonePicker] = useState(false)
  const [currentPrayerIdx, setCurrentPrayerIdx] = useState(0)

  const zones = useMemo<JakimZone[]>(() => jakimService.getZones(), [])

  useEffect(() => {
    const updateIdx = () => setCurrentPrayerIdx(getCurrentPrayerIndex())
    const initTimer = setTimeout(updateIdx, 0)
    const interval = setInterval(updateIdx, 60000)
    return () => {
      clearTimeout(initTimer)
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function fetchPrayers() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/jakim/solat?zone=${encodeURIComponent(prayerZone)}`)
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const json = await res.json()
        if (cancelled) return
        if (json.success && json.data) {
          const d = json.data as ExtendedPrayerTimes
          const fallbackFlag = Boolean(json.isFallback || d.isFallback || (d.source && /fallback|offline|sample/i.test(d.source)))
          setLivePrayers(d)
          setIsFallback(fallbackFlag)
          setSource(d.source || json.source || (fallbackFlag ? 'Anggaran Offline (KL)' : 'JAKIM e-Solat'))
        } else {
          throw new Error(json.error || 'Respons waktu solat tidak sah')
        }
      } catch (err) {
        if (cancelled) return
        logger.error(err instanceof Error ? err.message : String(err))
        setLivePrayers(null)
        setIsFallback(true)
        setSource('Anggaran Offline (KL)')
        setError('Tidak dapat mencapai API waktu solat. Memaparkan rujukan offline KL.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchPrayers()
    return () => { cancelled = true }
  }, [prayerZone])

  const prayerList = useMemo(() => {
    if (livePrayers) {
      return [
        { name: 'Subuh', nameMs: 'Subuh', time: livePrayers.fajr, icon: '🌅' },
        { name: 'Syuruk', nameMs: 'Syuruk', time: livePrayers.syuruk, icon: '☀️' },
        { name: 'Zohor', nameMs: 'Zohor', time: livePrayers.dhuhr, icon: '🌞' },
        { name: 'Asar', nameMs: 'Asar', time: livePrayers.asr, icon: '🌤️' },
        { name: 'Maghrib', nameMs: 'Maghrib', time: livePrayers.maghrib, icon: '🌇' },
        { name: 'Isyak', nameMs: 'Isyak', time: livePrayers.isha, icon: '🌙' },
      ]
    }
    return PRAYER_TIMES_KL.map(p => ({ name: p.name, nameMs: p.nameMs, time: p.time, icon: p.icon }))
  }, [livePrayers])

  const currentZone = zones.find(z => z.code === prayerZone)
  const zonesByState = useMemo(() => {
    return zones.reduce<Record<string, JakimZone[]>>((acc, z) => {
      if (!acc[z.stateMs]) acc[z.stateMs] = []
      acc[z.stateMs].push(z)
      return acc
    }, {})
  }, [zones])

  return {
    prayerZone,
    setPrayerZone,
    livePrayers,
    loading,
    isFallback,
    source,
    error,
    zones,
    showZonePicker,
    setShowZonePicker,
    currentPrayerIdx,
    prayerList,
    currentZone,
    zonesByState,
  }
}
