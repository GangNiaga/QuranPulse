'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { DHIKR_CATEGORIES } from './types'

export function useTasbih() {
  const {
    tasbihCount, tasbihTarget, tasbihTotal,
    incrementTasbih, resetTasbih, setTasbihTarget,
    tasbihVibration, setTasbihVibration,
    tasbihSound, setTasbihSound,
    tasbihVibrationPattern, setTasbihVibrationPattern,
    tasbihSessions, addTasbihSession,
    azanSettings, setAzanSettings,
    addXp,
  } = useQuranPulseStore()

  const [selectedDhikr, setSelectedDhikr] = useState(0)
  const [activeCategory, setActiveCategory] = useState('general')
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const adhanEnabled = azanSettings?.enabled ?? false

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
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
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
        ctx.close().catch(() => {})
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }
  }, [])

  const setAdhanEnabled = useCallback((enabled: boolean) => {
    setAzanSettings({ enabled })
    if (enabled) {
      playGentleChime(440, 0.6)
    }
  }, [setAzanSettings, playGentleChime])

  const playTapSound = useCallback(() => {
    if (!tasbihSound) return
    try {
      const ctx = new AudioContext()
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
        ctx.close().catch(() => {})
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }
  }, [tasbihSound])

  const playCompleteSound = useCallback(() => {
    if (!tasbihSound && !adhanEnabled) return
    playGentleChime(523.25, 0.6)
  }, [tasbihSound, adhanEnabled, playGentleChime])

  const handleTap = useCallback(() => {
    incrementTasbih()
    if (tasbihVibration && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(vibrationPatterns[tasbihVibrationPattern])
    }
    playTapSound()

    if (tasbihCount + 1 >= tasbihTarget) {
      addXp(25)
      playCompleteSound()
      setShowCelebration(true)
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([50, 50, 50, 50, 100])
      }
      setTimeout(() => setShowCelebration(false), 2500)
      addTasbihSession({
        id: Date.now().toString(),
        dhikr: dhikrList[selectedDhikr]?.malay || '',
        count: tasbihCount + 1,
        target: tasbihTarget,
        timestamp: Date.now(),
        category: activeCategory,
      })
    }
  }, [tasbihCount, tasbihTarget, tasbihVibration, tasbihVibrationPattern, selectedDhikr, activeCategory, dhikrList, incrementTasbih, addXp, addTasbihSession, playTapSound, playCompleteSound, vibrationPatterns])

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
