/**
 * Cross-platform MediaRecorder helpers for Android Chrome, Desktop, and iOS Safari.
 * iOS Safari does not support `audio/webm`; it requires `audio/mp4` / `audio/aac`.
 */

const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/aac',
] as const

export function isMediaRecorderSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  )
}

export function getSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return ''
  }

  for (const candidate of PREFERRED_AUDIO_MIME_TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate)) {
        return candidate
      }
    } catch {
      // Ignore browser-specific errors from isTypeSupported
    }
  }

  return ''
}

export function getAudioExtension(mimeType?: string): string {
  const normalized = (mimeType || '').toLowerCase()
  if (normalized.includes('mp4') || normalized.includes('m4a') || normalized.includes('aac')) {
    return 'm4a'
  }
  if (normalized.includes('ogg')) {
    return 'ogg'
  }
  if (normalized.includes('wav')) {
    return 'wav'
  }
  return 'webm'
}

export function createSafeAudioBlob(
  chunks: BlobPart[],
  preferredMime?: string
): { blob: Blob; mimeType: string; extension: string } {
  const mimeType = (preferredMime && preferredMime.trim()) || getSupportedAudioMimeType() || 'audio/webm'
  const extension = getAudioExtension(mimeType)
  const blob = new Blob(chunks, { type: mimeType })
  return { blob, mimeType, extension }
}
