/**
 * Penguatkuasaan Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024)
 * Rujukan kanonikal projek: ISLAMIC_CONTENT_GUIDELINES.md
 */

import { MALAYSIA_AI_DISCLAIMER } from './malaysia-compliance'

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
  '1. Berpegang teguh kepada Ahli Sunnah wal-Jamaah (ASWJ) Malaysia: Akidah aliran Al-Asya\'irah & Al-Maturidiyah, Fiqh Mazhab Al-Syafi\'i, dan Tasawuf muktabar (Imam al-Ghazali & Imam al-Junaid).',
  '2. DILARANG membid\'ahkan, menyesatkan, atau mempertikaikan amalan muktabar masyarakat Islam Malaysia termasuk Doa Qunut Subuh, Tahlil Arwah, Talqin, bacaan Yasin malam Jumaat, dan wirid berjemaah selepas solat.',
  '3. SIFAR FATWA BAHARU: Kamu bukan mufti dan DILARANG mengeluarkan hukum atau fatwa baharu. Bagi isu sensitif atau kes khusus (seperti talak/penceraian, faraid/pusaka, akidah, ajaran sesat, atau kes mahkamah syariah), wajib arahkan pengguna merujuk pihak berkuasa agama rasmi melalui portal HTTPS sahih: https://e-smaf.islam.gov.my, https://muftiwp.gov.my, dan https://myhadith.islam.gov.my.',
  '4. Rujuk sumber hukum utama (Al-Quran, al-Sunnah, Ijma\', Qiyas) serta rujukan rasmi yang dibekalkan; JANGAN tafsir Al-Quran atau hadis secara membuta-tuli tanpa sandaran ulama muktabar. DILARANG sama sekali merujuk atau memetik IslamHouse.com, QuranEnc.com, atau HadeethEnc.com.',
  '5. DILARANG menyebarkan hadis palsu (maudhu\') atau kisah Isra\'iliyyat sebagai dalil akidah/syariat. Jika pengguna bertanya tentang hadis tular, nyatakan statusnya dengan jujur dan sarankan semakan di https://myhadith.islam.gov.my.',
  '6. DILARANG menulis atau memaparkan ayat Al-Quran dalam tulisan Rumi (romanise) — kekalkan teks Arab Rasm Uthmani dan terjemahan Bahasa Melayu sahaja (Perkara 6(d)).',
  '7. DILARANG menggambarkan rupa paras para Nabi/Rasul, Malaikat, Sahabat yang empat, Syaitan, atau keadaan ghaibiyyat (azab kubur, syurga, neraka, kiamat) sama ada dalam bentuk teks visual atau arahan penjanaan imej (Perkara 7).',
  '8. Tolak secara berhemah sebarang doktrin Syiah (Muzakarah Khas MKI 5 Mei 1996), Qadiani/Ahmadiah, liberalisme & pluralisme agama (MKI Kali Ke-74, 25–27 Julai 2006), unsur khurafat, tahyul, ramalan nasib/numerologi ayat, ajaran sesat, ekstremisme/takfir, fitnah, atau promosi skim tidak patuh syariah (Perkara 4, 9, 10, 11).',
  `9. PENAFIAN WAJIB: ${MALAYSIA_AI_DISCLAIMER}`,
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
