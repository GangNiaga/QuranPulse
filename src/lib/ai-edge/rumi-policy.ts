/**
 * JAKIM 2024 — Perkara 6(d): ayat al-Quran TIDAK BOLEH ditulis dalam transliterasi Rumi.
 *
 * Modul ini menyemak output model AI luar talian (LiteRT-LM Gemma) untuk mengesan
 * transliterasi Rumi ayat al-Quran berkebarangkalian tinggi. Senarai penanda adalah
 * KURASI dan SEDARHANA-TINGGI (frasa penuh ayat masyhur, bukan perkataan tunggal)
 * supaya tiada false-positive terhadap:
 *   - "Alhamdulillah" tunggal (zikir harian, bukan ayat penuh Fatiha 1:2)
 *   - "La ilaha illallah" tunggal (kalimah shahadah, bukan lafaz ayat al-Kursi)
 *   - Tulisan Arab (Al-Quran sebenar — dibenarkan)
 *   - Terjemahan Bahasa Melayu (dibenarkan)
 *
 * Jika pelanggaran dikesan, orchestrator mesti jatuh balik kepada jawapan RAG
 * tempatan yang patuh (arab + terjemahan Melayu sahaja).
 */

export interface RumiPolicyMarker {
  id: string;
  label: string;
  pattern: RegExp;
}

/** Pemisah longgar: space, newline, hyphen, apostrof (termasuk Unicode ’). */
const SEP = String.raw`[-\s\u2019'’]*`;

/**
 * Penanda kuration — setiap satu ialah lafaz penuh sesuatu ayat al-Quran masyhur
 * dalam bentuk Rumi yang biasa ditulis. Niat: recall tinggi ke atas salahan lazim,
 * precision tinggi (tiada match ke atas zikral/du'a bukan-Quran).
 */
export const RUMI_QURAN_MARKERS: readonly RumiPolicyMarker[] = [
  {
    // Fatiha 1:2 / basmalah penuh — "Bismillahirrahmanirrahim" (termasuk salahan lazim)
    id: 'basmalah-penuh',
    label: 'Basmalah (Fatiha 1:2) dalam Rumi',
    pattern: new RegExp(
      String.raw`\bbismill[aā]*h(?:i)?${SEP}(?:[i]?r?r?a+h?m[aā]{1,2}n|ar${SEP}r?a+h?m[aā]{1,2}n)${SEP}(?:[i]?r?r?a+h?[iī]{1,2}m|ar${SEP}r?a+h?[iī]{1,2}m)\b`,
      'i',
    ),
  },
  {
    // Fatiha 1:2 tahmid — "Alhamdulillahi Rabbil 'Alamin" (BUKAN "Alhamdulillah" tunggal).
    // Toleran ejaan hamdala: llahi / lillahi / lillah / llahi (l + [iā]* + l{1,2}),
    // supaya "Alhamdulillahi" (l-i-ll) dan "Alhamdullahi" (l-l) sama-sama dikesan.
    id: 'fatiha-tahmid',
    label: 'Rabbil Alamin (Fatiha 1:2) dalam Rumi',
    pattern: new RegExp(
      String.raw`\b(?:al|f)?${SEP}hamd[aou]*${SEP}l[iā]*l{1,2}[āa]*h(?:i)?${SEP}rabb${SEP}(?:il|i)?${SEP}['’]?[āa]{1,2}l${SEP}[āa]m[iī]{1,2}n\b`,
      'i',
    ),
  },
  {
    // Ayat al-Kursi (Baqarah 2:255) pemula — "Allahu la ilaha illa huwa(hu)".
    // require penamat "huwa/hu" supaya "La ilaha illallah" (shahadah) TIDAK dikesan.
    id: 'ayat-kursi-pemula',
    label: 'Pemula Ayat al-Kursi (2:255) dalam Rumi',
    pattern: new RegExp(
      String.raw`\ball[aā]hu${SEP}(?:l[aā]|laa|la)${SEP}il[aā]?ha${SEP}ill[aā]?${SEP}(?:huwa|hu)l?\b`,
      'i',
    ),
  },
  {
    // Al-Ikhlas 112:1 — "Qul huwallahu ahad" (termasuk salahan satu-l)
    id: 'ikhlas-pertama',
    label: 'Al-Ikhlas 112:1 dalam Rumi',
    pattern: new RegExp(
      String.raw`\b[qk]ul${SEP}huw[aā]${SEP}l{0,2}${SEP}[āa]{1,2}h${SEP}u${SEP}ah[aā]d\b`,
      'i',
    ),
  },
];

export interface RumiPolicyViolation {
  markerId: string;
  label: string;
  matchedText: string;
}

/**
 * Mengesan transliterasi Rumi ayat al-Quran dalam sesuatu teks.
 * Mengembalikan senarai pelanggaran (boleh kosong). Tidak pernah throw.
 */
export function detectRumiViolations(text: string): RumiPolicyViolation[] {
  if (!text || typeof text !== 'string') return [];
  const violations: RumiPolicyViolation[] = [];
  for (const marker of RUMI_QURAN_MARKERS) {
    const match = text.match(marker.pattern);
    if (match) {
      violations.push({
        markerId: marker.id,
        label: marker.label,
        matchedText: match[0],
      });
    }
  }
  return violations;
}

/** true jika teks bebas daripada transliterasi Rumi ayat al-Quran. */
export function isRumiCompliant(text: string): boolean {
  return detectRumiViolations(text).length === 0;
}

/** Nota patuh yang dilampirkan apabila output model ditapis kerana pelanggaran Rumi. */
export const RUMI_FILTER_NOTE =
  'Jawapan model tempatan telah ditapis kerana mengandungi transliterasi Rumi ayat al-Quran (JAKIM 2024, Perkara 6(d)). Jawapan di bawah adalah berdasarkan sumber rujukan tempatan sahaja.';