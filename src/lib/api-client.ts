import { Capacitor } from '@capacitor/core'

export const DEFAULT_PRODUCTION_API_BASE_URL = 'https://quranpulse.gangniaga.my'

/**
 * Global request body size cap for apiFetch (1 MB).
 * Requests exceeding this are rejected before reaching the network to protect
 * the backend and the client from oversized payloads.
 */
export const MAX_REQUEST_BODY_BYTES = 1024 * 1024

function normalizeBaseUrl(raw?: string): string {
  const candidate = raw?.trim() || DEFAULT_PRODUCTION_API_BASE_URL
  return candidate.replace(/\/+$/, '')
}

/**
 * Asserts the request body does not exceed MAX_REQUEST_BODY_BYTES.
 * Throws a descriptive error when the limit is breached.
 * FormData/ReadableStream bodies cannot be sized cheaply and are allowed through.
 */
function assertBodySizeUnderLimit(init?: RequestInit): void {
  if (!init?.body) return

  const body = init.body
  let size: number | null = null

  if (typeof body === 'string') {
    size = new TextEncoder().encode(body).byteLength
  } else if (body instanceof ArrayBuffer) {
    size = body.byteLength
  } else if (body instanceof Blob) {
    size = body.size
  } else if (body instanceof URLSearchParams) {
    size = new TextEncoder().encode(body.toString()).byteLength
  }

  if (size !== null && size > MAX_REQUEST_BODY_BYTES) {
    throw new Error(
      `Request body exceeds ${MAX_REQUEST_BODY_BYTES / 1024 / 1024} MB limit (${size} bytes). ` +
        'Reduce payload size or split the request.'
    )
  }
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
  assertBodySizeUnderLimit(init)
  return fetch(apiUrl(path), init)
}

