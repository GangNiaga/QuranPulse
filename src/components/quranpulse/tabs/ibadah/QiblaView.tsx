'use client'

import { motion } from 'framer-motion'
import { Navigation, Shield, RefreshCw, Compass, MapPin } from 'lucide-react'
import { useQibla } from './useQibla'

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  border: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function QiblaView() {
  const {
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
    requestGpsLocation,
  } = useQibla()

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto flex flex-col items-center px-4 pb-12 pt-3"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="text-center mb-4">
        <h3 className="text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          Arah Kiblat
        </h3>
        <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Kaabah, Makkah Al-Mukarramah (21.4225° N, 39.8262° E)
        </p>
        {orientationSupported && (
          <div className="flex items-center justify-center gap-1 mt-1">
            <Navigation className="h-3.5 w-3.5 text-emerald-500" />
            <span className="text-xs font-medium text-emerald-500">Kompas Peranti Aktif</span>
          </div>
        )}
        {compassNeedsPermission && !orientationSupported && (
          <button
            type="button"
            className="qp-press mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 15%, transparent)',
              border: '1px solid color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
            onClick={enableCompass}
          >
            <Compass className="h-4 w-4" /> Aktifkan Kompas Peranti
          </button>
        )}
      </div>

      {/* Compass Dial (dual-theme adaptive) */}
      <motion.div
        className="relative h-64 w-64 rounded-full flex items-center justify-center shrink-0"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--qp-gold, #d4af37) 10%, var(--qp-card-bg, #0a0a0a)) 0%, var(--qp-bg-medium, #111114) 72%)',
          border: '2px solid color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
          transform: `rotate(${compassRotation}deg)`,
          transition: deviceHeading !== null ? 'transform 0.1s ease-out' : 'none',
        }}
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        {[
          { label: 'U', style: { top: '8px', left: '50%', transform: 'translateX(-50%)' } },
          { label: 'S', style: { bottom: '8px', left: '50%', transform: 'translateX(-50%)' } },
          { label: 'T', style: { right: '8px', top: '50%', transform: 'translateY(-50%)' } },
          { label: 'B', style: { left: '8px', top: '50%', transform: 'translateY(-50%)' } },
        ].map((dir) => (
          <div
            key={dir.label}
            className="absolute text-xs font-bold"
            style={{
              color:
                dir.label === 'U'
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text-secondary, #a1a1aa)',
              ...dir.style,
            }}
          >
            {dir.label}
          </div>
        ))}

        {Array.from({ length: 36 }).map((_, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-0"
            style={{
              transform: `rotate(${i * 10}deg)`,
              transformOrigin: '0 128px',
              width: i % 9 === 0 ? '2px' : '1px',
              height: i % 9 === 0 ? '10px' : '5px',
              background:
                i % 9 === 0
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 60%, transparent)'
                  : 'var(--qp-border, rgba(255,255,255,0.16))',
              marginLeft: '-0.5px',
            }}
          />
        ))}

        {/* Qibla Arrow */}
        <motion.div
          className="absolute"
          style={{ transform: `rotate(${effectiveAngle}deg)` }}
          animate={
            !orientationSupported
              ? { rotate: [effectiveAngle - 1.5, effectiveAngle + 1.5, effectiveAngle - 1.5] }
              : { rotate: effectiveAngle }
          }
          transition={
            !orientationSupported
              ? { type: 'tween', duration: 4, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.15 }
          }
        >
          <div
            className="h-24 w-0.5 mx-auto"
            style={{ background: 'linear-gradient(to top, transparent, var(--qp-gold, #d4af37))' }}
          />
          <div
            className="h-3.5 w-3.5 mx-auto -mt-0.5"
            style={{
              background: 'var(--qp-gold, #d4af37)',
              clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
            }}
          />
        </motion.div>

        <div
          className="absolute h-4 w-4 rounded-full"
          style={{
            background:
              'radial-gradient(circle, var(--qp-gold, #d4af37), color-mix(in srgb, var(--qp-gold, #d4af37) 30%, transparent))',
            boxShadow: '0 0 10px color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)',
          }}
        />
      </motion.div>

      {/* Degree info */}
      <div className="mt-4 text-center">
        <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--qp-gold, #d4af37)' }}>
          {qiblaAngle.toFixed(1)}°
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Azimut bulatan besar dari utara sebenar
        </p>
        {deviceHeading !== null && (
          <p className="text-xs mt-1 font-medium" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Arah peranti: {Math.round(deviceHeading)}°
          </p>
        )}
      </div>

      {/* Location source card */}
      <div
        className="mt-4 rounded-xl p-3.5 w-full border"
        style={{
          background:
            locationSource === 'gps'
              ? 'color-mix(in srgb, #10b981 10%, var(--qp-card-bg, #0a0a0a))'
              : 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, var(--qp-card-bg, #0a0a0a))',
          borderColor:
            locationSource === 'gps'
              ? 'color-mix(in srgb, #10b981 35%, transparent)'
              : 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin
              className="h-4 w-4 shrink-0"
              style={{ color: locationSource === 'gps' ? '#10b981' : 'var(--qp-gold, #d4af37)' }}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {locationLabel}
              </div>
              <div className="text-xs tabular-nums" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {activeCoords.lat.toFixed(4)}° N, {activeCoords.lon.toFixed(4)}° E
              </div>
            </div>
          </div>
          <button
            type="button"
            className="qp-press shrink-0 inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            onClick={requestGpsLocation}
            disabled={locationLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
            {locationLoading ? 'Cari...' : 'GPS'}
          </button>
        </div>
        {locationError && (
          <p className="text-xs mt-2 font-medium text-amber-500">
            {locationError}
          </p>
        )}
      </div>

      {/* Info card */}
      <div className="mt-3 rounded-xl p-3.5 w-full" style={CARD_SURFACE}>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Formula Trigonometri Sfera
          </span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Bearing dikira terus daripada koordinat GPS (atau pusat zon JAKIM yang dipilih) ke Kaabah.
          Untuk semakan rasmi, bandingkan dengan kompas kiblat di masjid berdekatan.
        </p>
      </div>
    </motion.div>
  )
}
