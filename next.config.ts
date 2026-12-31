import type { NextConfig } from 'next'

const isMobileBuild = process.env.NEXT_PUBLIC_BUILD_TARGET === 'mobile' || process.env.CAPACITOR_BUILD === 'true'
const isVercel = Boolean(process.env.VERCEL)
const isDevelopment = process.env.NODE_ENV === 'development'

function getEdgeModelOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_EDGE_MODEL_BASE_URL?.trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'https:' ? parsed.origin : null
  } catch {
    return null
  }
}

const connectSrcSources = [
  "'self'",
  'https://api.alquran.cloud',
  'https://api.waktusolat.app',
  'https://www.islam.gov.my',
  'https://api.aladhan.com',
  'https://www.e-solat.gov.my',
  'https://*.supabase.co',
  'https://cdn.islamic.network',
  'https://everyayah.com',
  'https://verses.quran.com',
  'https://audio.qurancdn.com',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://quranpulse.gangniaga.my',
]

const edgeModelOrigin = getEdgeModelOrigin()
if (edgeModelOrigin && !connectSrcSources.includes(edgeModelOrigin)) {
  connectSrcSources.push(edgeModelOrigin)
}

const scriptSrcDirective = isDevelopment
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'"

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  scriptSrcDirective,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https://cdn.islamic.network https://everyayah.com https://verses.quran.com https://audio.qurancdn.com",
  `connect-src ${connectSrcSources.join(' ')}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

/**
 * NOTE ON OUTPUT MODES:
 * - Vercel (`process.env.VERCEL`): `undefined` (native Vercel Next.js output)
 * - Mobile static export (`build:mobile`): `"export"` (static SPA in `out/` for Capacitor;
 *   cannot run `/api/*` handlers locally — must call an external server URL)
 * - Docker / Bun self-host default: `"standalone"`
 */
const nextConfig: NextConfig = {
  output: isVercel ? undefined : isMobileBuild ? 'export' : 'standalone',
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
  ...(isMobileBuild
    ? {}
    : {
        async headers() {
          return [
            {
              source: '/(.*)',
              headers: [
                { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
                { key: 'X-Frame-Options', value: 'DENY' },
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                { key: 'X-XSS-Protection', value: '1; mode=block' },
                { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
                { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
              ],
            },
            // Sensitive / dynamic API routes must never be CDN-cached
            ...['/api/asr', '/api/tts', '/api/ustaz-ai', '/api/supabase/(.*)'].map(
              (source) => ({
                source,
                headers: [
                  { key: 'X-Content-Type-Options', value: 'nosniff' },
                  { key: 'Cache-Control', value: 'no-store' },
                ],
              })
            ),
            // API routes should not allow framing or external resources
            {
              source: '/api/(.*)',
              headers: [
                { key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" },
              ],
            },
            // Public read-only reference routes benefit from Edge CDN caching
            ...['/api/jakim/(.*)', '/api/quran/(.*)'].map((source) => ({
              source,
              headers: [
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=86400' },
              ],
            })),
          ]
        },
      }),
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
  ],
}

export default nextConfig

