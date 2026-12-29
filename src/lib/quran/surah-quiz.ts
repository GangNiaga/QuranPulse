import { SURAH_LIST } from './data'

export interface SurahQuizQuestion {
  id: string
  surahId: number
  questionMs: string
  options: string[]
  correctIndex: number
  explanationMs: string
}

// Authentic ASWJ-compliant Malay comprehension questions for core surahs
const CURATED_SURAH_QUIZZES: Record<number, Omit<SurahQuizQuestion, 'id' | 'surahId'>[]> = {
  1: [
    {
      questionMs: 'Apakah gelaran utama bagi Surah Al-Fatihah dalam Al-Quran?',
      options: ['Ummul Kitab (Induk Al-Quran)', 'Qalbul Quran', 'Al-Munjiah', 'Al-Mufassal'],
      correctIndex: 0,
      explanationMs: 'Al-Fatihah digelar Ummul Kitab kerana merangkumi teras tauhid, ibadah dan doa hidayah.',
    },
    {
      questionMs: 'Apakah permohonan utama dalam ayat "Ihdinas-siratal mustaqim"?',
      options: [
        'Memohon kekayaan dunia',
        'Memohon petunjuk ke jalan yang lurus',
        'Memohon umur panjang',
        'Memohon kemenangan perang',
      ],
      correctIndex: 1,
      explanationMs: 'Setiap rakaat solat kita memohon hidayah ke jalan yang lurus yang diredhai Allah.',
    },
    {
      questionMs: 'Berapakah jumlah ayat dalam Surah Al-Fatihah?',
      options: ['5 ayat', '6 ayat', '7 ayat', '8 ayat'],
      correctIndex: 2,
      explanationMs: 'Surah Al-Fatihah terdiri daripada 7 ayat (Al-Sab‘ul Mathani) menurut mazhab Al-Syafi‘i termasuk Basmalah.',
    },
  ],
  18: [
    {
      questionMs: 'Bilakah waktu yang sangat digalakkan membaca Surah Al-Kahf?',
      options: ['Setiap hari Isnin', 'Hari Jumaat (malam & siang Jumaat)', 'Hari Rabu sahaja', 'Akhir bulan sahaja'],
      correctIndex: 1,
      explanationMs: 'Hadis sahih menganjurkan bacaan Surah Al-Kahf pada hari Jumaat sebagai cahaya antara dua Jumaat.',
    },
    {
      questionMs: 'Apakah kisah utama yang memberi nama kepada Surah Al-Kahf?',
      options: [
        'Kisah Ashabul Kahfi (pemuda beriman di dalam gua)',
        'Kisah Ashabul Fil',
        'Kisah Kaum Thamud',
        'Kisah Nabi Nuh',
      ],
      correctIndex: 0,
      explanationMs: 'Ashabul Kahfi ialah sekumpulan pemuda yang mempertahankan akidah tauhid lalu berlindung di gua.',
    },
    {
      questionMs: 'Berapakah ayat awal Surah Al-Kahf yang digalakkan dihafal sebagai pelindung daripada fitnah Dajjal?',
      options: ['3 ayat pertama', '5 ayat pertama', '10 ayat pertama', '20 ayat pertama'],
      correctIndex: 2,
      explanationMs: 'Riwayat Sahih Muslim menyebut kelebihan menghafal 10 ayat pertama Surah Al-Kahf.',
    },
  ],
  36: [
    {
      questionMs: 'Apakah tema utama yang ditekankan sepanjang Surah Ya-Sin?',
      options: [
        'Hukum faraid sahaja',
        'Kerasulan Nabi Muhammad SAW, kebangkitan semula & kekuasaan Allah',
        'Hukum peperangan',
        'Undang-undang jual beli',
      ],
      correctIndex: 1,
      explanationMs: 'Surah Ya-Sin mengukuhkan iman terhadap risalah kenabian, tanda kebesaran Allah dan Hari Kebangkitan.',
    },
    {
      questionMs: 'Di manakah Surah Ya-Sin diturunkan?',
      options: ['Madinah (Madaniyyah)', 'Makkah (Makkiyyah)', 'Taif', 'Tabuk'],
      correctIndex: 1,
      explanationMs: 'Surah Ya-Sin ialah surah Makkiyyah yang mengandungi 83 ayat.',
    },
    {
      questionMs: 'Apakah kalimah penciptaan Allah yang disebut di penghujung Surah Ya-Sin?',
      options: ['Kun fayakun (Jadilah, maka jadilah ia)', 'Alhamdulillah', 'Subhanallah', 'Allahu Akbar'],
      correctIndex: 0,
      explanationMs: 'Ayat 82 menegaskan keagungan kudrat Allah: apabila Dia menghendaki sesuatu, Dia hanya berfirman "Jadilah".',
    },
  ],
  67: [
    {
      questionMs: 'Apakah amalan sunnah berkaitan Surah Al-Mulk sebelum tidur?',
      options: [
        'Membacanya setiap malam kerana ia menjadi pembela daripada azab kubur',
        'Membacanya sekali setahun',
        'Membacanya ketika bermusafir sahaja',
        'Membacanya selepas Zohor sahaja',
      ],
      correctIndex: 0,
      explanationMs: 'Hadis hasan/sahih menerangkan Surah Al-Mulk (30 ayat) memberi syafaat dan pelindung daripada azab kubur.',
    },
    {
      questionMs: 'Mengapakah Allah menciptakan mati dan hidup menurut ayat ke-2 Surah Al-Mulk?',
      options: [
        'Untuk menguji siapa yang paling baik amalannya',
        'Untuk mengumpul harta sebanyak mungkin',
        'Sekadar permainan sementara',
        'Untuk menguji kekuatan fizikal sahaja',
      ],
      correctIndex: 0,
      explanationMs: 'Allah mencipta kehidupan dan kematian untuk menguji keikhlasan dan kebaikan amal hamba-Nya.',
    },
    {
      questionMs: 'Berapakah bilangan ayat dalam Surah Al-Mulk?',
      options: ['20 ayat', '25 ayat', '30 ayat', '40 ayat'],
      correctIndex: 2,
      explanationMs: 'Surah Al-Mulk merupakan surah pertama dalam Juzuk 29 dan mengandungi 30 ayat.',
    },
  ],
  103: [
    {
      questionMs: 'Apakah makhluk yang dijadikan sumpah oleh Allah pada awal Surah Al-Asr?',
      options: ['Matahari', 'Masa (Al-Asr)', 'Gunung-ganang', 'Lautan'],
      correctIndex: 1,
      explanationMs: 'Allah bersumpah dengan masa bagi mengingatkan betapa berharganya waktu dalam kehidupan manusia.',
    },
    {
      questionMs: 'Siapakah golongan yang TIDAK berada dalam kerugian menurut Surah Al-Asr?',
      options: [
        'Orang kaya sahaja',
        'Orang beriman, beramal soleh, berpesan dengan kebenaran & kesabaran',
        'Orang yang banyak berehat',
        'Orang yang terkenal',
      ],
      correctIndex: 1,
      explanationMs: 'Imam Al-Syafi‘i menegaskan seandainya manusia menghayati Surah Al-Asr sahaja, ia sudah memadai sebagai pedoman.',
    },
    {
      questionMs: 'Berapakah bilangan ayat dalam Surah Al-Asr?',
      options: ['3 ayat', '4 ayat', '5 ayat', '6 ayat'],
      correctIndex: 0,
      explanationMs: 'Surah Al-Asr ialah surah Makkiyyah ringkas yang terdiri daripada 3 ayat penuh hikmah.',
    },
  ],
  112: [
    {
      questionMs: 'Apakah inti pati utama Surah Al-Ikhlas?',
      options: [
        'Kisah umat terdahulu',
        'Kemurnian Tauhid dan keesaan Allah SWT',
        'Hukum zakat dan puasa',
        'Kisah hijrah ke Madinah',
      ],
      correctIndex: 1,
      explanationMs: 'Surah Al-Ikhlas menyucikan sifat Allah daripada sebarang sekutu, anak, dan persamaan.',
    },
    {
      questionMs: 'Apakah maksud sifat Allah "As-Samad" dalam Surah Al-Ikhlas?',
      options: [
        'Tempat bergantung sekalian makhluk bagi segala hajat',
        'Yang Maha Cepat',
        'Yang Maha Menguji',
        'Yang Maha Membuka',
      ],
      correctIndex: 0,
      explanationMs: 'Allah As-Samad bermaksud Dia tidak memerlukan sesiapa, sebaliknya semua makhluk bergantung kepada-Nya.',
    },
    {
      questionMs: 'Menurut hadis sahih, membaca Surah Al-Ikhlas menyamai ganjaran berapa bahagian Al-Quran?',
      options: ['Seperempat Al-Quran', 'Sepertiga Al-Quran', 'Separuh Al-Quran', 'Sepersepuluh Al-Quran'],
      correctIndex: 1,
      explanationMs: 'Nabi SAW bersabda Surah Al-Ikhlas menyamai sepertiga Al-Quran dari sudut kandungan tauhidnya.',
    },
  ],
  113: [
    {
      questionMs: 'Kepada siapakah kita memohon perlindungan dalam Surah Al-Falaq?',
      options: ['Tuhan yang menguasai waktu subuh (Rabbul Falaq)', 'Malaikat penjaga', 'Para wali', 'Alam semesta'],
      correctIndex: 0,
      explanationMs: 'Surah Al-Falaq mengajar hamba memohon perlindungan hanya kepada Allah daripada kejahatan makhluk.',
    },
    {
      questionMs: 'Apakah antara kejahatan yang disebut dalam Surah Al-Falaq?',
      options: ['Kejahatan hasad dengki apabila ia berdengki', 'Kelaparan', 'Kemiskinan', 'Kesibukan kerja'],
      correctIndex: 0,
      explanationMs: 'Ayat 5 menyebut perlindungan daripada kejahatan orang yang hasad apabila ia melaksanakan kedengkiannya.',
    },
    {
      questionMs: 'Berapakah jumlah ayat dalam Surah Al-Falaq?',
      options: ['4 ayat', '5 ayat', '6 ayat', '7 ayat'],
      correctIndex: 1,
      explanationMs: 'Surah Al-Falaq mempunyai 5 ayat dan termasuk dalam surah Al-Mu‘awwidhatain bersama An-Nas.',
    },
  ],
  114: [
    {
      questionMs: 'Apakah sifat Allah yang disebut dalam tiga ayat pertama Surah An-Nas?',
      options: [
        'Tuhan manusia, Raja manusia, dan Sembahan manusia',
        'Pencipta langit sahaja',
        'Pemberi rezeki sahaja',
        'Penguasa lautan sahaja',
      ],
      correctIndex: 0,
      explanationMs: 'Surah An-Nas menegaskan rububiyyah, mulkiyyah dan uluhiyyah Allah ke atas sekalian manusia.',
    },
    {
      questionMs: 'Daripada apakah kita memohon perlindungan dalam Surah An-Nas?',
      options: [
        'Bisikan jahat (Al-Waswas Al-Khannas) ke dalam dada manusia',
        'Hujan lebat',
        'Kekurangan harta',
        'Kelewatan perjalanan',
      ],
      correctIndex: 0,
      explanationMs: 'Kita berlindung dengan Allah daripada bisikan syaitan dari kalangan jin dan manusia.',
    },
    {
      questionMs: 'Surah An-Nas ialah surah ke berapakah dalam susunan mushaf Al-Quran?',
      options: ['Surah ke-112', 'Surah ke-113', 'Surah ke-114 (terakhir)', 'Surah ke-110'],
      correctIndex: 2,
      explanationMs: 'Surah An-Nas ialah surah ke-114 yang mengakhiri susunan mushaf Al-Quran (6 ayat).',
    },
  ],
}

export const CURATED_QUIZ_SURAH_IDS = Object.keys(CURATED_SURAH_QUIZZES).map(Number)

/**
 * Generates 3–4 verified Bahasa Melayu comprehension questions for any surah (1–114).
 * Uses curated ASWJ comprehension questions where available, and factual metadata
 * from SURAH_LIST for other surahs (never fabricates unverified tafsir facts).
 */
export function getSurahMiniQuiz(surahId: number): SurahQuizQuestion[] {
  const safeId = Math.max(1, Math.min(114, Math.floor(surahId)))
  const curated = CURATED_SURAH_QUIZZES[safeId]
  if (curated && curated.length >= 3) {
    return curated.map((q, idx) => ({
      ...q,
      id: `s${safeId}-q${idx + 1}`,
      surahId: safeId,
    }))
  }

  const surah = SURAH_LIST.find((s) => s.id === safeId) ?? SURAH_LIST[0]
  const revLabel = surah.revelationType === 'Meccan' ? 'Makkiyyah' : 'Madaniyyah'
  const otherRevLabel = surah.revelationType === 'Meccan' ? 'Madaniyyah' : 'Makkiyyah'
  const juzPrimary = surah.juz[0] ?? 1
  const wrongCounts = [
    Math.max(3, surah.versesCount + 5),
    Math.max(3, surah.versesCount + 12),
    Math.max(3, surah.versesCount > 10 ? surah.versesCount - 4 : surah.versesCount + 8),
  ]
  const countOptions = [
    `${surah.versesCount} ayat`,
    `${wrongCounts[0]} ayat`,
    `${wrongCounts[1]} ayat`,
    `${wrongCounts[2]} ayat`,
  ]
  const juzOptions = [
    `Juzuk ${juzPrimary}`,
    `Juzuk ${juzPrimary === 30 ? 29 : juzPrimary + 1}`,
    `Juzuk ${juzPrimary === 1 ? 2 : juzPrimary - 1}`,
    `Juzuk ${((juzPrimary + 4) % 30) + 1}`,
  ]

  return [
    {
      id: `s${surah.id}-meta-1`,
      surahId: surah.id,
      questionMs: `Apakah kategori penurunan Surah ${surah.nameMs}?`,
      options: [revLabel, otherRevLabel, 'Tidak diketahui', 'Surah tambahan'],
      correctIndex: 0,
      explanationMs: `Surah ${surah.nameMs} dikategorikan sebagai surah ${revLabel}.`,
    },
    {
      id: `s${surah.id}-meta-2`,
      surahId: surah.id,
      questionMs: `Berapakah bilangan ayat dalam Surah ${surah.nameMs}?`,
      options: countOptions,
      correctIndex: 0,
      explanationMs: `Surah ${surah.nameMs} (Surah ke-${surah.id}) mempunyai ${surah.versesCount} ayat.`,
    },
    {
      id: `s${surah.id}-meta-3`,
      surahId: surah.id,
      questionMs: `Di dalam juzuk manakah Surah ${surah.nameMs} bermula?`,
      options: juzOptions,
      correctIndex: 0,
      explanationMs: `Surah ${surah.nameMs} terletak dalam Juzuk ${surah.juz.join(', ')}.`,
    },
  ]
}

/**
 * Picks a deterministic daily revision surah ID based on MYT date key.
 */
export function getDailyRevisionSurahId(dateKey: string): number {
  const hash = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return CURATED_QUIZ_SURAH_IDS[hash % CURATED_QUIZ_SURAH_IDS.length] ?? 1
}
