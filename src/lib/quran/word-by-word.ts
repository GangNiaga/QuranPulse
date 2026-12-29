// ─── Word-by-Word Bahasa Melayu Gloss Lookup ────────────────────────────────
// STRICT KDN Akta 326 & Muzakarah MKI Compliance:
// - NEVER emits Rumi transliteration of Arabic Quranic recitation.
// - Provides authentic Bahasa Melayu semantic glosses for verified bundled words.
// - Honestly reports unavailable state when a word is outside the offline lexicon.

export interface WordGlossResult {
  word: string
  normalized: string
  hasGloss: boolean
  glossMs: string | null
  categoryMs: string
  unavailableMessageMs: string | null
}

export const WORD_GLOSS_UNAVAILABLE_MS =
  'Data kata-demi-kata bagi perkataan ini belum tersedia secara luar talian. Rujuk terjemahan Bahasa Melayu ayat penuh di bawah.'

/**
 * Strips Quranic tashkeel/harakat & normalizes orthography for lexicon lookup.
 */
export function normalizeArabicWordForGloss(word: string): string {
  return word
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '')
    .trim()
}

interface GlossEntry {
  glossMs: string
  categoryMs: string
}

// Verified Bahasa Melayu semantic glosses (NO Rumi transliteration)
const VERIFIED_BM_LEXICON: Record<string, GlossEntry> = {
  // Al-Fatihah & Basmalah
  بسم: { glossMs: 'Dengan nama', categoryMs: 'Frasa / Kata Sendi' },
  الله: { glossMs: 'Allah (Tuhan Yang Maha Esa)', categoryMs: 'Lafzul Jalalah' },
  لله: { glossMs: 'Bagi Allah', categoryMs: 'Lafzul Jalalah' },
  بالله: { glossMs: 'Dengan / kepada Allah', categoryMs: 'Lafzul Jalalah' },
  الرحمن: { glossMs: 'Yang Maha Pemurah', categoryMs: 'Asmaul Husna' },
  الرحيم: { glossMs: 'Yang Maha Penyayang', categoryMs: 'Asmaul Husna' },
  الحمد: { glossMs: 'Segala puji', categoryMs: 'Kata Nama' },
  رب: { glossMs: 'Tuhan / Pemelihara', categoryMs: 'Kata Nama' },
  ربنا: { glossMs: 'Wahai Tuhan kami', categoryMs: 'Kata Nama + Ganti Nama' },
  ربك: { glossMs: 'Tuhanmu', categoryMs: 'Kata Nama + Ganti Nama' },
  ربهم: { glossMs: 'Tuhan mereka', categoryMs: 'Kata Nama + Ganti Nama' },
  العالمين: { glossMs: 'Sekalian alam', categoryMs: 'Kata Nama Jamak' },
  ملك: { glossMs: 'Yang Menguasai / Raja', categoryMs: 'Asmaul Husna' },
  مالك: { glossMs: 'Yang Menguasai / Pemilik', categoryMs: 'Kata Nama' },
  يوم: { glossMs: 'Hari', categoryMs: 'Kata Nama' },
  الدين: { glossMs: 'Hari Pembalasan / Agama', categoryMs: 'Kata Nama' },
  اياك: { glossMs: 'Hanya kepada Engkau', categoryMs: 'Kata Ganti Nama' },
  نعبد: { glossMs: 'Kami sembah', categoryMs: 'Kata Kerja' },
  ونستعين: { glossMs: 'Dan kami memohon pertolongan', categoryMs: 'Kata Kerja' },
  نستعين: { glossMs: 'Kami memohon pertolongan', categoryMs: 'Kata Kerja' },
  اهدنا: { glossMs: 'Tunjukilah kami', categoryMs: 'Kata Kerja Doa' },
  الصراط: { glossMs: 'Jalan', categoryMs: 'Kata Nama' },
  المستقيم: { glossMs: 'Yang lurus', categoryMs: 'Kata Sifat' },
  صراط: { glossMs: 'Jalan', categoryMs: 'Kata Nama' },
  الذين: { glossMs: 'Orang-orang yang', categoryMs: 'Kata Hubung' },
  الذي: { glossMs: 'Yang (tunggal)', categoryMs: 'Kata Hubung' },
  انعمت: { glossMs: 'Engkau telah kurniakan nikmat', categoryMs: 'Kata Kerja' },
  عليهم: { glossMs: 'Ke atas mereka', categoryMs: 'Kata Sendi + Ganti Nama' },
  غير: { glossMs: 'Bukan (jalan)', categoryMs: 'Kata Nafi / Pengecualian' },
  المغضوب: { glossMs: 'Yang dimurkai', categoryMs: 'Kata Sifat' },
  ولا: { glossMs: 'Dan bukan / dan jangan', categoryMs: 'Kata Hubung + Nafi' },
  الضالين: { glossMs: 'Orang-orang yang sesat', categoryMs: 'Kata Nama Jamak' },

  // Al-Ikhlas, Al-Falaq, An-Nas & Surah Pendek
  قل: { glossMs: 'Katakanlah', categoryMs: 'Kata Kerja Perintah' },
  هو: { glossMs: 'Dia (Allah)', categoryMs: 'Kata Ganti Nama' },
  احد: { glossMs: 'Yang Maha Esa / Satu', categoryMs: 'Kata Sifat' },
  الصمد: { glossMs: 'Tempat bergantung segala sesuatu', categoryMs: 'Asmaul Husna' },
  لم: { glossMs: 'Tidak (lampau)', categoryMs: 'Kata Nafi' },
  يلد: { glossMs: 'Dia beranak', categoryMs: 'Kata Kerja' },
  ولم: { glossMs: 'Dan tidak', categoryMs: 'Kata Hubung + Nafi' },
  يولد: { glossMs: 'Dia diperanakkan', categoryMs: 'Kata Kerja' },
  يكن: { glossMs: 'Ada / menjadi', categoryMs: 'Kata Kerja' },
  له: { glossMs: 'Bagi-Nya', categoryMs: 'Kata Sendi + Ganti Nama' },
  كفوا: { glossMs: 'Setara / sebanding', categoryMs: 'Kata Nama' },
  اعوذ: { glossMs: 'Aku berlindung', categoryMs: 'Kata Kerja' },
  برب: { glossMs: 'Dengan Tuhan', categoryMs: 'Kata Sendi + Kata Nama' },
  الفلق: { glossMs: 'Waktu subuh / fajar', categoryMs: 'Kata Nama' },
  من: { glossMs: 'Dari / daripada', categoryMs: 'Kata Sendi' },
  شر: { glossMs: 'Kejahatan', categoryMs: 'Kata Nama' },
  ما: { glossMs: 'Apa yang / tidak', categoryMs: 'Kata Hubung / Nafi' },
  خلق: { glossMs: 'Dia ciptakan', categoryMs: 'Kata Kerja' },
  ومن: { glossMs: 'Dan daripada', categoryMs: 'Kata Hubung + Sendi' },
  غاسق: { glossMs: 'Malam apabila gelap gelita', categoryMs: 'Kata Nama' },
  اذا: { glossMs: 'Apabila', categoryMs: 'Kata Hubung Masa' },
  وقب: { glossMs: 'Telah menyelubungi gelap', categoryMs: 'Kata Kerja' },
  النفاثات: { glossMs: 'Tukang-tukang hembus (sihir)', categoryMs: 'Kata Nama Jamak' },
  في: { glossMs: 'Di dalam / pada', categoryMs: 'Kata Sendi' },
  العقد: { glossMs: 'Simpulan-simpulan', categoryMs: 'Kata Nama Jamak' },
  حاسد: { glossMs: 'Orang yang dengki', categoryMs: 'Kata Nama' },
  حسد: { glossMs: 'Ia berdengki', categoryMs: 'Kata Kerja' },
  الناس: { glossMs: 'Sekalian manusia', categoryMs: 'Kata Nama' },
  اله: { glossMs: 'Tuhan yang disembah', categoryMs: 'Kata Nama' },
  الوسواس: { glossMs: 'Pembisik (kejahatan)', categoryMs: 'Kata Nama' },
  الخناس: { glossMs: 'Yang berundur apabila disebut nama Allah', categoryMs: 'Kata Sifat' },
  يوسوس: { glossMs: 'Yang membisikkan', categoryMs: 'Kata Kerja' },
  صدور: { glossMs: 'Dada-dada / hati', categoryMs: 'Kata Nama Jamak' },
  الجنه: { glossMs: 'Golongan jin / syurga (ikut konteks)', categoryMs: 'Kata Nama' },
  والناس: { glossMs: 'Dan manusia', categoryMs: 'Kata Hubung + Kata Nama' },

  // Al-Asr, Al-Kawthar, Ayat Kursi & Kata Umum Al-Quran
  والعصر: { glossMs: 'Demi masa', categoryMs: 'Sumpah + Kata Nama' },
  ان: { glossMs: 'Sesungguhnya / jika', categoryMs: 'Kata Penegas' },
  الانسان: { glossMs: 'Manusia', categoryMs: 'Kata Nama' },
  لفي: { glossMs: 'Benar-benar dalam', categoryMs: 'Penegas + Kata Sendi' },
  خسر: { glossMs: 'Kerugian', categoryMs: 'Kata Nama' },
  الا: { glossMs: 'Kecuali / melainkan', categoryMs: 'Kata Pengecualian' },
  امنوا: { glossMs: 'Mereka yang beriman', categoryMs: 'Kata Kerja' },
  وعملوا: { glossMs: 'Dan mereka beramal', categoryMs: 'Kata Kerja' },
  الصالحات: { glossMs: 'Amal-amal soleh', categoryMs: 'Kata Nama Jamak' },
  وتواصوا: { glossMs: 'Dan mereka saling berpesan', categoryMs: 'Kata Kerja' },
  بالحق: { glossMs: 'Dengan kebenaran', categoryMs: 'Kata Sendi + Kata Nama' },
  بالصبر: { glossMs: 'Dengan kesabaran', categoryMs: 'Kata Sendi + Kata Nama' },
  انا: { glossMs: 'Sesungguhnya Kami', categoryMs: 'Penegas + Ganti Nama' },
  اعطيناك: { glossMs: 'Kami telah mengurniakan kepadamu', categoryMs: 'Kata Kerja' },
  الكوثر: { glossMs: 'Nikmat yang melimpah (Al-Kauthar)', categoryMs: 'Kata Nama' },
  فصل: { glossMs: 'Maka dirikanlah solat', categoryMs: 'Kata Kerja Perintah' },
  لربك: { glossMs: 'Kerana Tuhanmu', categoryMs: 'Kata Sendi + Kata Nama' },
  وانحر: { glossMs: 'Dan berkorbanlah', categoryMs: 'Kata Kerja Perintah' },
  لا: { glossMs: 'Tidak / tiada / jangan', categoryMs: 'Kata Nafi' },
  الحي: { glossMs: 'Yang Maha Hidup', categoryMs: 'Asmaul Husna' },
  القيوم: { glossMs: 'Yang Maha Berdiri Sendiri (mentadbir)', categoryMs: 'Asmaul Husna' },
  السماوات: { glossMs: 'Langit-langit', categoryMs: 'Kata Nama Jamak' },
  الارض: { glossMs: 'Bumi', categoryMs: 'Kata Nama' },
  والارض: { glossMs: 'Dan bumi', categoryMs: 'Kata Hubung + Kata Nama' },
  الكتاب: { glossMs: 'Kitab (Al-Quran)', categoryMs: 'Kata Nama' },
  هدي: { glossMs: 'Petunjuk', categoryMs: 'Kata Nama' },
  للمتقين: { glossMs: 'Bagi orang-orang yang bertakwa', categoryMs: 'Kata Nama Jamak' },
  الصلاه: { glossMs: 'Solat', categoryMs: 'Kata Nama' },
  الزكاه: { glossMs: 'Zakat', categoryMs: 'Kata Nama' },
  النار: { glossMs: 'Api neraka', categoryMs: 'Kata Nama' },
  نور: { glossMs: 'Cahaya', categoryMs: 'Kata Nama' },
  رحمه: { glossMs: 'Rahmat / kasih sayang', categoryMs: 'Kata Nama' },
  علي: { glossMs: 'Ke atas / terhadap', categoryMs: 'Kata Sendi' },
  الي: { glossMs: 'Kepada / menuju', categoryMs: 'Kata Sendi' },
  عن: { glossMs: 'Dari / mengenai', categoryMs: 'Kata Sendi' },
  عند: { glossMs: 'Di sisi', categoryMs: 'Kata Arah' },
  مع: { glossMs: 'Bersama', categoryMs: 'Kata Sendi' },
  كل: { glossMs: 'Setiap / segala', categoryMs: 'Kata Nama' },
  شيء: { glossMs: 'Sesuatu', categoryMs: 'Kata Nama' },
  قدير: { glossMs: 'Maha Berkuasa', categoryMs: 'Asmaul Husna' },
  عليم: { glossMs: 'Maha Mengetahui', categoryMs: 'Asmaul Husna' },
  حكيم: { glossMs: 'Maha Bijaksana', categoryMs: 'Asmaul Husna' },
  غفور: { glossMs: 'Maha Pengampun', categoryMs: 'Asmaul Husna' },
  عزيز: { glossMs: 'Maha Perkasa', categoryMs: 'Asmaul Husna' },
  سميع: { glossMs: 'Maha Mendengar', categoryMs: 'Asmaul Husna' },
  بصير: { glossMs: 'Maha Melihat', categoryMs: 'Asmaul Husna' },
  عظيم: { glossMs: 'Maha Agung', categoryMs: 'Asmaul Husna' },
  رسول: { glossMs: 'Rasul / Utusan', categoryMs: 'Kata Nama' },
  النبي: { glossMs: 'Nabi', categoryMs: 'Kata Nama' },
  المؤمنين: { glossMs: 'Orang-orang yang beriman', categoryMs: 'Kata Nama Jamak' },
  الكافرين: { glossMs: 'Orang-orang yang ingkar', categoryMs: 'Kata Nama Jamak' },
  يايها: { glossMs: 'Wahai', categoryMs: 'Kata Seruan' },
  قال: { glossMs: 'Dia berkata / berfirman', categoryMs: 'Kata Kerja' },
  قالوا: { glossMs: 'Mereka berkata', categoryMs: 'Kata Kerja' },
  كان: { glossMs: 'Adalah / telah menjadi', categoryMs: 'Kata Kerja' },
  والله: { glossMs: 'Dan Allah', categoryMs: 'Kata Hubung + Lafzul Jalalah' },
  سبحان: { glossMs: 'Maha Suci', categoryMs: 'Kata Tasbih' },
  تبارك: { glossMs: 'Maha Berkat / Maha Tinggi', categoryMs: 'Kata Kerja' },
  الموت: { glossMs: 'Kematian', categoryMs: 'Kata Nama' },
  الحياه: { glossMs: 'Kehidupan', categoryMs: 'Kata Nama' },
  اقرا: { glossMs: 'Bacalah', categoryMs: 'Kata Kerja Perintah' },
  باسم: { glossMs: 'Dengan nama', categoryMs: 'Kata Sendi + Kata Nama' },
  القلم: { glossMs: 'Pena / kalam', categoryMs: 'Kata Nama' },
  علم: { glossMs: 'Mengajarkan / ilmu', categoryMs: 'Kata Kerja / Nama' },
  ليله: { glossMs: 'Malam', categoryMs: 'Kata Nama' },
  القدر: { glossMs: 'Kemuliaan (Al-Qadr)', categoryMs: 'Kata Nama' },
  سلام: { glossMs: 'Sejahtera / keamanan', categoryMs: 'Kata Nama' },
  الفجر: { glossMs: 'Waktu fajar', categoryMs: 'Kata Nama' },
  يس: { glossMs: 'Ya Sin (Huruf Muqatta‘ah — hanya Allah Maha Mengetahui maksudnya)', categoryMs: 'Huruf Muqatta‘ah' },
  والقران: { glossMs: 'Demi Al-Quran', categoryMs: 'Sumpah + Kata Nama' },
  الحكيم: { glossMs: 'Yang penuh hikmah', categoryMs: 'Kata Sifat' },
}

export function lookupMalayWordGloss(arabicWord: string): WordGlossResult {
  const cleanWord = arabicWord.trim()
  const normalized = normalizeArabicWordForGloss(cleanWord)
  const hit = normalized ? VERIFIED_BM_LEXICON[normalized] : undefined

  if (hit) {
    return {
      word: cleanWord,
      normalized,
      hasGloss: true,
      glossMs: hit.glossMs,
      categoryMs: hit.categoryMs,
      unavailableMessageMs: null,
    }
  }

  return {
    word: cleanWord,
    normalized,
    hasGloss: false,
    glossMs: null,
    categoryMs: 'Teks Rasm Uthmani (tanpa transliterasi Rumi — patuh KDN Akta 326)',
    unavailableMessageMs: WORD_GLOSS_UNAVAILABLE_MS,
  }
}

export function splitAyahWordsWithGloss(arabicText: string): WordGlossResult[] {
  return arabicText
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .map((word) => lookupMalayWordGloss(word))
}
