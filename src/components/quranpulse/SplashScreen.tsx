'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Image from 'next/image'

interface SplashScreenProps {
  isVisible: boolean
}

export function SplashScreen({ isVisible }: SplashScreenProps) {
  const prefersReducedMotion = useReducedMotion()
  // Hydration guard: useReducedMotion() reads matchMedia, which only exists on
  // the client. The server renders the non-reduced branch while the client's
  // first render sees the real boolean, so the branched `initial` props and the
  // conditional pulse path below produce markup that differs from the server
  // HTML (React #418). The splash is a client-only loading overlay, so render
  // nothing until after mount.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Macrotask wrapper keeps the effect body free of a synchronous setState
    // (react-hooks/set-state-in-effect); same pattern as KalendarView/PrayerTimesView.
    const t = setTimeout(() => setMounted(true), 0)
    return () => clearTimeout(t)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          role="status"
          aria-label="Memuatkan QuranPulse"
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
          style={{
            background: 'radial-gradient(circle at 50% 45%, #11100C 0%, #000000 72%)',
          }}
          initial={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: prefersReducedMotion ? 0.3 : 0.45, ease: 'easeOut' }}
        >
          {/* Subtle Gold Grid Atmosphere (100% CSS, offline-safe) */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,var(--qp-gold)_1px,transparent_1px),linear-gradient(to_bottom,var(--qp-gold)_1px,transparent_1px)] bg-[size:48px_48px]" />
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(color-mix(in srgb, var(--qp-gold) 18%, transparent) 0.5px, transparent 0.5px)',
                backgroundSize: '24px 24px',
              }}
            />
          </div>

          {/* Central Calm OLED Lockup */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
            transition={{ duration: prefersReducedMotion ? 0.3 : 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center px-6 text-center"
          >
            {/* Brand Mark with Single Calm Breathing Gold Ring */}
            <div className="relative mb-6 flex h-36 w-36 items-center justify-center">
              <motion.div
                aria-hidden="true"
                className="absolute h-28 w-28 rounded-full border border-[var(--qp-gold)]/40"
                style={{
                  boxShadow: '0 0 36px color-mix(in srgb, var(--qp-gold) 14%, transparent)',
                }}
                animate={
                  prefersReducedMotion
                    ? { scale: 1, opacity: 0.35 }
                    : {
                        scale: [1, 1.15, 1],
                        opacity: [0.25, 0.55, 0.25],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.3 }
                    : {
                        duration: 1.6,
                        ease: 'easeInOut',
                        repeat: Infinity,
                      }
                }
              />

              <div
                aria-hidden="true"
                className="absolute h-24 w-24 rounded-full bg-[var(--qp-gold)]/10 blur-2xl"
              />

              <Image
                src="/brand/qp-mark.svg"
                alt="QuranPulse"
                width={112}
                height={112}
                priority
                unoptimized
                className="relative z-10 h-28 w-28 object-contain"
              />
            </div>

            {/* Wordmark (Outfit 700) */}
            <motion.h1
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.18,
                duration: prefersReducedMotion ? 0.2 : 0.5,
                ease: 'easeOut',
              }}
              className="font-logo text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-[#F4F4F5]"
            >
              QURAN <span className="text-[var(--qp-gold)]">PULSE</span>
            </motion.h1>

            {/* Arabic Wordmark Accent (Reem Kufi) */}
            <motion.p
              dir="rtl"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.3,
                duration: prefersReducedMotion ? 0.2 : 0.45,
                ease: 'easeOut',
              }}
              className="font-kufi mt-1.5 text-lg font-semibold text-[#F3E5AB]/85"
            >
              نبض القرآن
            </motion.p>

            {/* Gold Hairline Divider */}
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.38,
                duration: prefersReducedMotion ? 0.2 : 0.55,
                ease: 'easeOut',
              }}
              className="mx-auto mt-3.5 h-px w-36 bg-gradient-to-r from-transparent via-[var(--qp-gold)]/70 to-transparent"
            />

            {/* Tagline */}
            <motion.p
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                delay: prefersReducedMotion ? 0 : 0.48,
                duration: prefersReducedMotion ? 0.2 : 0.45,
                ease: 'easeOut',
              }}
              className="mt-3 text-xs font-medium tracking-wide text-[#A1A1AA]"
            >
              Nadi Al-Quran &amp; Ibadah Harian
            </motion.p>
          </motion.div>

          {/* Subtle Calm Gold Nadi 60 Pulse Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-14 left-1/2 h-12 w-64 -translate-x-1/2"
          >
            <svg viewBox="0 0 240 48" className="h-full w-full overflow-visible">
              <defs>
                <linearGradient id="qp-splash-gold-pulse" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="transparent" />
                  <stop offset="35%" stopColor="var(--qp-gold)" />
                  <stop offset="50%" stopColor="#F3E5AB" />
                  <stop offset="65%" stopColor="var(--qp-gold)" />
                  <stop offset="100%" stopColor="transparent" />
                </linearGradient>
              </defs>

              <path
                d="M 0,24 L 84,24 L 96,10 L 108,38 L 120,6 L 132,34 L 144,18 L 154,24 L 240,24"
                fill="none"
                stroke="color-mix(in srgb, var(--qp-gold) 18%, transparent)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {!prefersReducedMotion && (
                <motion.path
                  d="M 0,24 L 84,24 L 96,10 L 108,38 L 120,6 L 132,34 L 144,18 L 154,24 L 240,24"
                  fill="none"
                  stroke="url(#qp-splash-gold-pulse)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0.25, pathOffset: 0, opacity: 0 }}
                  animate={{
                    pathOffset: [0, 0.75],
                    opacity: [0, 0.95, 0],
                  }}
                  transition={{
                    duration: 1.6,
                    ease: 'easeInOut',
                    repeat: Infinity,
                  }}
                />
              )}
            </svg>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
