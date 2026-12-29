import { Capacitor } from '@capacitor/core'

export const DEFAULT_PRODUCTION_API_BASE_URL = 'https://quranpulse.gangniaga.my'

function normalizeBaseUrl(raw?: string): string {
  const candidate = raw?.trim() || DEFAULT_PRODUCTION_API_BASE_URL
  return candidate.replace(/\/+$/, '')
}

/**
 * Canonical HTTPS backend origin used when running inside Capacitor native shells
 * or static mobile exports (`NEXT_PUBLIC_BUILD_TARGET=mobile`).
 */
export const API_BASE_URL: string = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL)

/**
 * Returns true when executing in a Capacitor native platform (Android/iOS)
 * or when compiled for static mobile export (`NEXT_PUBLIC_BUILD_TARGET=mobile`).
 * Returns false on web SSR / Vercel where relative `/api/*` routes are served locally.
 */
export function isMobileStaticTarget(): boolean {
  if (process.env.NEXT_PUBLIC_BUILD_TARGET === 'mobile') {
    return true
  }
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

/**
 * Resolves a relative `/api/*` path to an absolute HTTPS URL on Capacitor/mobile
 * builds, or keeps it relative on web SSR/Vercel.
 *
 * - Does not double-prefix already-absolute `http://` or `https://` URLs.
 * - Normalizes missing leading slashes safely.
 */
export function apiUrl(path: string): string {
  const trimmed = path.trim()
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  if (!isMobileStaticTarget()) {
    return normalizedPath
  }
  const base = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL)
  return `${base}${normalizedPath}`
}

/**
 * Thin wrapper around `fetch` that automatically resolves `/api/*` via `apiUrl()`.
 */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), init)
}
