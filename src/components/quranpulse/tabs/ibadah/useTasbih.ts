'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { syncTasbihToSupabase } from '@/lib/supabase/useSupabaseSync'
import { DHIKR_CATEGORIES } from './types'

export function useTasbih() {
  const tasbihCount = useQuranPulseStore((s) => s.tasbihCount)
  const tasbihTarget = useQuranPulseStore((s) => s.tasbihTarget)
  const tasbihTotal = useQuranPulseStore((s) => s.tasbihTotal)
  const tasbihVibration = useQuranPulseStore((s) => s.tasbihVibration)
  const tasbihSound = useQuranPulseStore((s) => s.tasbihSound)
  const tasbihVibrationPattern = useQuranPulseStore((s) => s.tasbihVibrationPattern)
  const tasbihSessions = useQuranPulseStore((s) => s.tasbihSessions)
  const adhanEnabled = useQuranPulseStore((s) => s.azanSettings?.enabled ?? false)

  const incrementTasbih = useCallback(() => {
    useQuranPulseStore.getState().incrementTasbih()
  }, [])

  const resetTasbih = useCallback(() => {
    useQuranPulseStore.getState().resetTasbih()
  }, [])

  const setTasbihTarget = useCallback((target: number) => {
    useQuranPulseStore.getState().setTasbihTarget(target)
  }, [])

  const setTasbihVibration = useCallback((v: boolean) => {
    useQuranPulseStore.getState().setTasbihVibration(v)
  }, [])

  const setTasbihSound = useCallback((v: boolean) => {
    useQuranPulseStore.getState().setTasbihSound(v)
  }, [])

  const setTasbihVibrationPattern = useCallback((p: 'short' | 'medium' | 'long') => {
    useQuranPulseStore.getState().setTasbihVibrationPattern(p)
  }, [])

  const [selectedDhikr, setSelectedDhikr] = useState(0)
  const [activeCategory, setActiveCategory] = useState('general')
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const celebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tasbihSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      audioCtxRef.current = new AudioCtx()
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current !== null) {
        clearTimeout(celebrationTimerRef.current)
        celebrationTimerRef.current = null
      }
      if (tasbihSyncTimerRef.current !== null) {
        clearTimeout(tasbihSyncTimerRef.current)
        tasbihSyncTimerRef.current = null
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {})
      }
      audioCtxRef.current = null
    }
  }, [])

  const progress = Math.min((tasbihCount / tasbihTarget) * 100, 100)
  const isComplete = tasbihCount >= tasbihTarget

  const dhikrList = useMemo(
    () => DHIKR_CATEGORIES.find(c => c.id === activeCategory)?.items || DHIKR_CATEGORIES[3].items,
    [activeCategory]
  )

  useEffect(() => {
    if (dhikrList[selectedDhikr]) {
      setTasbihTarget(dhikrList[selectedDhikr].target)
    }
  }, [selectedDhikr, dhikrList, setTasbihTarget])

  const vibrationPatterns = useMemo(() => ({
    short: 10,
    medium: 30,
    long: 60,
  }), [])

  const playGentleChime = useCallback((freq = 523.25, duration = 0.7) => {
    try {
      const ctx = getOrCreateAudioContext()
      if (!ctx) return
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(freq * 1.25, ctx.currentTime + duration * 0.4)
      oscillator.type = 'sine'
      gain.gain.setValueAtTime(0.001, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      oscillator.start()
      oscillator.stop(ctx.currentTime + duration + 0.05)
      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }
  }, [getOrCreateAudioContext])

  const setAdhanEnabled = useCallback((enabled: boolean) => {
    useQuranPulseStore.getState().setAzanSettings({ enabled })
    if (enabled) {
      playGentleChime(440, 0.6)
    }
  }, [playGentleChime])

  const playTapSound = useCallback(() => {
    if (!tasbihSound) return
    try {
      const ctx = getOrCreateAudioContext()
      if (!ctx) return
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      gain.gain.value = 0.08
      oscillator.start()
      oscillator.stop(ctx.currentTime + 0.05)
      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }
  }, [tasbihSound, getOrCreateAudioContext])

  const playCompleteSound = useCallback(() => {
    if (!tasbihSound && !adhanEnabled) return
    playGentleChime(523.25, 0.6)
  }, [tasbihSound, adhanEnabled, playGentleChime])

  const handleTap = useCallback(() => {
    const storeState = useQuranPulseStore.getState()
    storeState.incrementTasbih()
    // Debounced cloud mirror of the tasbih counter (no-op when logged out).
    {
      const latest = useQuranPulseStore.getState()
      const dhikrText = (dhikrList[selectedDhikr]?.malay || '').trim().slice(0, 200)
      if (
        dhikrText &&
        latest.tasbihTotal <= 10_000_000 &&
        latest.tasbihTarget >= 1 &&
        latest.tasbihTarget <= 10_000
      ) {
        if (tasbihSyncTimerRef.current !== null) {
          clearTimeout(tasbihSyncTimerRef.current)
        }
        tasbihSyncTimerRef.current = setTimeout(() => {
          tasbihSyncTimerRef.current = null
          const current = useQuranPulseStore.getState()
          void syncTasbihToSupabase(
            Math.min(Math.max(0, current.tasbihCount), 100_000),
            Math.min(Math.max(1, current.tasbihTarget), 10_000),
            Math.min(Math.max(0, current.tasbihTotal), 10_000_000),
            dhikrText
          )
        }, 1500)
      }
    }
    if (tasbihVibration && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(vibrationPatterns[tasbihVibrationPattern])
    }
    playTapSound()

    if (tasbihCount + 1 >= tasbihTarget) {
      storeState.addXp(25)
      playCompleteSound()
      setShowCelebration(true)
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([50, 50, 50, 50, 100])
      }
      if (celebrationTimerRef.current !== null) {
        clearTimeout(celebrationTimerRef.current)
      }
      celebrationTimerRef.current = setTimeout(() => {
        celebrationTimerRef.current = null
        setShowCelebration(false)
      }, 2500)
      storeState.addTasbihSession({
        id: Date.now().toString(),
        dhikr: dhikrList[selectedDhikr]?.malay || '',
        count: tasbihCount + 1,
        target: tasbihTarget,
        timestamp: Date.now(),
        category: activeCategory,
      })
    }
  }, [tasbihCount, tasbihTarget, tasbihVibration, tasbihVibrationPattern, selectedDhikr, activeCategory, dhikrList, playTapSound, playCompleteSound, vibrationPatterns])

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todaySessions = tasbihSessions.filter(s => s.timestamp >= todayStart.getTime())
  const todayTotal = todaySessions.reduce((sum, s) => sum + s.count, 0) + tasbihCount

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId)
    setSelectedDhikr(0)
    resetTasbih()
  }

  const handleDhikrChange = (index: number) => {
    setSelectedDhikr(index)
    resetTasbih()
  }

  return {
    tasbihCount, tasbihTarget, tasbihTotal,
    incrementTasbih, resetTasbih, setTasbihTarget,
    tasbihVibration, setTasbihVibration,
    tasbihSound, setTasbihSound,
    tasbihVibrationPattern, setTasbihVibrationPattern,
    tasbihSessions,
    selectedDhikr, activeCategory,
    showSettings, setShowSettings,
    showHistory, setShowHistory,
    showCelebration, setShowCelebration,
    adhanEnabled, setAdhanEnabled,
    progress, isComplete,
    dhikrList,
    vibrationPatterns,
    handleTap,
    handleCategoryChange,
    handleDhikrChange,
    playTapSound,
    playCompleteSound,
    todaySessions, todayTotal,
  }
}
