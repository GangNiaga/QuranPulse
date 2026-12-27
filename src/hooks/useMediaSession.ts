'use client'

import { useEffect, useRef } from 'react'

export interface MediaSessionOptions {
  title: string
  artist?: string
  album?: string
  artworkUrl?: string
  isPlaying?: boolean
  onPlay?: () => void
  onPause?: () => void
  onPrevious?: () => void
  onNext?: () => void
}

export function useMediaSession(options: MediaSessionOptions | null): void {
  const callbacksRef = useRef<{
    onPlay?: () => void
    onPause?: () => void
    onPrevious?: () => void
    onNext?: () => void
  }>({})

  useEffect(() => {
    callbacksRef.current = {
      onPlay: options?.onPlay,
      onPause: options?.onPause,
      onPrevious: options?.onPrevious,
      onNext: options?.onNext,
    }
  }, [options?.onPlay, options?.onPause, options?.onPrevious, options?.onNext])

  const hasOptions = options !== null
  const title = options?.title ?? ''
  const artist = options?.artist ?? 'QuranPulse'
  const album = options?.album ?? 'QuranPulse'
  const artworkUrl = options?.artworkUrl ?? '/icons/icon-192x192.png'
  const isPlaying = options?.isPlaying

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return
    }

    const ms = navigator.mediaSession

    if (!hasOptions) {
      try {
        ms.playbackState = 'none'
        ms.metadata = null
        ms.setActionHandler('play', null)
        ms.setActionHandler('pause', null)
        ms.setActionHandler('previoustrack', null)
        ms.setActionHandler('nexttrack', null)
      } catch {
        // Ignore unsupported handlers
      }
      return
    }

    try {
      if (typeof MediaMetadata !== 'undefined') {
        ms.metadata = new MediaMetadata({
          title,
          artist,
          album,
          artwork: artworkUrl
            ? [{ src: artworkUrl, sizes: '192x192', type: 'image/png' }]
            : [],
        })
      }
    } catch {
      // Ignore MediaMetadata errors on older browsers
    }

    try {
      if (typeof isPlaying === 'boolean') {
        ms.playbackState = isPlaying ? 'playing' : 'paused'
      }
    } catch {
      // Ignore playbackState errors
    }

    const safeSetHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler)
      } catch {
        // Action not supported by this browser
      }
    }

    safeSetHandler('play', callbacksRef.current.onPlay ? () => callbacksRef.current.onPlay?.() : null)
    safeSetHandler('pause', callbacksRef.current.onPause ? () => callbacksRef.current.onPause?.() : null)
    safeSetHandler(
      'previoustrack',
      callbacksRef.current.onPrevious ? () => callbacksRef.current.onPrevious?.() : null
    )
    safeSetHandler('nexttrack', callbacksRef.current.onNext ? () => callbacksRef.current.onNext?.() : null)

    return () => {
      safeSetHandler('play', null)
      safeSetHandler('pause', null)
      safeSetHandler('previoustrack', null)
      safeSetHandler('nexttrack', null)
    }
  }, [hasOptions, title, artist, album, artworkUrl, isPlaying])
}
