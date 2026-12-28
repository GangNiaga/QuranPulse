/**
 * Penguatkuasaan Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024)
 * Rujukan kanonikal projek: ISLAMIC_CONTENT_GUIDELINES.md
 */

export interface MediaPolicyCheckResult {
  allowed: boolean
  violatedClause?: string
  refusalMessageMs?: string
}

/**
 * Arahan sistem ringkas & padat yang disuntik ke semua persona Ustaz AI
 * bagi mematuhi Bahagian I & Bahagian II (Perkara 1–12) Garis Panduan JAKIM 2024.
 */
export const JAKIM_2024_SYSTEM_GUARDRAILS = [
  'PATUHI GARIS PANDUAN KANDUNGAN BERUNSUR ISLAM DALAM MEDIA BAHARU (JAKIM 2024):',
  '1. Berpegang kepada Ahli Sunnah wal-Jamaah (Akidah: Asya\'irah & Maturidiah; Syariah: Mazhab Syafie / 4 mazhab muktabar; Tasawuf muktabar).',
  '2. Rujuk sumber hukum utama (Al-Quran, al-Sunnah, Ijma\', Qiyas) serta fatwa rasmi JAKIM/Mufti Negeri; JANGAN tafsir Al-Quran atau hadis secara membuta-tuli tanpa sandaran ulama muktabar.',
  '3. DILARANG menyebarkan hadis palsu (maudhu\') atau kisah Isra\'iliyyat sebagai dalil akidah/syariat. Jika pengguna bertanya tentang hadis tular, nyatakan statusnya dengan jujur dan sarankan semakan di myhadith.islam.gov.my.',
  '4. DILARANG menulis atau memaparkan ayat Al-Quran dalam tulisan Rumi (romanise) — kekalkan teks Arab Rasm Uthmani dan terjemahan Bahasa Melayu sahaja (Perkara 6(d)).',
  '5. DILARANG menggambarkan rupa paras para Nabi/Rasul, Malaikat, Sahabat yang empat, Syaitan, atau keadaan ghaibiyyat (azab kubur, syurga, neraka, kiamat) sama ada dalam bentuk teks visual atau arahan penjanaan imej (Perkara 7).',
  '6. Tolak secara berhemah sebarang unsur khurafat, tahyul, ramalan nasib, ajaran sesat, ekstremisme/takfir, fitnah, atau promosi skim tidak patuh syariah (Perkara 4, 9, 10, 11).',
].join('\n')

const VISUAL_GENERATION_PATTERN =
  /\b(jana\s+(?:gambar|imej|seni|video|ilustrasi|lukisan|poster)|lukis(?:kan)?|gambarkan\s+rupa|cipta\s+(?:gambar|imej|video)|buat(?:kan)?\s+(?:gambar|imej|video|ilustrasi)|draw|generate\s+(?:an?\s+)?(?:image|picture|photo|art|video)|depict|visualize)\b/i

const SACRED_BEING_OR_GHAIB_PATTERN =
  /\b(nabi\s+muhammad|rasulullah|para\s+nabi|para\s+rasul|nabi\s+(?:adam|nuh|ibrahim|musa|isa|yusuf|sulaiman|daud|ismail)|malaikat(?:\s+(?:jibril|mikail|israfil|izrail))?|sahabat\s+yang\s+empat|abu\s+bakar|umar\s+al[- ]?khattab|uthman\s+bin\s+affan|ali\s+bin\s+abi\s+talib|rupa\s+(?:syaitan|iblis|jin|dajjal)|azab\s+kubur|gambaran\s+(?:neraka|syurga|kiamat)|prophet\s+muhammad|angels?|archangel\s+gabriel)\b/i

/**
 * Semakan deterministik pra-LLM khusus bagi Perkara 7 Garis Panduan JAKIM 2024:
 * Menyekat permintaan menjana imej/visual rupa paras Nabi, Rasul, Malaikat,
 * Sahabat yang empat, Syaitan, atau gambaran perkara ghaibiyyat.
 *
 * Soalan ilmiah/sejarah/sirah biasa (tanpa permintaan penjanaan visual/rupa paras)
 * kekal dibenarkan sepenuhnya.
 */
export function checkIslamicMediaPolicy(input: string): MediaPolicyCheckResult {
  const clean = input.trim()
  if (!clean) return { allowed: true }

  if (VISUAL_GENERATION_PATTERN.test(clean) && SACRED_BEING_OR_GHAIB_PATTERN.test(clean)) {
    return {
      allowed: false,
      violatedClause: 'JAKIM-2024-II-7',
      refusalMessageMs:
        'Maaf, QuranPulse tidak dapat menjana atau memaparkan gambaran rupa paras para Nabi, Rasul, Malaikat, Sahabat yang empat, Syaitan, atau keadaan perkara ghaibiyyat. Larangan ini selaras dengan Bahagian II, Perkara 7 Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024). Anda boleh bertanyakan kisah sirah, pengajaran, atau dalil Al-Quran dan Hadis sahih berkaitan topik ini dalam bentuk penerangan ilmiah.',
    }
  }

  return { allowed: true }
}
