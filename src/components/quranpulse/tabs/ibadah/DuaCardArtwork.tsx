'use client'

import React from 'react'

export interface DuaCardArtworkProps {
  categoryId: string
  className?: string
}

/**
 * Muted editorial flat-vector SVG artwork for the 20 Dua & Zikir categories.
 * Uses translucent dual-theme tones (`currentColor` + `var(--qp-*)`) so both
 * Raudhah Light and Calm OLED Dark remain refined and legible.
 */
export function DuaCardArtwork({ categoryId, className = '' }: DuaCardArtworkProps) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {renderArtwork(categoryId)}
    </svg>
  )
}

function renderArtwork(id: string): React.ReactNode {
  switch (id) {
    // --- HARIAN (6) ---
    case 'makan-minum':
      return (
        <g>
          <circle cx="48" cy="48" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M22 46h52c0 14-11.6 24-26 24S22 60 22 46Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M36 72h24"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M42 36c0-5 5-7 5-12M54 36c0-5 5-7 5-12"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M66 28c6-1 10 3 10 9-6 1-10-3-10-9Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </g>
      )

    case 'rumah':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M20 46 48 22l28 24"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M28 43v27h40V43"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M42 70V54a6 6 0 0 1 12 0v16"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.8"
          />
        </g>
      )

    case 'azan-masjid':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M28 68V48a20 20 0 0 1 40 0v20H28Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M48 20v8M43 24a6 6 0 1 0 6-6 4.5 4.5 0 0 1-6 6Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeOpacity="0.36"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M41 68V56a7 7 0 0 1 14 0v12"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.75"
          />
          <path
            d="M20 68h56"
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )

    case 'tidur-bangun':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M54 22a22 22 0 1 0 16 37 18 18 0 0 1-16-37Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="62" cy="28" r="2.2" fill="currentColor" fillOpacity="0.34" />
          <circle cx="71" cy="37" r="1.8" fill="currentColor" fillOpacity="0.28" />
          <circle cx="30" cy="26" r="1.6" fill="currentColor" fillOpacity="0.24" />
        </g>
      )

    case 'zikir-pagi-petang':
      return (
        <g>
          <circle cx="48" cy="54" r="24" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M30 58a18 18 0 0 1 36 0"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
          />
          <path
            d="M48 28v-8M31 35l-5-5M65 35l5-5M22 50h-6M80 50h-6"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M18 58h60M28 66h40"
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )

    case 'perlindungan-iman':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 18 70 26v18c0 15-9.5 24-22 29-12.5-5-22-14-22-29V26l22-8Z"
            fill="currentColor"
            fillOpacity="0.13"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M48 31v26M37 42h22"
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="48" cy="42" r="5" fill="currentColor" fillOpacity="0.16" />
        </g>
      )

    // --- SITUASI (6) ---
    case 'istikharah':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <circle
            cx="48"
            cy="46"
            r="22"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
          />
          <path
            d="M48 28 55 46 48 64 41 46 48 28Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeOpacity="0.36"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="46" r="2.5" fill="currentColor" fillOpacity="0.4" />
        </g>
      )

    case 'musafir':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M22 62c12-16 28-24 46-26"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path
            d="m64 26 11 4-6 10-3-5-14 6-3-3 12-7-3-5h6Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeOpacity="0.36"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="61" r="4" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />
        </g>
      )

    case 'haji-umrah':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 22 72 34v26L48 72 24 60V34l24-12Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.36"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 34 48 46l24-12M48 46v26"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M24 41 48 53l24-12"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="2.4"
          />
        </g>
      )

    case 'rezeki-hutang':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 22v48M34 70h28M26 36h44"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="m26 36-7 16h14l-7-16ZM70 36l-7 16h14l-7-16Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      )

    case 'keluarga-zuriat':
      return (
        <g>
          <circle cx="50" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <circle cx="38" cy="36" r="8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.8" />
          <circle cx="60" cy="40" r="6.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.8" />
          <path
            d="M24 68c0-9 6-16 14-16s14 7 14 16M50 68c0-7.5 4.5-13 10-13s10 5.5 10 13"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case 'adab-sosial':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M22 36a14 14 0 0 1 14-14h24a14 14 0 0 1 0 28H40l-12 10V48a14 14 0 0 1-6-12Z"
            fill="currentColor"
            fillOpacity="0.13"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="36" r="2.2" fill="currentColor" fillOpacity="0.34" />
          <circle cx="48" cy="36" r="2.2" fill="currentColor" fillOpacity="0.34" />
          <circle cx="56" cy="36" r="2.2" fill="currentColor" fillOpacity="0.34" />
        </g>
      )

    // --- PERASAAN (8) ---
    case 'resah':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M20 40c8-8 16 8 24 0s16 8 24 0 8-4 8-4"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M20 52c8-8 16 8 24 0s16 8 24 0 8-4 8-4"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M26 64h44"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )

    case 'sedih':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 24c10 14 16 22 16 30a16 16 0 0 1-32 0c0-8 6-16 16-30Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M42 54a7 7 0 0 0 7 6"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case 'syukur':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 64s-20-12-20-26a11 11 0 0 1 20-6 11 11 0 0 1 20 6c0 14-20 26-20 26Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M48 20v-4M26 24l-3-3M70 24l3-3"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case 'sakit':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 68c14-12 20-22 18-34-12-2-22 4-34 18 2 10 8 16 16 16Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M32 68 58 42"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case 'hutang-cemas':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <circle
            cx="48"
            cy="46"
            r="20"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
          />
          <path
            d="M48 34v24M41 40c0-3 3-5 7-5s7 2 7 5-3 5-7 5-7 2-7 5 3 5 7 5 7-2 7-5"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    case 'taubat':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M28 28h14a8 8 0 0 1 6 3 8 8 0 0 1 6-3h14v34H54a6 6 0 0 0-6 3 6 6 0 0 0-6-3H28V28Z"
            fill="currentColor"
            fillOpacity="0.13"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M48 31v34"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.8"
          />
        </g>
      )

    case 'marah':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 22a24 24 0 1 0 24 24"
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M48 30a16 16 0 1 0 16 16"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="48" cy="46" r="6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.8" />
        </g>
      )

    case 'takut':
      return (
        <g>
          <circle cx="48" cy="46" r="28" fill="currentColor" fillOpacity="0.06" />
          <path
            d="M48 18 68 27v16c0 14-8.5 23-20 28-11.5-5-20-14-20-28V27l20-9Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M36 46c4-4 8 4 12 0s8 4 12 0"
            stroke="currentColor"
            strokeOpacity="0.34"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )

    default:
      return (
        <g>
          <circle cx="48" cy="46" r="24" fill="currentColor" fillOpacity="0.08" />
          <path
            d="M48 26 54 40 68 46 54 52 48 66 42 52 28 46 42 40 48 26Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>
      )
  }
}
