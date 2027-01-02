'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

interface MobileBottomSheetProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  maxWidthClass?: string
}

/**
 * Accessible Mobile Bottom Sheet using Beta7 OLED/Matte `--qp-*` tokens.
 * Supports Escape dismiss, backdrop dismiss, Tab focus trapping, and focus restoration.
 */
export function MobileBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}: MobileBottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    prevFocusRef.current = document.activeElement as HTMLElement | null
    closeBtnRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      prevFocusRef.current?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative flex w-full ${maxWidthClass} max-h-[88dvh] flex-col rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden`}
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            initial={{ y: 36, opacity: 0.85 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
              <div
                className="h-1.5 w-10 rounded-full"
                style={{ background: 'var(--qp-border, rgba(255,255,255,0.22))' }}
              />
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between gap-2 px-4 sm:px-5 pt-2 sm:pt-4 pb-3 shrink-0"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                {icon && <span className="shrink-0">{icon}</span>}
                <div className="min-w-0">
                  <h2
                    className="text-sm sm:text-base font-bold truncate"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    {title}
                  </h2>
                  {subtitle && (
                    <p
                      className="text-[11px] truncate"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label={`Tutup ${title}`}
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center shrink-0 qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.06))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="qp-scroll flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-3.5 overscroll-contain">
              {children}
            </div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div
                className="px-4 sm:px-5 py-3 shrink-0"
                style={{
                  borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-bg-medium, #0a0a0a)',
                  paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))',
                }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
