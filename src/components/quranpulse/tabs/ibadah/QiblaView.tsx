'use client'

import { motion } from 'framer-motion'
import { Navigation, Shield, RefreshCw, Compass, MapPin } from 'lucide-react'
import { useQibla } from './useQibla'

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
      className="qp-scroll flex-1 overflow-y-auto flex flex-col items-center px-4 pb-6 pt-2"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="text-center mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--qp-text, #ffffff)' }}>Arah Kiblat</h3>
        <p className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>
          Kaabah, Makkah Al-Mukarramah (21.4225° N, 39.8262° E)
        </p>
        {orientationSupported && (
          <div className="flex items-center justify-center gap-1 mt-1">
            <Navigation className="h-3 w-3" style={{ color: '#22c55e' }} />
            <span className="text-[10px]" style={{ color: '#22c55e' }}>Kompas Peranti Aktif</span>
          </div>
        )}
        {compassNeedsPermission && !orientationSupported && (
          <button
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-medium"
            style={{ background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.35)', color: '#d4af37' }}
            onClick={enableCompass}
          >
            <Compass className="h-3 w-3" /> Aktifkan Kompas Peranti
          </button>
        )}
      </div>

      {/* Compass */}
      <motion.div
        className="relative h-64 w-64 rounded-full flex items-center justify-center shrink-0"
        style={{
          background: 'radial-gradient(circle, rgba(74,74,166,0.1) 0%, rgba(15,15,25,0.85) 70%)',
          border: '2px solid rgba(212,175,55,0.25)',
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
        ].map(dir => (
          <div
            key={dir.label}
            className="absolute text-xs font-bold"
            style={{
              color: dir.label === 'U' ? '#d4af37' : 'var(--qp-text-muted, rgba(204,204,204,0.4))',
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
              background: i % 9 === 0 ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.12)',
              marginLeft: '-0.5px',
            }}
          />
        ))}

        {/* Qibla Arrow */}
        <motion.div
          className="absolute"
          style={{ transform: `rotate(${effectiveAngle}deg)` }}
          animate={!orientationSupported ? { rotate: [effectiveAngle - 1.5, effectiveAngle + 1.5, effectiveAngle - 1.5] } : { rotate: effectiveAngle }}
          transition={!orientationSupported ? { type: 'tween', duration: 4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.15 }}
        >
          <div className="h-24 w-0.5 mx-auto" style={{ background: 'linear-gradient(to top, transparent, #d4af37)' }} />
          <div
            className="h-3.5 w-3.5 mx-auto -mt-0.5"
            style={{
              background: '#d4af37',
              clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
            }}
          />
        </motion.div>

        <div
          className="absolute h-4 w-4 rounded-full"
          style={{
            background: 'radial-gradient(circle, #d4af37, rgba(212,175,55,0.3))',
            boxShadow: '0 0 10px rgba(212,175,55,0.5)',
          }}
        />
      </motion.div>

      {/* Degree info */}
      <div className="mt-4 text-center">
        <div className="text-3xl font-bold tabular-nums" style={{ color: '#d4af37' }}>
          {qiblaAngle.toFixed(1)}°
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.55))' }}>
          Azimut bulatan besar dari utara sebenar
        </p>
        {deviceHeading !== null && (
          <p className="text-[10px] mt-1" style={{ color: 'rgba(212,175,55,0.8)' }}>
            Arah peranti: {Math.round(deviceHeading)}°
          </p>
        )}
      </div>

      {/* Location source card */}
      <div
        className="mt-4 rounded-xl p-3 w-full"
        style={{
          background: locationSource === 'gps' ? 'rgba(34,197,94,0.08)' : 'rgba(212,175,55,0.08)',
          border: `1px solid ${locationSource === 'gps' ? 'rgba(34,197,94,0.25)' : 'rgba(212,175,55,0.25)'}`,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-4 w-4 shrink-0" style={{ color: locationSource === 'gps' ? '#22c55e' : '#d4af37' }} />
            <div className="min-w-0">
              <div className="text-xs font-medium truncate" style={{ color: 'var(--qp-text, #ffffff)' }}>
                {locationLabel}
              </div>
              <div className="text-[10px] tabular-nums" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.6))' }}>
                {activeCoords.lat.toFixed(4)}° N, {activeCoords.lon.toFixed(4)}° E
              </div>
            </div>
          </div>
          <button
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--qp-text, #ffffff)' }}
            onClick={requestGpsLocation}
            disabled={locationLoading}
          >
            <RefreshCw className={`h-3 w-3 ${locationLoading ? 'animate-spin' : ''}`} />
            {locationLoading ? 'Cari...' : 'GPS'}
          </button>
        </div>
        {locationError && (
          <p className="text-[10px] mt-2" style={{ color: '#fbbf24' }}>
            {locationError}
          </p>
        )}
      </div>

      {/* Info card */}
      <div className="mt-3 rounded-xl p-3 w-full" style={{ background: 'rgba(17,17,24,0.8)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-3 w-3" style={{ color: '#d4af37' }} />
          <span className="text-[10px] font-semibold" style={{ color: '#d4af37' }}>Formula Trigonometri Sfera</span>
        </div>
        <p className="text-[10px] leading-relaxed" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.5))' }}>
          Bearing dikira terus daripada koordinat GPS (atau pusat zon JAKIM yang dipilih) ke Kaabah.
          Untuk semakan rasmi, bandingkan dengan kompas kiblat di masjid berdekatan.
        </p>
      </div>
    </motion.div>
  )
}
