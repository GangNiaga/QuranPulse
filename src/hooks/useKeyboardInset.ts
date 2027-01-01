'use client'

import { useEffect, useState } from 'react'

/**
 * useKeyboardInset - SSR-safe hook for Capacitor/Mobile Web
 * Tracks the soft keyboard height using visualViewport.
 */
export function useKeyboardInset() {
  const [keyboardHeight, setKeyboardHeight] = useState(0)

  useEffect(() => {
    if (typeof window === 'undefined') return
    
    // Support visualViewport if available
    const vv = window.visualViewport
    if (!vv) return

    const updateKeyboardHeight = () => {
      // Calculate the difference between the full window and visible viewport
      // This accurately represents the space taken by the soft keyboard or other system overlays
      const overlap = window.innerHeight - vv.height
      const height = Math.max(0, Math.floor(overlap))
      
      setKeyboardHeight(height)
      
      // Expose as CSS variable for use in .qp-kb-lift and other utility classes
      document.documentElement.style.setProperty('--keyboard-height', `${height}px`)
    }

    vv.addEventListener('resize', updateKeyboardHeight)
    vv.addEventListener('scroll', updateKeyboardHeight)
    
    // Initial calculation
    updateKeyboardHeight()

    return () => {
      vv.removeEventListener('resize', updateKeyboardHeight)
      vv.removeEventListener('scroll', updateKeyboardHeight)
    }
  }, [])

  return keyboardHeight
}
