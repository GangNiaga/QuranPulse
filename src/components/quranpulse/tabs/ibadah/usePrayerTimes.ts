'use client'

import { useState, useEffect, useMemo } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useSharedPrayerTimes } from '@/lib/prayer-times-client'
import type { JakimZone } from './types'
import { jakimService } from '@/lib/jakim-service'
import {
  getMalaysiaDateParts,
  parseTimeToMinutes,
  resolveDhuhaTime,
} from '@/components/quranpulse/malaysia-time'

export interface PrayerRowItem {
  key: 'subuh' | 'syuruk' | 'dhuha' | 'zohor' | 'asar' | 'maghrib' | 'isyak'
  label: string
  time: string
  isEstimate?: boolean
  isCountdownTarget: boolean
}

export function usePrayerTimes() {
  const { selectedZone: prayerZone, setSelectedZone: setPrayerZone } = useQuranPulseStore()
  const shared = useSharedPrayerTimes(prayerZone)
  const livePrayers = shared.data
  const loading = shared.loading
  // Honest fallback flag (TUGAS-20c): derived from the shared client's error state —
  // never hardcoded false, so callers can render a truthful unavailable state.
  const isFallback = !shared.loading && (shared.error != null || shared.data == null)
  const source = shared.source
  const error = shared.error
  const retryFetch = shared.retry
  const [showZonePicker, setShowZonePicker] = useState(false)
  const [zones, setZones] = useState<JakimZone[]>(() => jakimService.getZones())
  const [nowMinutesMyt, setNowMinutesMyt] = useState(() => {
    const p = getMalaysiaDateParts()
    return p.hours * 60 + p.minutes
  })

  // Load dynamic remote zones (with 24h localStorage cache via jakimService)
  useEffect(() => {
    let cancelled = false
    jakimService
      .fetchZones()
      .then((list) => {
        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setZones(list)
        }
      })
      .catch(() => {
        // Keep static official fallback
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const updateClock = () => {
      const p = getMalaysiaDateParts()
      setNowMinutesMyt(p.hours * 60 + p.minutes)
    }
    const interval = setInterval(updateClock, 60000)
    return () => clearInterval(interval)
  }, [])

  // Strictly build prayer rows ONLY when official livePrayers exist (never show fake fallback times)
  const prayerList = useMemo<PrayerRowItem[]>(() => {
    if (!livePrayers) return []
    const dhuhaResolved = resolveDhuhaTime(livePrayers)
    return [
      { key: 'subuh', label: 'Subuh', time: livePrayers.fajr, isCountdownTarget: true },
      // Syuruk is sunrise (end of Fajr window), not a prayer — excluded from
      // "Solat Seterusnya" countdown targeting (TUGAS-20d).
      { key: 'syuruk', label: 'Syuruk', time: livePrayers.syuruk, isCountdownTarget: false },
      {
        key: 'dhuha',
        label: 'Waktu Dhuha',
        time: dhuhaResolved.time || '--:--',
        isEstimate: dhuhaResolved.isEstimate,
        isCountdownTarget: false,
      },
      { key: 'zohor', label: 'Zohor', time: livePrayers.dhuhr, isCountdownTarget: true },
      { key: 'asar', label: 'Asar', time: livePrayers.asr, isCountdownTarget: true },
      { key: 'maghrib', label: 'Maghrib', time: livePrayers.maghrib, isCountdownTarget: true },
      { key: 'isyak', label: 'Isyak', time: livePrayers.isha, isCountdownTarget: true },
    ]
  }, [livePrayers])

  const currentPrayerIdx = useMemo(() => {
    if (prayerList.length === 0) return -1
    for (let i = 0; i < prayerList.length; i++) {
      const slot = prayerList[i]
      if (!slot.isCountdownTarget) continue
      const mins = parseTimeToMinutes(slot.time)
      if (mins !== null && nowMinutesMyt < mins) {
        return i
      }
    }
    return 0
  }, [prayerList, nowMinutesMyt])

  const currentZone = useMemo(
    () => zones.find((z) => z.code.toUpperCase() === prayerZone.toUpperCase()),
    [zones, prayerZone]
  )

  const zonesByState = useMemo(() => {
    const grouped: Record<string, JakimZone[]> = {}
    for (const z of zones) {
      const state = z.stateMs || z.state || 'Malaysia'
      if (!grouped[state]) grouped[state] = []
      grouped[state].push(z)
    }
    return grouped
  }, [zones])

  return {
    prayerZone,
    setPrayerZone,
    livePrayers,
    loading,
    isFallback,
    source,
    error,
    retryFetch,
    zones,
    showZonePicker,
    setShowZonePicker,
    currentPrayerIdx,
    prayerList,
    currentZone,
    zonesByState,
  }
}

