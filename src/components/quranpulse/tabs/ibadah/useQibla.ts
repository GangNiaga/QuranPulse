'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { calculateQiblaBearing, getZoneCoordinates } from './qibla-utils'

export type LocationSource = 'gps' | 'zone'

export function useQibla() {
  const selectedZone = useQuranPulseStore(s => s.selectedZone)
  const zoneCoords = useMemo(() => getZoneCoordinates(selectedZone), [selectedZone])

  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null)
  const [orientationSupported, setOrientationSupported] = useState(false)
  const [compassNeedsPermission, setCompassNeedsPermission] = useState(false)
  const hasAbsoluteHeadingRef = useRef(false)

  const requestGpsLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolokasi tidak disokong pelayar ini. Menggunakan koordinat zon JAKIM.')
      return
    }

    setLocationLoading(true)
    setLocationError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        })
        setLocationLoading(false)
      },
      (err) => {
        const msg = err.code === err.PERMISSION_DENIED
          ? 'Akses GPS ditolak. Menggunakan anggaran zon JAKIM.'
          : 'GPS tidak tersedia. Menggunakan anggaran zon JAKIM.'
        setLocationError(msg)
        setLocationLoading(false)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    )
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      requestGpsLocation()
    }, 0)
    return () => clearTimeout(timer)
  }, [requestGpsLocation])

  const extractHeading = useCallback((event: DeviceOrientationEvent): number | null => {
    const iosEvent = event as DeviceOrientationEvent & { webkitCompassHeading?: number }
    if (typeof iosEvent.webkitCompassHeading === 'number' && !Number.isNaN(iosEvent.webkitCompassHeading)) {
      return (iosEvent.webkitCompassHeading + 360) % 360
    }
    if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
      return (360 - event.alpha) % 360
    }
    return null
  }, [])

  const handleAbsoluteOrientation = useCallback((event: Event) => {
    const orientEvent = event as DeviceOrientationEvent
    const heading = extractHeading(orientEvent)
    if (heading !== null) {
      hasAbsoluteHeadingRef.current = true
      setDeviceHeading(heading)
      setOrientationSupported(true)
    }
  }, [extractHeading])

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    // Prefer magnetic north from deviceorientationabsolute on Android; avoid double-listener conflict
    if (event.absolute) {
      const heading = extractHeading(event)
      if (heading !== null) {
        hasAbsoluteHeadingRef.current = true
        setDeviceHeading(heading)
        setOrientationSupported(true)
      }
      return
    }
    if (hasAbsoluteHeadingRef.current) return

    const heading = extractHeading(event)
    if (heading !== null) {
      setDeviceHeading(heading)
      setOrientationSupported(true)
    }
  }, [extractHeading])

  const attachListeners = useCallback(() => {
    hasAbsoluteHeadingRef.current = false
    window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation)
    window.addEventListener('deviceorientation', handleOrientation)
  }, [handleAbsoluteOrientation, handleOrientation])

  const detachListeners = useCallback(() => {
    window.removeEventListener('deviceorientationabsolute', handleAbsoluteOrientation)
    window.removeEventListener('deviceorientation', handleOrientation)
  }, [handleAbsoluteOrientation, handleOrientation])

  const enableCompass = useCallback(async () => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      return
    }
    const DeviceOrientationEventIOS = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>
    }
    if (typeof DeviceOrientationEventIOS.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationEventIOS.requestPermission()
        if (permission === 'granted') {
          setCompassNeedsPermission(false)
          detachListeners()
          attachListeners()
        }
      } catch (error) {
        logger.error(error instanceof Error ? error.message : String(error))
      }
    } else {
      detachListeners()
      attachListeners()
    }
  }, [attachListeners, detachListeners])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      return
    }
    const DeviceOrientationEventIOS = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>
    }
    if (typeof DeviceOrientationEventIOS.requestPermission === 'function') {
      const timer = setTimeout(() => setCompassNeedsPermission(true), 0)
      return () => clearTimeout(timer)
    }

    attachListeners()
    return () => {
      detachListeners()
    }
  }, [attachListeners, detachListeners])

  const activeCoords = gpsCoords ?? { lat: zoneCoords.lat, lon: zoneCoords.lon }
  const locationSource: LocationSource = gpsCoords ? 'gps' : 'zone'
  const locationLabel = gpsCoords ? 'GPS Peranti' : `Zon JAKIM: ${zoneCoords.label} (${selectedZone})`
  const qiblaAngle = useMemo(
    () => calculateQiblaBearing(activeCoords.lat, activeCoords.lon),
    [activeCoords.lat, activeCoords.lon]
  )

  const compassRotation = deviceHeading !== null ? -deviceHeading : 0
  const effectiveAngle = qiblaAngle

  return {
    qiblaAngle,
    deviceHeading,
    orientationSupported,
    compassNeedsPermission,
    enableCompass,
    compassRotation,
    effectiveAngle,
    activeCoords,
    locationSource,
    locationLabel,
    locationLoading,
    locationError,
    selectedZone,
    requestGpsLocation,
  }
}
