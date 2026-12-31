import { useRef, useEffect, useCallback } from 'react'

export function useAudioElement() {
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)
  const currentUrlRef = useRef<string | null>(null)

  const revokeUrl = useCallback((targetUrl: string | null) => {
    if (targetUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(targetUrl)
    }
  }, [])

  const revokeCurrentUrl = useCallback(() => {
    revokeUrl(currentUrlRef.current)
    currentUrlRef.current = null
  }, [revokeUrl])

  const stopAudio = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.onended = null
      currentAudioRef.current.onerror = null
      currentAudioRef.current.pause()
      currentAudioRef.current = null
    }
    revokeCurrentUrl()
  }, [revokeCurrentUrl])

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.onended = null
        currentAudioRef.current.onerror = null
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }
      revokeCurrentUrl()
    }
  }, [revokeCurrentUrl])

  const playAudio = useCallback(
    async (url: string, onEnded?: () => void) => {
      stopAudio()

      const audio = new Audio(url)
      currentAudioRef.current = audio
      currentUrlRef.current = url

      let settled = false
      const cleanupAndNotify = () => {
        if (settled) return
        settled = true
        audio.onended = null
        audio.onerror = null
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null
          revokeCurrentUrl()
        } else {
          revokeUrl(url)
        }
        onEnded?.()
      }

      audio.onended = cleanupAndNotify
      audio.onerror = cleanupAndNotify

      try {
        await audio.play()
        if (currentAudioRef.current !== audio) {
          settled = true
          audio.onended = null
          audio.onerror = null
          audio.pause()
          revokeUrl(url)
        }
        return audio
      } catch (err) {
        settled = true
        audio.onended = null
        audio.onerror = null
        if (currentAudioRef.current === audio) {
          currentAudioRef.current = null
          revokeCurrentUrl()
        } else {
          revokeUrl(url)
        }
        onEnded?.()
        throw err
      }
    },
    [stopAudio, revokeCurrentUrl, revokeUrl]
  )

  return { playAudio, stopAudio, currentAudioRef }
}

