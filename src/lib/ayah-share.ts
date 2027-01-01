/**
 * Ayah share helper — F3 (ayah share via Web Share API).
 *
 * Menghantar teks ayat (Arab + rujukan) melalui Web Share API jika tersedia
 * (Android/iOS native sheet), dengan fallback ke papan klip.
 *
 * JAKIM 2024: teks yang dikongsi hanya ayat Quran + rujukan surah:ayat —
 * tiada Rumi terjemahan, tiada imej.
 */

export interface ShareAyahResult {
  /** true jika native share sheet berjaya dibuka & dihantar */
  shared: boolean
  /** true jika teks disalin ke papan klip (fallback) */
  copied: boolean
  /** mesej Malay untuk toast UI */
  message: string
}

/** Bina teks kongsi standard: ayat Arab + rujukan "Surah:Ayat". */
export function buildAyahShareText(arabic: string, reference: string): string {
  return `${arabic}\n\n${reference}`
}

/**
 * Kongsi teks ayat. Cuba Web Share API dahulu; jika tiada, tidak tersedia,
 * atau pengguna membatalkan, jatuh ke papan klip. Tidak pernah throw.
 */
export async function shareAyahText(text: string): Promise<ShareAyahResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'QuranPulse', text })
      return { shared: true, copied: false, message: 'Dikongsi.' }
    } catch {
      // pengguna batalkan atau share gagal — jatuh ke papan klip
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return { shared: false, copied: true, message: 'Disalin ke papan klip.' }
    } catch {
      return { shared: false, copied: false, message: 'Gagal kongsi.' }
    }
  }
  return { shared: false, copied: false, message: 'Gagal kongsi.' }
}