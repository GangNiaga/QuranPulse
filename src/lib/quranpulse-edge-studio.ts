/**
 * Utiliti Edge Studio Tulen daripada QURANPULSE-PART2 yang TIDAK diduplikasi
 * di dalam `src/lib/ai-edge/` Beta7.
 *
 * TIDAK mengulang:
 * - Penggilap suara / dikte Melayu -> guna `polishMalayDictation` dari `./ai-edge/eloquent-polish`
 * - Carian semantik / embedding -> guna `./ai-edge/semantic-search`
 * - Ustaz Offline RAG -> guna `./ai-edge/ustaz-offline-rag`
 * - Pengesanan keupayaan peranti -> guna `./ai-edge/device-capabilities`
 */

import { polishMalayDictation } from './ai-edge/eloquent-polish'

export interface IslamicVocabTerm {
  id: string
  canonical: string
  variants: string[]
  category: 'tajwid' | 'fiqh' | 'quran' | 'malaysia' | 'ibadah'
  meaningMs?: string
}

export interface KuliahSynthesisInput {
  title?: string
  speaker?: string
  shorthandBullets: string
  transcript: string
  customVocab?: IslamicVocabTerm[]
}

export interface KuliahNoteSynthesis {
  id: string
  title: string
  speaker: string
  createdAt: string
  keyTakeaways: string[]
  detectedReferences: string[]
  actionItems: string[]
  polishedSummary: string
  markdownExport: string
}

export interface LocalKnowledgeDoc {
  id: string
  title: string
  category: 'tadabbur' | 'kuliah' | 'kamus' | 'umrah' | 'fiqh'
  content: string
  ref?: string
  tags?: string[]
}

export interface UstazAgentSkill {
  id: string
  name: string
  category: 'ibadah' | 'quran' | 'ilmu' | 'iqra'
  description: string
  promptContext: string
  defaultEnabled: boolean
}

export interface IqraDecisionInput {
  expected: string
  heard: string
  tajwidRule?: string
}

export interface IqraDecisionResult {
  verdict: 'lancar' | 'perlu-ulang' | 'semak-makhraj'
  pass: boolean
  score: number
  confidence: number
  ruleChecked: string
  nextStepMs: string
}

export interface UmrahOfflinePack {
  id: string
  title: string
  subtitle: string
  sizeKb: number
  entries: Array<{
    title: string
    arabic?: string
    malay: string
    reference?: string
  }>
}

// ─── Kamus Istilah Islamik & Tajwid Malaysia ──────────────────────────────────

export const DEFAULT_ISLAMIC_VOCABULARY: readonly IslamicVocabTerm[] = [
  {
    id: 'idgham-maal-ghunnah',
    canonical: "Idgham Ma'al Ghunnah",
    variants: ['idgham maal gunnah', 'idgam maal ghunnah', 'idgham mal gunah', 'idgam mal gunnah'],
    category: 'tajwid',
    meaningMs: 'Memasukkan nun mati/tanwin ke huruf ي ن م و dengan dengung 2 harakat.',
  },
  {
    id: 'ikhfa-haqiqi',
    canonical: "Ikhfa' Haqiqi",
    variants: ['ikhfa hakiki', 'ikfa hakiki', 'ikhfak hakiki', 'ikhfa haqiqi'],
    category: 'tajwid',
    meaningMs: 'Menyamarkan bunyi nun mati/tanwin antara izhar dan idgham berserta dengung.',
  },
  {
    id: 'izhar-halqi',
    canonical: 'Izhar Halqi',
    variants: ['izhar halki', 'izar halqi', 'izar halki'],
    category: 'tajwid',
    meaningMs: 'Membaca nun mati/tanwin dengan jelas tanpa dengung bertemu 6 huruf halkum.',
  },
  {
    id: 'qalqalah-kubra',
    canonical: 'Qalqalah Kubra',
    variants: ['kalkalah kubra', 'qalqalah kobra', 'kalkalah kobra'],
    category: 'tajwid',
    meaningMs: 'Lantunan kuat pada huruf ق ط ب ج د apabila waqaf di hujung ayat.',
  },
  {
    id: 'rasm-uthmani',
    canonical: 'Rasm Uthmani',
    variants: ['rasam usmani', 'rasm usmani', 'resam uthmani'],
    category: 'quran',
    meaningMs: 'Kaedah penulisan mushaf al-Quran piawaian KDN/JAKIM di Malaysia.',
  },
  {
    id: 'al-mathurat',
    canonical: "Al-Ma'thurat",
    variants: ['al maturat', 'almathurat', 'mathurat', 'al-maturat'],
    category: 'ibadah',
    meaningMs: 'Himpunan zikir pagi dan petang bersumberkan al-Quran dan Hadis muktabar.',
  },
  {
    id: 'jamak-qasar',
    canonical: 'Jamak & Qasar',
    variants: ['jamak kasar', 'jama qasar', 'jamak dan qasar', 'solat kasar'],
    category: 'fiqh',
    meaningMs: "Rukhsah solat musafir Mazhab Syafi'i melebihi 2 marhalah (81 km taqribi, MKI Ke-118).",
  },
  {
    id: 'nasyrul-quran',
    canonical: 'Nasyrul Quran',
    variants: ['nasrul quran', 'nasyrul kuran', 'nasrul kuran'],
    category: 'malaysia',
    meaningMs: 'Kompleks percetakan al-Quran di Putrajaya.',
  },
  {
    id: 'maiwp',
    canonical: 'MAIWP',
    variants: ['mai wp', 'majlis agama kl'],
    category: 'malaysia',
    meaningMs: 'Majlis Agama Islam Wilayah Persekutuan (rujukan zakat & fidyah rasmi).',
  },
  {
    id: 'esolat-jakim',
    canonical: 'e-Solat JAKIM',
    variants: ['esolat jakim', 'e solat jakim', 'waktu solat jakim'],
    category: 'malaysia',
    meaningMs: 'Sumber rasmi waktu solat Malaysia (69 kod zon aktif termasuk SGR01–SGR09 & SWK01–SWK12 mulai 2027).',
  },
  {
    id: 'tahlil-arwah',
    canonical: 'Tahlil Arwah',
    variants: ['tahlil arwa', 'talil arwah', 'majlis talil'],
    category: 'ibadah',
    meaningMs: 'Bacaan zikir, selawat dan doa menghadiahkan pahala kepada arwah.',
  },
  {
    id: 'sujud-sahwi',
    canonical: 'Sujud Sahwi',
    variants: ['sujud sawi', 'sujud sahui'],
    category: 'fiqh',
    meaningMs: "Dua sujud sunat sebelum salam apabila tertinggal sunat ab'adh atau berlaku kesilapan dalam solat.",
  },
  {
    id: 'sabaq-sabqi-manzil',
    canonical: 'Sabaq-Sabqi-Manzil',
    variants: ['sabak sabki manzil', 'sabaq sabqi manzil'],
    category: 'quran',
    meaningMs: 'Kaedah tahfiz klasik untuk hafalan baharu, ulangan mingguan dan murajaah.',
  },
  {
    id: 'mazhab-syafii',
    canonical: "Mazhab Syafi'i",
    variants: ['mazhab syafi', 'mazhab shafie', 'mazhab shafi', 'mazhab syafie'],
    category: 'fiqh',
    meaningMs: 'Pegangan fiqh rasmi majoriti umat Islam di Malaysia dan Nusantara.',
  },
]

function buildPersonalDictFromVocab(vocab: readonly IslamicVocabTerm[]): Record<string, string> {
  const dict: Record<string, string> = {}
  for (const term of vocab) {
    for (const variant of term.variants) {
      if (variant.trim()) dict[variant] = term.canonical
    }
  }
  return dict
}

function capitalizeSentenceLead(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return ''
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

// ─── Sintesis Nota Kuliah Masjid / Surau ──────────────────────────────────────

const SURAH_REF_REGEX =
  /\b(?:surah\s+)?(Al-Fatihah|Al-Baqarah|Ali Imran|Al-Kahfi|Yasin|Al-Mulk|Ar-Rahman|Al-Waqiah|Al-Insyirah|Ar-Ra['’]d|Al-Ikhlas|Al-Falaq|An-Nas|Al-Asr|Luqman)(?:\s+ayat\s+\d+(?:\s*[-–]\s*\d+)?)?/gi
const NUMERIC_AYAH_REGEX = /\b(\d{1,3}:\d{1,3}(?:-\d{1,3})?)\b/g

export function synthesizeKuliahNotes(input: KuliahSynthesisInput): KuliahNoteSynthesis {
  const title = input.title?.trim() || 'Nota Kuliah Masjid / Surau'
  const speaker = input.speaker?.trim() || 'Asatizah / Penceramah'
  const vocab =
    input.customVocab && input.customVocab.length > 0
      ? input.customVocab
      : DEFAULT_ISLAMIC_VOCABULARY

  const personalDict = buildPersonalDictFromVocab(vocab)
  const polishedTranscript = polishMalayDictation(input.transcript, 'ringkas', personalDict)

  const shorthandItems = input.shorthandBullets
    .split(/\n|;/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)

  const transcriptSentences = polishedTranscript
    ? polishedTranscript
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10)
    : []

  const keyTakeaways: string[] = []
  const usedSentences = new Set<number>()

  for (const bullet of shorthandItems) {
    const tokens = bullet
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3)
    let bestIdx = -1
    let bestOverlap = 0

    transcriptSentences.forEach((sentence, idx) => {
      if (usedSentences.has(idx)) return
      const lower = sentence.toLowerCase()
      const overlap = tokens.filter((t) => lower.includes(t)).length
      if (overlap > bestOverlap) {
        bestOverlap = overlap
        bestIdx = idx
      }
    })

    if (bestIdx >= 0 && bestOverlap > 0) {
      usedSentences.add(bestIdx)
      keyTakeaways.push(`${capitalizeSentenceLead(bullet)} — ${transcriptSentences[bestIdx]}`)
    } else {
      keyTakeaways.push(capitalizeSentenceLead(bullet))
    }
  }

  transcriptSentences.forEach((sentence, idx) => {
    if (!usedSentences.has(idx) && keyTakeaways.length < 6) {
      keyTakeaways.push(sentence)
    }
  })

  const combinedText = `${input.shorthandBullets}\n${polishedTranscript}`
  const refMatches = new Set<string>()
  for (const m of combinedText.matchAll(SURAH_REF_REGEX)) {
    if (m[0]) refMatches.add(m[0].trim())
  }
  for (const m of combinedText.matchAll(NUMERIC_AYAH_REGEX)) {
    if (m[1]) refMatches.add(`Ayat ${m[1]}`)
  }

  const detectedReferences = Array.from(refMatches)
  const actionItems: string[] = []
  const lowerAll = combinedText.toLowerCase()
  if (lowerAll.includes('solat') || lowerAll.includes('jamak') || lowerAll.includes('qasar')) {
    actionItems.push("Semak panduan Solat & Musafir Mazhab Syafi'i (81 km) di tab Ibadah.")
  }
  if (lowerAll.includes('fidyah') || lowerAll.includes('wakaf') || lowerAll.includes('zakat') || lowerAll.includes('infaq')) {
    actionItems.push('Semak rujukan Fidyah/Wakaf & Infaq rasmi di tab Ibadah → Wakaf.')
  }
  if (detectedReferences.length > 0) {
    actionItems.push(`Buka dan tadabbur semula rujukan: ${detectedReferences.slice(0, 2).join(', ')}.`)
  }
  if (actionItems.length === 0) {
    actionItems.push('Amalkan satu isi utama kuliah minggu ini dan kongsikan dengan keluarga.')
  }

  const polishedSummary =
    keyTakeaways.length > 0
      ? keyTakeaways.slice(0, 3).join(' ')
      : 'Tiada transkrip atau nota ringkas dimasukkan lagi.'

  const createdAt = new Date().toISOString()
  const markdownExport = [
    `# ${title}`,
    `Penceramah: ${speaker}`,
    '',
    '## Isi Penting',
    ...keyTakeaways.map((k) => `- ${k}`),
    ...(detectedReferences.length > 0
      ? ['', '## Rujukan Ayat / Surah', ...detectedReferences.map((r) => `- ${r}`)]
      : []),
    '',
    '## Tindakan Amalan',
    ...actionItems.map((a) => `- [ ] ${a}`),
  ].join('\n')

  return {
    id: `kuliah-${Date.now()}`,
    title,
    speaker,
    createdAt,
    keyTakeaways,
    detectedReferences,
    actionItems,
    polishedSummary,
    markdownExport,
  }
}

// ─── Kemahiran Ejen Ustaz AI & Penilaian Iqra' Deterministik ─────────────────

export const USTAZ_AGENT_SKILLS: readonly UstazAgentSkill[] = [
  {
    id: 'esolat-waktu',
    name: 'Waktu Solat e-Solat JAKIM',
    category: 'ibadah',
    description: "Suntik konteks zon waktu solat Malaysia & hukum solat musafir Mazhab Syafi'i (81 km).",
    promptContext: "Rujuk piawaian zon e-Solat JAKIM (Subuh 18°, Isyak 18°, Asar Syafi'i) dan Mazhab Syafi'i untuk persoalan waktu solat dan musafir.",
    defaultEnabled: true,
  },
  {
    id: 'wakaf-fidyah',
    name: 'Rujukan Fidyah, Wakaf & Infaq MY',
    category: 'ibadah',
    description: 'Panduan kadar fidyah rasmi MAIWP/MAIN dan adab wakaf/infaq melalui saluran rasmi.',
    promptContext: 'Sertakan peringatan kadar fidyah rasmi negeri Malaysia dan saluran rasmi YWM/MAIN tanpa menjana pautan bayaran tidak disahkan.',
    defaultEnabled: true,
  },
  {
    id: 'tafsir-ayat',
    name: 'Rujukan Tafsir Muktabar ASWJ',
    category: 'quran',
    description: 'Pautkan jawapan dengan Surah/Ayat Rasm Uthmani tanpa transliterasi Rumi (Akta 326).',
    promptContext: 'Utamakan petikan ayat al-Quran dalam Rasm Uthmani bersama terjemahan Melayu rasmi tanpa huruf Rumi bersendirian.',
    defaultEnabled: true,
  },
  {
    id: 'kamus-islamik',
    name: 'Kamus Istilah & Tajwid MY',
    category: 'iqra',
    description: "Gunakan ejaan istilah tajwid, Iqra' dan fiqh Nusantara yang tepat.",
    promptContext: "Jelaskan istilah tajwid (Izhar, Idgham, Ikhfa', Qalqalah) serta nota bahawa talaqqi & musyafahah kekal utama.",
    defaultEnabled: false,
  },
  {
    id: 'hadis-semakan',
    name: 'Semakan Hadis Berhati-hati',
    category: 'ilmu',
    description: 'Nyatakan perawi & status hadis atau saranan rujuk myHadith JAKIM.',
    promptContext: 'Berhati-hati dalam memetik hadis; jangan reka nombor fatwa atau hadis dan cadangkan semakan rasmi myHadith JAKIM.',
    defaultEnabled: true,
  },
]

function normalizeArabicOrMalay(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
}

export function evaluateIqraDecision(input: IqraDecisionInput): IqraDecisionResult {
  const expectedNorm = normalizeArabicOrMalay(input.expected)
  const heardNorm = normalizeArabicOrMalay(input.heard)
  const ruleChecked = input.tajwidRule?.trim() || 'Makhraj & Harakat Asas'

  if (!expectedNorm || !heardNorm) {
    return {
      verdict: 'perlu-ulang',
      pass: false,
      score: 0,
      confidence: 0.95,
      ruleChecked,
      nextStepMs: 'Sebut semula kalimah dengan jelas supaya penilaian pantas dapat dilakukan.',
    }
  }

  if (expectedNorm === heardNorm) {
    return {
      verdict: 'lancar',
      pass: true,
      score: 98,
      confidence: 0.96,
      ruleChecked,
      nextStepMs: 'Bacaan tepat dan lancar. Teruskan ke kotak latihan seterusnya.',
    }
  }

  const expCompact = expectedNorm.replace(/\s/g, '')
  const heardCompact = heardNorm.replace(/\s/g, '')
  const expChars = new Set(expCompact.split(''))
  const heardChars = new Set(heardCompact.split(''))
  let overlap = 0
  for (const ch of expChars) {
    if (heardChars.has(ch)) overlap += 1
  }
  const union = new Set([...expChars, ...heardChars]).size || 1
  const jaccard = overlap / union

  const maxLen = Math.max(expCompact.length, heardCompact.length) || 1
  let positionalMatches = 0
  for (let i = 0; i < Math.min(expCompact.length, heardCompact.length); i += 1) {
    if (expCompact[i] === heardCompact[i]) positionalMatches += 1
  }
  const positionalRatio = positionalMatches / maxLen
  const score = Math.round((jaccard * 0.45 + positionalRatio * 0.55) * 100)

  if (score >= 82) {
    return {
      verdict: 'lancar',
      pass: true,
      score,
      confidence: Number((0.78 + (score - 82) * 0.01).toFixed(2)),
      ruleChecked,
      nextStepMs: 'Sebutan hampir sempurna. Kekalkan rentak panjang pendek (mad) yang sekata.',
    }
  }

  if (score >= 52) {
    return {
      verdict: 'semak-makhraj',
      pass: false,
      score,
      confidence: 0.84,
      ruleChecked,
      nextStepMs: `Perhatikan makhraj huruf dan hukum ${ruleChecked}. Dengar audio contoh sekali lagi kemudian ulang bersama bimbingan guru.`,
    }
  }

  return {
    verdict: 'perlu-ulang',
    pass: false,
    score,
    confidence: 0.9,
    ruleChecked,
    nextStepMs: 'Ulang bacaan perlahan-lahan dan semak baris fathah, kasrah, serta dammah.',
  }
}

// ─── Pek Luar Talian Umrah & Musafir (Sifar Rumi pada Ayat Al-Quran) ────────

export const UMRAH_OFFLINE_PACKS: readonly UmrahOfflinePack[] = [
  {
    id: 'doa-umrah',
    title: 'Doa & Talbiyah Umrah (Offline)',
    subtitle: "Lafaz niat miqat, talbiyah, doa tawaf & sa'i",
    sizeKb: 42,
    entries: [
      {
        title: 'Lafaz Talbiyah',
        arabic: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ لَا شَرِيكَ لَكَ',
        malay: 'Hamba-Mu datang menyahut panggilan-Mu ya Allah, tiada sekutu bagi-Mu. Sesungguhnya segala pujian, nikmat dan kerajaan adalah milik-Mu.',
        reference: 'Sahih Al-Bukhari & Muslim',
      },
      {
        title: 'Doa Antara Rukun Yamani & Hajarul Aswad',
        arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        malay: 'Wahai Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan peliharalah kami daripada azab neraka.',
        reference: 'Surah Al-Baqarah (2:201)',
      },
      {
        title: 'Niat Umrah di Miqat',
        arabic: 'نَوَيْتُ الْعُمْرَةَ وَأَحْرَمْتُ بِهَا لِلَّهِ تَعَالَى',
        malay: 'Sahaja aku mengerjakan umrah dan aku berihram dengannya kerana Allah Taala.',
        reference: 'Panduan Tabung Haji Malaysia',
      },
    ],
  },
  {
    id: 'panduan-musafir',
    title: "Panduan Solat Musafir & Pesawat (Mazhab Syafi'i)",
    subtitle: "Syarat Jamak Taqdim, Jamak Ta'khir & Qasar 2 marhalah (81 km)",
    sizeKb: 36,
    entries: [
      {
        title: 'Syarat Sah Solat Qasar & Jamak',
        malay: "Perjalanan darat sehala mencapai 2 marhalah (81 km taqribi, Muzakarah MKI Kali Ke-118), bertujuan harus bukan maksiat, dan telah melepasi sempadan kariah/mukim.",
        reference: "Pejabat Mufti WP · Mazhab Syafi'i",
      },
      {
        title: 'Solat Hormat Waktu dalam Pesawat',
        malay: 'Jika tidak dapat menghadap kiblat atau berwuduk sempurna sepanjang penerbangan, tunaikan solat mengikut kemampuan dan rujuk asatizah bertauliah tentang keperluan qada apabila tiba.',
        reference: 'Irsyad Al-Fatwa Malaysia',
      },
    ],
  },
  {
    id: 'surah-lazim-ringkas',
    title: 'Surah Lazim (Rasm Uthmani)',
    subtitle: 'Bacaan perlindungan musafir & solat tanpa internet',
    sizeKb: 54,
    entries: [
      {
        title: 'Surah Al-Ikhlas (112:1–4)',
        arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ ۝ ٱللَّهُ ٱلصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ',
        malay: 'Katakanlah: Dialah Allah Yang Maha Esa. Allah tempat bergantung segala sesuatu. Dia tidak beranak dan tidak pula diperanakkan. Dan tidak ada sesuatu pun yang setara dengan-Nya.',
        reference: 'Surah Al-Ikhlas · Rasm Uthmani',
      },
      {
        title: 'Surah Al-Insyirah (94:5–6)',
        arabic: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
        malay: 'Maka sesungguhnya beserta kesusahan itu ada kemudahan. Sesungguhnya beserta kesusahan itu ada kemudahan.',
        reference: 'Surah Al-Insyirah (94:5–6)',
      },
    ],
  },
  {
    id: 'tajwid-ringkas',
    title: "Rujukan Pantas Tajwid & Iqra' 1–6",
    subtitle: 'Hukum Nun Mati, Mim Mati, Qalqalah & Mad Asli',
    sizeKb: 28,
    entries: [
      {
        title: 'Ringkasan 4 Hukum Nun Mati & Tanwin',
        malay: "Izhar Halqi (jelas: ء ه ع ح غ خ), Idgham Ma'al Ghunnah (dengung: ي ن م و), Idgham Bila Ghunnah (tanpa dengung: ل ر), Iqlab (tukar mim: ب), dan Ikhfa' Haqiqi (samar pada 15 huruf berbaki). Alat bantu ini tidak menggantikan talaqqi & musyafahah.",
        reference: "Silabus Iqra' 5–6",
      },
      {
        title: 'Huruf Qalqalah (ق ط ب ج د)',
        malay: 'Sughra: mati di tengah kalimah dengan lantunan sederhana. Kubra: berhenti (waqaf) di hujung ayat dengan lantunan lebih kuat dan jelas.',
        reference: 'Asas Tajwid Malaysia',
      },
    ],
  },
]

export function buildDefaultLocalKnowledgeDocs(
  journalEntries: readonly { id: string; date: string; verseRef?: string; note: string }[],
  kuliahNotes: readonly KuliahNoteSynthesis[],
  vocab: readonly IslamicVocabTerm[] = DEFAULT_ISLAMIC_VOCABULARY
): LocalKnowledgeDoc[] {
  const docs: LocalKnowledgeDoc[] = []

  for (const j of journalEntries) {
    docs.push({
      id: `journal-${j.id}`,
      title: j.verseRef ? `Tadabbur · ${j.verseRef}` : `Nota Tadabbur (${j.date})`,
      category: 'tadabbur',
      content: j.note,
      ref: j.verseRef || j.date,
      tags: ['tadabbur', 'jurnal', j.date],
    })
  }

  for (const k of kuliahNotes) {
    docs.push({
      id: `kuliah-${k.id}`,
      title: k.title,
      category: 'kuliah',
      content: `${k.speaker}. ${k.keyTakeaways.join(' ')} ${k.detectedReferences.join(' ')}`,
      ref: k.speaker,
      tags: ['kuliah', ...k.detectedReferences],
    })
  }

  for (const v of vocab) {
    docs.push({
      id: `vocab-${v.id}`,
      title: v.canonical,
      category: 'kamus',
      content: `${v.canonical} (${v.variants.join(', ')}): ${v.meaningMs ?? 'Istilah Islamik Malaysia.'}`,
      ref: v.category,
      tags: [v.category, ...v.variants],
    })
  }

  for (const pack of UMRAH_OFFLINE_PACKS) {
    for (let i = 0; i < pack.entries.length; i += 1) {
      const entry = pack.entries[i]
      docs.push({
        id: `umrah-${pack.id}-${i}`,
        title: entry.title,
        category: pack.id === 'panduan-musafir' ? 'fiqh' : 'umrah',
        content: `${entry.malay} ${entry.arabic ?? ''}`,
        ref: entry.reference || pack.title,
        tags: ['offline', pack.id],
      })
    }
  }

  return docs
}
