export type HadithStatus = 'sahih' | 'hasan' | 'dhaif' | 'maudhu'

export type TabayyunVerdict = HadithStatus | 'perlu-semakan'

export type HadithCollectionId =
  | 'all'
  | 'bukhari'
  | 'muslim'
  | 'tirmidzi'
  | 'abu-dawud'
  | 'nawawi-40'
  | 'sunnah-jumaat'

export type GovernanceVerificationStatus =
  | 'disahkan-rujukan-rasmi'
  | 'perlu-semakan-mufti'
  | 'tiada-dalam-rekod-lokal'

export interface GovernanceMetadata {
  sourceUrl: string
  authority: string
  referenceId: string
  jurisdiction: string
  verificationStatus: GovernanceVerificationStatus
  lastReviewed: string
}

export interface MyHadithEntry extends GovernanceMetadata {
  id: string
  title: string
  arabic: string
  takhrij: string
  translationMs: string
  penghayatan: string[]
  collection: string
  collectionId: Exclude<HadithCollectionId, 'all'>
  narrator: string
  status: HadithStatus
  topicTags: string[]
  myhadithRefUrl: string
}

export interface ViralTabayyunIssue extends GovernanceMetadata {
  id: string
  title: string
  viralClaimKeywords: string[]
  verdict: TabayyunVerdict
  summaryMs: string
  ulamaNote: string
  officialRefUrl: string
}

export interface HadithTypeGlossaryEntry {
  id: 'sahih' | 'hasan' | 'dhaif' | 'maudhu' | 'qudsi' | 'mursal'
  name: string
  arabicTerm: string
  shortDef: string
  rulingMs: string
  badgeStatus?: HadithStatus
}

export interface HadithStatusMeta {
  status: TabayyunVerdict
  label: string
  posterEyebrow: string
  shortDefinition: string
  badgeBgClass: string
  badgeBorderClass: string
  badgeTextClass: string
  dotClass: string
}

export interface TabayyunMatch {
  issue: ViralTabayyunIssue
  matchedKeywords: string[]
  score: number
}

export interface TabayyunCheckResult {
  query: string
  hasInput: boolean
  status: 'matched' | 'unverified-not-in-local-records' | 'empty'
  statusLabelMs: string
  matchedIssues: TabayyunMatch[]
  disclaimerMs: string
  officialLinks: {
    myhadith: string
    muftiWp: string
    esmaf: string
  }
}

export const MYHADITH_OFFICIAL_URL = 'https://myhadith.islam.gov.my/'
export const MUFTIWP_OFFICIAL_URL = 'https://muftiwp.gov.my/'
export const ESMAF_OFFICIAL_URL = 'https://e-smaf.islam.gov.my/'

export const TABAYYUN_NOT_FOUND_STATUS_MS =
  'Tiada dalam rekod kurasi tempatan — sila semak di MyHadith JAKIM / Mufti WP' as const

const GOVERNANCE_LAST_REVIEWED = '2026-12-29' as const

export const HADITH_COLLECTIONS: { id: HadithCollectionId; label: string }[] = [
  { id: 'all', label: 'Semua Koleksi' },
  { id: 'bukhari', label: 'Sahih al-Bukhari' },
  { id: 'muslim', label: 'Sahih Muslim' },
  { id: 'tirmidzi', label: 'Sunan al-Tirmidzi' },
  { id: 'abu-dawud', label: 'Sunan Abi Dawud' },
  { id: 'nawawi-40', label: 'Hadis 40 Nawawi' },
  { id: 'sunnah-jumaat', label: 'Sunnah Jumaat' },
]

const STATUS_META_MAP: Record<TabayyunVerdict, HadithStatusMeta> = {
  sahih: {
    status: 'sahih',
    label: 'Sahih',
    posterEyebrow: 'HADIS SAHIH',
    shortDefinition:
      'Hadis yang bersambung sanadnya melalui perawi adil dan kuat hafalan tanpa kecacatan tersembunyi. Ia menjadi hujah utama dalam akidah, hukum dan amalan.',
    badgeBgClass: 'bg-emerald-500/15',
    badgeBorderClass: 'border-emerald-500/40',
    badgeTextClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
  },
  hasan: {
    status: 'hasan',
    label: 'Hasan',
    posterEyebrow: 'HADIS HASAN',
    shortDefinition:
      'Hadis yang bersambung sanadnya melalui perawi adil tetapi tahap ketepatan hafalannya sedikit lebih ringan berbanding Sahih. Tetap diterima sebagai hujah syarak.',
    badgeBgClass: 'bg-sky-500/15',
    badgeBorderClass: 'border-sky-500/40',
    badgeTextClass: 'text-sky-300',
    dotClass: 'bg-sky-400',
  },
  dhaif: {
    status: 'dhaif',
    label: 'Dhaif',
    posterEyebrow: 'HADIS DHAIF',
    shortDefinition:
      'Hadis yang tidak memenuhi syarat Sahih atau Hasan sama ada kerana sanad terputus atau perawi lemah. Tidak boleh dijadikan hujah akidah atau hukum wajib/haram.',
    badgeBgClass: 'bg-amber-500/15',
    badgeBorderClass: 'border-amber-500/40',
    badgeTextClass: 'text-amber-300',
    dotClass: 'bg-amber-400',
  },
  maudhu: {
    status: 'maudhu',
    label: "Maudhu'",
    posterEyebrow: "AMARAN: HADIS MAUDHU'",
    shortDefinition:
      'Hadis palsu yang direka-reka dan disandarkan secara dusta kepada Nabi SAW. Haram diamalkan dan haram disebarkan melainkan untuk menjelaskan kepalsuannya.',
    badgeBgClass: 'bg-rose-500/15',
    badgeBorderClass: 'border-rose-500/40',
    badgeTextClass: 'text-rose-300',
    dotClass: 'bg-rose-400',
  },
  'perlu-semakan': {
    status: 'perlu-semakan',
    label: 'Perlu Semakan',
    posterEyebrow: 'SEMAKAN TABAYYUN',
    shortDefinition:
      'Petikan atau tambahan lafaz ini memerlukan penelitian ilmu hadis serta huraian mufti. Rujuk portal MyHadith JAKIM atau Pejabat Mufti WP sebelum menyebarkannya.',
    badgeBgClass: 'bg-zinc-500/15',
    badgeBorderClass: 'border-zinc-500/40',
    badgeTextClass: 'text-zinc-200',
    dotClass: 'bg-zinc-400',
  },
}

export function getHadithStatusMeta(status: HadithStatus | TabayyunVerdict): HadithStatusMeta {
  return STATUS_META_MAP[status] ?? STATUS_META_MAP['perlu-semakan']
}

type RawMyHadithEntry = Omit<MyHadithEntry, keyof GovernanceMetadata>

const RAW_MYHADITH_COLLECTION: RawMyHadithEntry[] = [
  {
    id: 'hadis-niat',
    title: 'Setiap Amalan Bergantung Kepada Niat',
    arabic:
      'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ فَهِجْرَتُهُ إِلَى اللَّهِ وَرَسُولِهِ',
    takhrij: 'Riwayat al-Bukhari (1) dan Muslim (1907) · Hadis 1 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Sesungguhnya setiap amalan itu bergantung kepada niatnya, dan sesungguhnya bagi setiap seseorang itu apa yang diniatkannya. Maka sesiapa yang hijrahnya kepada Allah dan Rasul-Nya, maka hijrahnya itu adalah kepada Allah dan Rasul-Nya.',
    penghayatan: [
      'Perbaharui niat ikhlas kerana Allah sebelum memulakan kerja harian, ibadah dan pencarian rezeki.',
      'Amalan rutin seperti bekerja untuk keluarga boleh bertukar menjadi ibadah apabila diniatkan dengan betul.',
      'Elakkan riak dan pujian manusia supaya pahala amalan tidak terhapus sia-sia.',
    ],
    collection: 'Hadis 40 Imam al-Nawawi',
    collectionId: 'nawawi-40',
    narrator: 'Umar bin al-Khattab r.a.',
    status: 'sahih',
    topicTags: ['niat', 'ikhlas', 'amalan', 'nawawi', 'hijrah'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-cinta-saudara',
    title: 'Mencintai Saudara Sebagaimana Diri Sendiri',
    arabic: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
    takhrij: 'Riwayat al-Bukhari (13) dan Muslim (45) · Hadis 13 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Tidak sempurna iman seseorang daripada kamu sehingga dia mencintai bagi saudaranya apa yang dia cintai bagi dirinya sendiri.',
    penghayatan: [
      'Gembira apabila melihat kejayaan rakan, jiran dan ahli keluarga tanpa perasaan hasad dengki.',
      'Kongsikan maklumat, peluang rezeki dan nasihat yang baik sebagaimana kita ingin orang lain memperlakukan kita.',
      'Jauhi budaya menjatuhkan orang lain di media sosial atau tempat kerja.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Anas bin Malik r.a.',
    status: 'sahih',
    topicTags: ['ukhuwah', 'iman', 'kasih sayang', 'akhlak'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-berkata-baik',
    title: 'Berkata Yang Baik atau Diam',
    arabic:
      'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
    takhrij: 'Riwayat al-Bukhari (6018) dan Muslim (47) · Hadis 15 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Sesiapa yang beriman kepada Allah dan hari akhirat, maka hendaklah dia berkata yang baik atau diam.',
    penghayatan: [
      'Tapis setiap kata-kata dan komen di grup WhatsApp atau media sosial sebelum menghantarnya.',
      'Memilih untuk diam jauh lebih selamat daripada menyebarkan gosip, fitnah atau berita belum sahih.',
      'Gunakan lisan untuk mendamaikan, menenangkan dan menyampaikan ilmu yang bermanfaat.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['lisan', 'adab', 'diam', 'media sosial', 'tabayyun'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-jangan-marah',
    title: 'Nasihat Ringkas: Jangan Marah',
    arabic: 'لَا تَغْضَبْ، فَرَدَّدَ مِرَارًا، قَالَ: لَا تَغْضَبْ',
    takhrij: 'Riwayat al-Bukhari (6116) · Hadis 16 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Seorang lelaki berkata kepada Nabi SAW: Berilah aku wasiat. Baginda bersabda: "Jangan kamu marah." Lelaki itu mengulangi permintaannya beberapa kali, dan Baginda tetap bersabda: "Jangan kamu marah."',
    penghayatan: [
      'Latih diri mengawal emosi dengan beristighfar, duduk atau mengambil wuduk ketika kemarahan memuncak.',
      'Elakkan membuat keputusan besar ketika sedang marah terhadap pasangan, anak atau rakan sekerja.',
      'Menahan marah adalah tanda kekuatan jiwa yang sebenar di sisi Islam.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['marah', 'sabar', 'emosi', 'akhlak'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-dua-nikmat',
    title: 'Dua Nikmat Yang Sering Dilalaikan Manusia',
    arabic: 'نِعْمَتَانِ مَغْبُونٌ فِيهِمَا كَثِيرٌ مِنَ النَّاسِ: الصِّحَّةُ وَالْفَرَاغُ',
    takhrij: 'Riwayat al-Bukhari (6412) · Kitab al-Riqaq',
    translationMs:
      'Dua nikmat yang ramai manusia tertipu dan rugi padanya, iaitu nikmat kesihatan dan nikmat masa lapang.',
    penghayatan: [
      'Manfaatkan waktu sihat untuk beribadah, membaca al-Quran dan berkhidmat kepada ibu bapa sebelum tiba keuzuran.',
      'Isi masa lapang harian dengan aktiviti produktif daripada membuang masa menatal skrin tanpa arah.',
      'Syukuri kesihatan tubuh dengan menjaga pemakanan, rehat dan solat tepat pada waktunya.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Abdullah bin Abbas r.a.',
    status: 'sahih',
    topicTags: ['masa', 'sihat', 'nikmat', 'syukur'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-mudahkan-jangan-sukarkan',
    title: 'Permudahkan dan Berilah Berita Gembira',
    arabic: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا',
    takhrij: 'Riwayat al-Bukhari (69) dan Muslim (1734)',
    translationMs:
      'Permudahkanlah dan janganlah kamu menyukarkan; berilah berita gembira dan janganlah kamu membuat orang menjauhkan diri.',
    penghayatan: [
      'Sampaikan dakwah dan nasihat agama dengan hikmah, lembut dan membina harapan.',
      'Permudahkan urusan orang lain di kaunter perkhidmatan, pejabat, sekolah dan komuniti.',
      'Didik anak-anak mencintai solat dan al-Quran dengan pendekatan mesra tanpa kekerasan melampau.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Anas bin Malik r.a.',
    status: 'sahih',
    topicTags: ['dakwah', 'hikmah', 'kemudahan', 'keluarga'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-pelajari-quran',
    title: 'Sebaik-baik Manusia: Mempelajari dan Mengajar al-Quran',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    takhrij: 'Riwayat al-Bukhari (5027) · Kitab Fada\'il al-Quran',
    translationMs:
      'Sebaik-baik kamu ialah orang yang mempelajari al-Quran dan mengajarkannya.',
    penghayatan: [
      'Luangkan masa walau 10 minit sehari untuk memperbetulkan tajwid dan memahami terjemahan ayat al-Quran.',
      'Ajarkan bacaan Iqra dan al-Quran kepada anak-anak di rumah sebagai saham pahala berterusan.',
      'Tidak pernah terlewat untuk mula belajar mengaji walaupun sudah dewasa atau berusia.',
    ],
    collection: 'Sahih al-Bukhari',
    collectionId: 'bukhari',
    narrator: 'Uthman bin Affan r.a.',
    status: 'sahih',
    topicTags: ['quran', 'ilmu', 'mengaji', 'iqra'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-sedekah-tidak-kurang',
    title: 'Harta Tidak Berkurang Kerana Sedekah',
    arabic:
      'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ، وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلَّا عِزًّا',
    takhrij: 'Riwayat Muslim (2588) · Kitab al-Birr wa al-Silah',
    translationMs:
      'Tidak akan berkurang harta kerana sedekah, dan tidaklah Allah menambah kepada seorang hamba yang pemaaf melainkan kemuliaan.',
    penghayatan: [
      'Lazimi sedekah subuh atau sumbangan tetap mengikut kemampuan tanpa takut kesempitan rezeki.',
      'Keberkatan harta diukur pada kecukupan dan ketenangan hidup, bukan sekadar angka semata-mata.',
      'Amalkan sikap pemaaf kerana ia meninggikan martabat seseorang di sisi Allah dan manusia.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['sedekah', 'rezeki', 'maaf', 'harta'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-menuntut-ilmu',
    title: 'Jalan Ilmu Memudahkan Jalan ke Syurga',
    arabic:
      'وَمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    takhrij: 'Riwayat Muslim (2699) · Hadis 36 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Dan sesiapa yang menempuh suatu jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju ke syurga.',
    penghayatan: [
      'Hadiri kuliah masjid, kelas talaqqi atau pengajian bertauliah secara konsisten sepanjang hayat.',
      'Gunakan teknologi untuk menyemak sumber agama yang sahih dan dipercayai.',
      'Amalkan setiap ilmu yang dipelajari supaya ia benar-benar memandu langkah ke syurga.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['ilmu', 'syurga', 'belajar', 'talaqqi'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-tiga-amalan-berterusan',
    title: 'Tiga Amalan Yang Terus Mengalir Selepas Kematian',
    arabic:
      'إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثٍ: صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ',
    takhrij: 'Riwayat Muslim (1631) · Kitab al-Wasiyyah',
    translationMs:
      'Apabila matinya seseorang manusia, maka terputuslah segala amalannya kecuali tiga perkara: sedekah jariah, ilmu yang dimanfaatkan, atau anak soleh yang mendoakannya.',
    penghayatan: [
      'Sertai wakaf atau sedekah jariah yang sah dan telus seperti wakaf masjid, telaga atau pendidikan.',
      'Titipkan doa buat kedua ibu bapa setiap kali selesai solat fardu tanpa jemu.',
      'Tinggalkan legasi ilmu, tulisan atau didikan akhlak yang terus dimanfaatkan generasi selepas kita.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['wakaf', 'sedekah jariah', 'ibu bapa', 'doa', 'anak soleh'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-allah-lihat-hati',
    title: 'Allah Melihat Hati dan Amalan Kamu',
    arabic:
      'إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ',
    takhrij: 'Riwayat Muslim (2564) · Kitab al-Birr wa al-Silah',
    translationMs:
      'Sesungguhnya Allah tidak melihat kepada rupa paras dan harta benda kamu, tetapi Dia melihat kepada hati-hati dan amalan kamu.',
    penghayatan: [
      'Fokus membersihkan hati daripada sombong, ujub dan dengki melebihi sibuk menghias penampilan luaran.',
      'Jangan memandang rendah orang lain kerana status ekonomi atau rupa fizikal mereka.',
      'Pastikan kesucian hati dizahirkan melalui amalan soleh dan akhlak mulia yang konsisten.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['hati', 'ikhlas', 'takwa', 'amalan'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-kebersihan-iman',
    title: 'Bersuci Adalah Sebahagian Daripada Iman',
    arabic: 'الطُّهُورُ شَطْرُ الإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ',
    takhrij: 'Riwayat Muslim (223) · Hadis 23 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Bersuci itu adalah sebahagian daripada iman, dan ucapan Alhamdulillah itu memenuhi timbangan amal.',
    penghayatan: [
      'Sempurnakan wuduk dan penjagaan kebersihan diri, pakaian serta tempat solat setiap hari.',
      'Gunakan lafaz sahih "Al-Tuhuru syatrul iman" (Bersuci sebahagian iman) apabila memetik hadis ini.',
      'Basahkan lidah dengan zikir Alhamdulillah sebagai tanda syukur atas nikmat yang tidak terhitung.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: "Abu Malik al-Asy'ari r.a.",
    status: 'sahih',
    topicTags: ['bersuci', 'kebersihan', 'wuduk', 'zikir', 'iman'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-puasa-enam-syawal',
    title: 'Kelebihan Puasa Enam Hari di Bulan Syawal',
    arabic:
      'مَنْ صَامَ رَمَضَانَ ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ، كَانَ كَصِيَامِ الدَّهْرِ',
    takhrij: 'Riwayat Muslim (1164) · Kitab al-Siyam',
    translationMs:
      'Sesiapa yang berpuasa pada bulan Ramadhan kemudian mengiringinya dengan enam hari daripada bulan Syawal, maka seolah-olah dia telah berpuasa sepanjang tahun.',
    penghayatan: [
      'Rancang puasa enam hari Syawal sama ada secara berturut-turut atau berselang sepanjang bulan Syawal.',
      'Selesaikan puasa qadha Ramadhan terlebih dahulu bagi yang mempunyai hutang puasa agar ganjaran lebih sempurna.',
      'Teruskan momentum disiplin ibadah Ramadhan agar tidak terhenti sejurus masuk bulan Syawal.',
    ],
    collection: 'Sahih Muslim',
    collectionId: 'muslim',
    narrator: 'Abu Ayyub al-Ansari r.a.',
    status: 'sahih',
    topicTags: ['puasa', 'syawal', 'ramadhan', 'puasa 6'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-senyum-sedekah',
    title: 'Senyuman Kepada Saudara Adalah Sedekah',
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    takhrij: 'Riwayat al-Tirmidzi (1956) · Dinilai Hasan Gharib oleh Imam al-Tirmidzi',
    translationMs:
      'Senyumanmu di hadapan wajah saudaramu adalah satu sedekah bagimu.',
    penghayatan: [
      'Mulakan pertemuan dengan ahli keluarga, jiran dan rakan sekerja dengan senyuman mesra dan salam.',
      'Amalan kebaikan dalam Islam sangat luas dan mampu dilakukan walaupun tanpa modal wang ringgit.',
      'Wajah yang manis mencairkan ketegangan dan menyuburkan kasih sayang dalam masyarakat.',
    ],
    collection: 'Sunan al-Tirmidzi',
    collectionId: 'tirmidzi',
    narrator: 'Abu Dzar al-Ghifari r.a.',
    status: 'hasan',
    topicTags: ['senyum', 'sedekah', 'akhlak', 'ukhuwah'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-satu-huruf-quran',
    title: 'Sepuluh Kebaikan Bagi Setiap Huruf al-Quran',
    arabic:
      'مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ، وَالْحَسَنَةُ بِعَشْرِ أَمْثَالِهَا',
    takhrij: 'Riwayat al-Tirmidzi (2910) · Dinilai Hasan Sahih oleh Imam al-Tirmidzi',
    translationMs:
      'Sesiapa yang membaca satu huruf daripada Kitab Allah (al-Quran), maka baginya satu kebaikan, dan satu kebaikan itu dilipatgandakan menjadi sepuluh kali ganda.',
    penghayatan: [
      'Jadikan bacaan al-Quran rutin harian walaupun sekadar satu muka surat selepas solat fardu.',
      'Jangan meremehkan bacaan pendek kerana setiap huruf diganjari sepuluh pahala kebaikan.',
      'Ajak ahli keluarga bertadarus bersama pada waktu malam atau hujung minggu.',
    ],
    collection: 'Sunan al-Tirmidzi',
    collectionId: 'tirmidzi',
    narrator: "Abdullah bin Mas'ud r.a.",
    status: 'sahih',
    topicTags: ['quran', 'pahala', 'tilawah', 'tadarus'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-akhlak-mulia',
    title: 'Mukmin Paling Sempurna Iman Ialah Terbaik Akhlaknya',
    arabic:
      'أَكْمَلُ الْمُؤْمِنِينَ إِيمَانًا أَحْسَنُهُمْ خُلُقًا، وَخِيَارُكُمْ خِيَارُكُمْ لِنِسَائِهِمْ خُلُقًا',
    takhrij: 'Riwayat al-Tirmidzi (1162) dan Abu Dawud (4682) · Dinilai Hasan Sahih',
    translationMs:
      'Orang mukmin yang paling sempurna imannya ialah yang paling baik akhlaknya, dan sebaik-baik kamu ialah yang paling baik akhlaknya terhadap isteri-isterinya.',
    penghayatan: [
      'Ukur kualiti iman melalui cara kita melayan ahli keluarga di rumah, bukan hanya di hadapan orang ramai.',
      'Santuni pasangan dengan kata-kata lembut, tanggungjawab dan saling membantu urusan rumah tangga.',
      'Tampilkan contoh akhlak Islam yang amanah dan berhemah di tempat kerja.',
    ],
    collection: 'Sunan al-Tirmidzi',
    collectionId: 'tirmidzi',
    narrator: 'Abu Hurairah r.a.',
    status: 'hasan',
    topicTags: ['akhlak', 'keluarga', 'iman', 'suami isteri'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-doa-lailatul-qadar',
    title: 'Doa Utama Malam Lailatul Qadar',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    takhrij: 'Riwayat al-Tirmidzi (3513) dan Ibnu Majah (3850) · Dinilai Hasan Sahih',
    translationMs:
      'Ya Allah, sesungguhnya Engkau Maha Pemaaf dan mencintai kemaafan, maka maafkanlah aku.',
    penghayatan: [
      'Perbanyakkan doa ringkas dan sahih ini terutamanya pada sepuluh malam terakhir Ramadhan.',
      'Memohon keampunan dan kemaafan Allah adalah nikmat terbesar yang menghapuskan dosa secara menyeluruh.',
      'Amalkan doa ini mengikut lafaz sahih yang diajarkan Nabi SAW kepada Sayidatina Aisyah r.a.',
    ],
    collection: 'Sunan al-Tirmidzi',
    collectionId: 'tirmidzi',
    narrator: 'Aisyah r.a.',
    status: 'sahih',
    topicTags: ['doa', 'lailatul qadar', 'ramadhan', 'keampunan'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-kasih-sayang',
    title: 'Orang Penyayang Dikasihi Oleh Yang Maha Penyayang',
    arabic: 'الرَّاحِمُونَ يَرْحَمُهُمُ الرَّحْمَنُ، ارْحَمُوا مَنْ فِي الأَرْضِ يَرْحَمْكُمْ مَنْ فِي السَّمَاءِ',
    takhrij: 'Riwayat Abu Dawud (4941) dan al-Tirmidzi (1924) · Hadis Sahih',
    translationMs:
      'Orang-orang yang penyayang akan dikasihi oleh Allah Yang Maha Penyayang. Kasihanilah makhluk yang ada di muka bumi, nescaya kamu akan dikasihi oleh yang di langit.',
    penghayatan: [
      'Suburkan sifat belas ihsan terhadap insan susah, warga emas, anak yatim dan juga haiwan peliharaan.',
      'Rahmat Allah sangat dekat kepada hamba yang ringan tulang membantu golongan memerlukan.',
      'Elakkan sikap kasar, membuli atau menzalimi makhluk yang lemah.',
    ],
    collection: 'Sunan Abi Dawud',
    collectionId: 'abu-dawud',
    narrator: 'Abdullah bin Amr r.a.',
    status: 'sahih',
    topicTags: ['kasih sayang', 'rahmat', 'ihsan', 'akhlak'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-zikir-syukur-solat',
    title: 'Wasiat Doa Zikir, Syukur dan Ibadah Terbaik',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ',
    takhrij: 'Riwayat Abu Dawud (1522) dan al-Nasa\'i (1303) · Hadis Sahih',
    translationMs:
      'Ya Allah, bantulah aku untuk sentiasa mengingati-Mu, mensyukuri nikmat-Mu, dan memperelokkan ibadah kepada-Mu.',
    penghayatan: [
      'Lazimi doa ringkas ini di penghujung solat fardu sebagaimana wasiat Nabi SAW kepada Mu\'adz bin Jabal r.a.',
      'Mengakui bahawa kekuatan untuk terus beribadah datang daripada pertolongan dan taufik Allah.',
      'Gabungkan tiga teras hidup mukmin: ingat Allah (zikir), syukur nikmat, dan kualiti ibadah (ihsan).',
    ],
    collection: 'Sunan Abi Dawud',
    collectionId: 'abu-dawud',
    narrator: "Mu'adz bin Jabal r.a.",
    status: 'sahih',
    topicTags: ['doa', 'solat', 'zikir', 'syukur'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-agama-nasihat',
    title: 'Agama Itu Adalah Nasihat',
    arabic:
      'الدِّينُ النَّصِيحَةُ، قُلْنَا: لِمَنْ؟ قَالَ: لِلَّهِ وَلِكِتَابِهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ الْمُسْلِمِينَ وَعَامَّتِهِمْ',
    takhrij: 'Riwayat Muslim (55) · Hadis 7 dalam Matan Arba\'in al-Nawawi',
    translationMs:
      'Agama itu adalah nasihat. Kami bertanya: Untuk siapa? Baginda bersabda: Untuk Allah, Kitab-Nya, Rasul-Nya, para pemimpin umat Islam dan masyarakat awam mereka.',
    penghayatan: [
      'Saling tegur-menegur secara beradab dan tertutup demi kebaikan bersama, bukan untuk mengaibkan.',
      'Lapangkan dada apabila menerima teguran yang benar walaupun datang daripada orang yang lebih muda.',
      'Doakan kebaikan dan petunjuk buat pemimpin serta kesejahteraan umat seluruhnya.',
    ],
    collection: 'Hadis 40 Imam al-Nawawi',
    collectionId: 'nawawi-40',
    narrator: 'Tamim al-Dari r.a.',
    status: 'sahih',
    topicTags: ['nasihat', 'nawawi', 'masyarakat', 'adab'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-tinggal-sia-sia',
    title: 'Tanda Keelokan Islam: Meninggalkan Perkara Sia-Sia',
    arabic: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ',
    takhrij: 'Riwayat al-Tirmidzi (2317) · Hadis 12 dalam Matan Arba\'in al-Nawawi (Hasan)',
    translationMs:
      'Sebahagian daripada keelokan Islam seseorang ialah dia meninggalkan perkara yang tidak berkaitan dengannya (tidak berfaedah).',
    penghayatan: [
      'Elakkan mencampuri urusan peribadi orang lain atau perdebatan kosong yang mencetuskan permusuhan.',
      'Tumpukan tenaga pada tanggungjawab keluarga, kerjaya dan peningkatan diri.',
      'Kurangkan pendedahan kepada kandungan sensasi yang melalaikan hati.',
    ],
    collection: 'Hadis 40 Imam al-Nawawi',
    collectionId: 'nawawi-40',
    narrator: 'Abu Hurairah r.a.',
    status: 'hasan',
    topicTags: ['adab', 'masa', 'nawawi', 'fokus'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-selawat-jumaat',
    title: 'Memperbanyakkan Selawat Pada Hari Jumaat',
    arabic:
      'إِنَّ مِنْ أَفْضَلِ أَيَّامِكُمْ يَوْمَ الْجُمُعَةِ، فَأَكْثِرُوا عَلَيَّ مِنَ الصَّلَاةِ فِيهِ، فَإِنَّ صَلَاتَكُمْ مَعْرُوضَةٌ عَلَيَّ',
    takhrij: 'Riwayat Abu Dawud (1047) dan al-Nasa\'i (1374) · Hadis Sahih',
    translationMs:
      'Sesungguhnya di antara hari-hari kamu yang paling utama ialah hari Jumaat. Maka perbanyakkanlah selawat ke atasku pada hari tersebut, kerana sesungguhnya selawat kamu akan dibentangkan kepadaku.',
    penghayatan: [
      'Tetapkan sasaran selawat harian terutamanya bermula malam Jumaat sehingga terbenam matahari hari Jumaat.',
      'Gunakan perjalanan ke masjid atau tempat kerja pada hari Jumaat dengan berselawat ke atas Nabi SAW.',
      'Hidupkan sunnah hari Jumaat bersama bacaan Surah al-Kahfi dan sedekah.',
    ],
    collection: 'Sunnah Hari Jumaat',
    collectionId: 'sunnah-jumaat',
    narrator: 'Aus bin Aus r.a.',
    status: 'sahih',
    topicTags: ['jumaat', 'selawat', 'sunnah jumaat', 'zikir'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-mandi-awal-jumaat',
    title: 'Sunnah Mandi dan Datang Awal ke Masjid Hari Jumaat',
    arabic:
      'مَنِ اغْتَسَلَ يَوْمَ الْجُمُعَةِ غُسْلَ الْجَنَابَةِ ثُمَّ رَاحَ، فَكَأَنَّمَا قَرَّبَ بَدَنَةً',
    takhrij: 'Riwayat al-Bukhari (881) dan Muslim (850) · Kitab al-Jumu\'ah',
    translationMs:
      'Sesiapa yang mandi pada hari Jumaat seperti mandi janabah kemudian pergi awal ke masjid, maka seolah-olah dia berkorban seekor unta.',
    penghayatan: [
      'Amalkan mandi sunat Jumaat, berpakaian bersih dan memakai wangian sebelum ke masjid.',
      'Rancang pergerakan lebih awal agar sempat solat tahiyyatul masjid dan mendengar khutbah dengan tenang.',
      'Elakkan bermain telefon atau berbual ketika khatib sedang menyampaikan khutbah.',
    ],
    collection: 'Sunnah Hari Jumaat',
    collectionId: 'sunnah-jumaat',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['jumaat', 'sunnah jumaat', 'masjid', 'khutbah'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'hadis-waktu-mustajab-jumaat',
    title: 'Waktu Mustajab Doa Pada Hari Jumaat',
    arabic:
      'فِيهِ سَاعَةٌ لَا يُوَافِقُهَا عَبْدٌ مُسْلِمٌ وَهُوَ قَائِمٌ يُصَلِّي يَسْأَلُ اللَّهَ تَعَالَى شَيْئًا إِلَّا أَعْطَاهُ إِيَّاهُ',
    takhrij: 'Riwayat al-Bukhari (935) dan Muslim (852) · Kitab al-Jumu\'ah',
    translationMs:
      'Pada hari Jumaat terdapat suatu saat yang tidaklah seorang hamba Muslim menepatinya dalam keadaan dia berdiri solat memohon sesuatu kepada Allah Taala melainkan Allah akan mengurniakan permohonannya itu.',
    penghayatan: [
      'Luangkan masa berdoa bersungguh-sungguh antara dua khutbah serta pada waktu akhir Asar sebelum Maghrib hari Jumaat.',
      'Sediakan senarai doa untuk ibu bapa, keluarga, keberkatan rezeki dan kesejahteraan umat Islam.',
      'Jangan lepaskan peluang keemasan mingguan ini dengan kesibukan duniawi semata-mata.',
    ],
    collection: 'Sunnah Hari Jumaat',
    collectionId: 'sunnah-jumaat',
    narrator: 'Abu Hurairah r.a.',
    status: 'sahih',
    topicTags: ['jumaat', 'doa', 'sunnah jumaat', 'mustajab'],
    myhadithRefUrl: MYHADITH_OFFICIAL_URL,
  },
]

type RawViralTabayyunIssue = Omit<ViralTabayyunIssue, keyof GovernanceMetadata>

const RAW_VIRAL_TABAYYUN_ISSUES: RawViralTabayyunIssue[] = [
  {
    id: 'viral-puasa-rejab',
    title: 'Kelebihan Khusus Puasa Bulan Rejab (Pahala Melampau)',
    viralClaimKeywords: [
      'puasa rejab',
      'bulan rejab',
      '1 rejab',
      'pahala rejab',
      'rejab bulan allah',
      'puasa sehari rejab',
      'puasa bulan rejab',
      'rejab',
    ],
    verdict: 'dhaif',
    summaryMs:
      'Tiada hadis sahih yang mengkhususkan fadhilat atau ganjaran luar biasa bagi puasa bulan Rejab semata-mata. Kebanyakan riwayat viral mengenai pahala khusus puasa Rejab berstatus dhaif hingga palsu.',
    ulamaNote:
      'Imam Ibn Hajar al-Asqalani dalam Tabyin al-Ajab menegaskan tiada hadis sahih khusus tentang fadhilat puasa Rejab. Namun, berpuasa sunat secara mutlak (seperti Isnin-Khamis atau Ayyamul Bidh) dalam bulan Rejab sebagai salah satu bulan haram tetap diharuskan. Rujuk penjelasan Manhal MyHadith JAKIM.',
    officialRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'viral-azan-solat-rumah',
    title: 'Kesahihan Lafaz Azan Solat di Rumah (Sollu Fi Rihalikum)',
    viralClaimKeywords: [
      'azan solat di rumah',
      'sollu fi rihalikum',
      'sollu fi buyutikum',
      'lafaz azan rumah',
      'azan di rumah',
      'tukar azan',
      'azan hujan',
    ],
    verdict: 'sahih',
    summaryMs:
      'Penambahan atau penggantian lafaz azan kepada "Sollu fi rihalikum" (Solatlah di tempat tinggal kamu) ketika hujan lebat, angin kencang, atau keuzuran syar\'ie adalah SAHIH dan thabit daripada sunnah Nabi SAW.',
    ulamaNote:
      'Diriwayatkan dalam Sahih al-Bukhari (616, 668) dan Sahih Muslim (697, 699) daripada Ibn Umar dan Ibn Abbas r.a. Ia bukan rekaan baharu tetapi rukhsah syarak dalam keadaan darurat atau cuaca buruk. Rujuk seksyen Manhal MyHadith JAKIM.',
    officialRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'viral-karim-lailatul-qadar',
    title: 'Penambahan Lafaz "Karim" dalam Doa Lailatul Qadar',
    viralClaimKeywords: [
      'karim',
      'afuwwun karim',
      'allahumma innaka afuwwun karim',
      'doa lailatul qadar',
      'lailatul qadar',
      'lailatulqadar',
      'penambahan lafaz karim',
    ],
    verdict: 'perlu-semakan',
    summaryMs:
      'Lafaz sahih doa Lailatul Qadar yang diajarkan Nabi SAW kepada Aisyah r.a. ialah "Allahumma innaka \'afuwwun tuhibbul \'afwa fa\'fu \'anni" tanpa perkataan "Karim".',
    ulamaNote:
      'Menurut kajian hadis (riwayat al-Tirmidzi 3513), penambahan lafaz "Karim" tidak thabit dalam riwayat muktabar. Namun berdoa menyebut sifat Allah "Karim" secara mutlak tidak salah asalkan tidak menyandarkannya sebagai matan hadis Nabi SAW. Afdal memadai dengan lafaz sahih. Rujuk Manhal MyHadith JAKIM.',
    officialRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'viral-tuntut-ilmu-china',
    title: 'Hadis "Tuntutlah Ilmu Walaupun Sampai ke Negeri China"',
    viralClaimKeywords: [
      'negeri china',
      'sampai ke china',
      'tuntut ilmu china',
      'tuntutlah ilmu sampai',
      'walau ke china',
      'ke negeri cina',
      'ilmu sampai china',
    ],
    verdict: 'dhaif',
    summaryMs:
      'Riwayat "Tuntutlah ilmu walaupun sampai ke negeri China" dinilai sangat lemah (dhaif jiddan) dan sebahagian ulama menilainya palsu dari sudut sanad, walaupun makna galakan menuntut ilmu itu benar.',
    ulamaNote:
      'Ulama seperti Imam al-Baihaqi menyatakan matannya masyhur tetapi sanadnya lemah; Ibn Hibban dan Ibn al-Jauzi menolaknya. Gunakan hadis sahih riwayat Muslim (2699) mengenai kelebihan menempuh jalan mencari ilmu sebagai ganti.',
    officialRefUrl: MYHADITH_OFFICIAL_URL,
  },
  {
    id: 'viral-syurga-tapak-kaki-ibu',
    title: 'Hadis "Syurga Di Bawah Tapak Kaki Ibu"',
    viralClaimKeywords: [
      'tapak kaki ibu',
      'syurga di bawah tapak kaki ibu',
      'syurga bawah kaki ibu',
      'bawah tapak kaki mak',
      'kaki ibu',
    ],
    verdict: 'dhaif',
    summaryMs:
      'Lafaz popular "Al-Jannatu tahta aqdam al-ummahat" (Syurga di bawah tapak kaki ibu) mempunyai sanad dhaif/palsu, TETAPI maksudnya disokong oleh hadis sahih lain yang semakna.',
    ulamaNote:
      'Hadis sahih yang lebih tepat ialah riwayat al-Nasa\'i (3104) daripada Mu\'awiyah bin Jahimah r.a. ketika Nabi SAW bersabda: "Lazimilah kakinya (berkhidmat kepadanya), kerana di sanalah terletaknya syurga." Rujuk Irsyad al-Hadith Pejabat Mufti WP.',
    officialRefUrl: MUFTIWP_OFFICIAL_URL,
  },
  {
    id: 'viral-kebersihan-sebahagian-iman',
    title: 'Hadis "Kebersihan Sebahagian Daripada Iman" (An-Nazafatu Minal Iman)',
    viralClaimKeywords: [
      'kebersihan sebahagian daripada iman',
      'kebersihan sebahagian iman',
      'an-nazafatu minal iman',
      'nazafatu minal iman',
      'kebersihan iman',
      'nazafah',
    ],
    verdict: 'dhaif',
    summaryMs:
      'Lafaz "An-Nazafatu minal iman" tidak thabit sebagai hadis sahih daripada Nabi SAW (dinilai dhaif sangat/bukan hadis). Lafaz sahih sebenar dalam Sahih Muslim ialah "Bersuci itu sebahagian daripada iman".',
    ulamaNote:
      'Pejabat Mufti WP menjelaskan agar masyarakat memetik hadis sahih riwayat Muslim (223): "At-Tuhuru syatrul iman" (الطهور شطر الإيمان) kerana maksud bersuci merangkumi suci zahir dan batin.',
    officialRefUrl: MUFTIWP_OFFICIAL_URL,
  },
  {
    id: 'viral-malam-jumaat-yasin',
    title: 'Kelebihan Khusus Membaca Surah Yasin Pada Malam Jumaat',
    viralClaimKeywords: [
      'malam jumaat',
      'yasin malam jumaat',
      'baca yasin malam jumaat',
      'fadhilat yasin',
      'yasin diampunkan dosa',
      'kelebihan malam jumaat',
      'sunnah malam jumaat',
    ],
    verdict: 'dhaif',
    summaryMs:
      'Riwayat yang mendakwa "sesiapa membaca Surah Yasin pada malam Jumaat akan diampunkan dosanya pada pagi hari" dinilai DHAIF dari segi sanad. Namun amalan membaca al-Quran termasuk Yasin pada malam Jumaat tetap harus tanpa menyandarkan ganjaran khusus tidak sahih.',
    ulamaNote:
      'Pejabat Mufti WP menegaskan membaca Surah Yasin pada malam Jumaat adalah amalan baik yang termasuk dalam umum galakan membaca al-Quran, dan jangan lupa sunnah sahih hari Jumaat seperti membaca Surah al-Kahfi dan memperbanyakkan selawat.',
    officialRefUrl: MUFTIWP_OFFICIAL_URL,
  },
  {
    id: 'viral-puasa-6-syawal',
    title: 'Puasa Sunat Enam Hari Bulan Syawal & Hukum Gabung Niat',
    viralClaimKeywords: [
      'puasa 6',
      'puasa enam',
      '6 syawal',
      'enam syawal',
      'puasa syawal',
      'puasa sunat 6 syawal',
      'gabung puasa qadha',
    ],
    verdict: 'sahih',
    summaryMs:
      'Kelebihan puasa sunat enam hari bulan Syawal adalah SAHIH (Riwayat Muslim 1164): sesiapa yang berpuasa Ramadhan diikuti enam hari Syawal umpama berpuasa sepanjang tahun.',
    ulamaNote:
      'Menurut panduan Pejabat Mufti WP (mazhab al-Syafi\'i), adalah lebih afdal menyempurnakan puasa qadha Ramadhan secara berasingan kemudian diikuti puasa sunat 6 Syawal bagi meraih ganjaran penuh yang sempurna.',
    officialRefUrl: MUFTIWP_OFFICIAL_URL,
  },
  {
    id: 'viral-sebar-tarikh-ramadhan',
    title: 'Mesej Viral "Sesiapa Sampaikan Berita Ramadhan Diharamkan Api Neraka"',
    viralClaimKeywords: [
      'haram api neraka',
      'diharamkan api neraka',
      'berita awal ramadhan',
      'sampaikan berita ramadhan',
      'tarikh ramadhan neraka',
      'sebarkan ramadhan',
    ],
    verdict: 'maudhu',
    summaryMs:
      'Mesej rantaian WhatsApp yang mendakwa Nabi SAW bersabda "sesiapa menyampaikan berita masuknya Ramadhan kepada orang lain diharamkan api neraka ke atasnya" adalah HADIS PALSU (MAUDHU\').',
    ulamaNote:
      'Tiada asal dalam mana-mana kitab hadis muktabar. Hentikan sebaran mesej rantaian seperti ini dan ingatkan ahli keluarga dengan berhemah kerana berdusta atas nama Nabi SAW adalah dosa besar.',
    officialRefUrl: MYHADITH_OFFICIAL_URL,
  },
]

export const MYHADITH_COLLECTION: MyHadithEntry[] = RAW_MYHADITH_COLLECTION.map((entry, idx) => ({
  ...entry,
  sourceUrl: entry.myhadithRefUrl,
  authority: 'JAKIM (Portal MyHadith)',
  referenceId: `QP-MYH-${String(idx + 1).padStart(3, '0')}`,
  jurisdiction: 'Malaysia (ASWJ — Mazhab Al-Syafi\'i)',
  verificationStatus: 'disahkan-rujukan-rasmi',
  lastReviewed: GOVERNANCE_LAST_REVIEWED,
}))

export const VIRAL_TABAYYUN_ISSUES: ViralTabayyunIssue[] = RAW_VIRAL_TABAYYUN_ISSUES.map(
  (issue, idx) => {
    const isMuftiWp = issue.officialRefUrl.includes('muftiwp.gov.my')
    return {
      ...issue,
      sourceUrl: issue.officialRefUrl,
      authority: isMuftiWp
        ? 'Pejabat Mufti Wilayah Persekutuan'
        : 'JAKIM (Portal MyHadith)',
      referenceId: `QP-TBY-${String(idx + 1).padStart(3, '0')}`,
      jurisdiction: isMuftiWp
        ? 'Wilayah Persekutuan / Malaysia (ASWJ — Mazhab Al-Syafi\'i)'
        : 'Malaysia (ASWJ — Mazhab Al-Syafi\'i)',
      verificationStatus:
        issue.verdict === 'perlu-semakan'
          ? 'perlu-semakan-mufti'
          : 'disahkan-rujukan-rasmi',
      lastReviewed: GOVERNANCE_LAST_REVIEWED,
    }
  }
)

export const HADITH_TYPES_GLOSSARY: HadithTypeGlossaryEntry[] = [
  {
    id: 'sahih',
    name: 'Hadis Sahih',
    arabicTerm: 'الحديث الصحيح',
    shortDef:
      'Hadis bersambung sanad daripada perawi adil dan kuat hafalan tanpa syaz atau kecacatan tersembunyi.\nMenjadi sumber hujah utama dalam akidah, ibadat dan hukum-hakam Islam.',
    rulingMs: 'Wajib diterima dan diamalkan sebagai hujah syarak.',
    badgeStatus: 'sahih',
  },
  {
    id: 'hasan',
    name: 'Hadis Hasan',
    arabicTerm: 'الحديث الحسن',
    shortDef:
      'Hadis yang memenuhi syarat Sahih tetapi tahap ketepatan hafalan perawinya sedikit lebih rendah.\nTetap muktabar dan diterima majoriti ulama sebagai sandaran hukum dan amalan.',
    rulingMs: 'Diterima sebagai hujah syarak seperti Hadis Sahih.',
    badgeStatus: 'hasan',
  },
  {
    id: 'dhaif',
    name: 'Hadis Dhaif',
    arabicTerm: 'الحديث الضعيف',
    shortDef:
      'Hadis yang gugur salah satu syarat Sahih atau Hasan, seperti sanad terputus atau perawi lemah.\nTidak boleh dijadikan dalil akidah atau penentu hukum halal dan haram.',
    rulingMs: 'Tidak menjadi hujah hukum; sebahagian ulama membenarkan pada fadhilat amal dengan syarat ketat (bukan dhaif berat).',
    badgeStatus: 'dhaif',
  },
  {
    id: 'maudhu',
    name: "Hadis Maudhu' (Palsu)",
    arabicTerm: 'الحديث الموضوع',
    shortDef:
      'Kata-kata rekaan manusia yang disandarkan secara dusta kepada Nabi Muhammad SAW.\nKerap tular di media sosial dengan janji pahala melampau atau ancaman pelik.',
    rulingMs: 'Haram diamalkan dan haram disebarkan kecuali untuk memberi amaran kepalsuannya.',
    badgeStatus: 'maudhu',
  },
  {
    id: 'qudsi',
    name: 'Hadis Qudsi',
    arabicTerm: 'الحديث القدسي',
    shortDef:
      'Hadis yang diriwayatkan oleh Nabi SAW dengan menyandarkan maknanya secara langsung kepada firman Allah SWT.\nBerbeza dengan al-Quran kerana tidak dibaca dalam solat dan sanadnya tetap dinilai sahih atau dhaif.',
    rulingMs: 'Bergantung kepada darjat sanadnya (Sahih, Hasan, atau Dhaif).',
  },
  {
    id: 'mursal',
    name: 'Hadis Mursal',
    arabicTerm: 'الحديث المرسل',
    shortDef:
      'Hadis yang diriwayatkan terus oleh generasi Tabi\'in daripada Nabi SAW tanpa menyebut nama Sahabat.\nTergolong dalam kategori sanad terputus yang memerlukan sokongan riwayat sahih lain.',
    rulingMs: 'Menurut majoriti ahli hadis, ia termasuk kategori dhaif kecuali apabila disokong jalur sahih lain.',
  },
]

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic harakat for resilient Arabic search
    .replace(/ramadan/g, 'ramadhan')
    .replace(/rajab/g, 'rejab')
    .replace(/jumat/g, 'jumaat')
    .replace(/yaasin/g, 'yasin')
    .replace(/cina/g, 'china')
    .replace(/lailatulqadar/g, 'lailatul qadar')
    .replace(/['"`“”‘’.,!?;:()\[\]{}\-_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function searchMyHadith(
  query = '',
  collection: string = 'all',
  status: HadithStatus | 'all' = 'all'
): MyHadithEntry[] {
  const normalizedQuery = normalizeText(query)
  const tokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : []
  const normalizedCollection = normalizeText(collection || 'all')

  return MYHADITH_COLLECTION.filter((entry) => {
    if (status && status !== 'all' && entry.status !== status) {
      return false
    }

    if (normalizedCollection && normalizedCollection !== 'all' && normalizedCollection !== 'semua koleksi') {
      const colIdNorm = normalizeText(entry.collectionId)
      const colNameNorm = normalizeText(entry.collection)
      const matchesCollection =
        colIdNorm === normalizedCollection ||
        colNameNorm === normalizedCollection ||
        colNameNorm.includes(normalizedCollection)
      if (!matchesCollection) {
        return false
      }
    }

    if (tokens.length === 0) {
      return true
    }

    const corpus = normalizeText(
      [
        entry.id,
        entry.title,
        entry.arabic,
        entry.takhrij,
        entry.translationMs,
        entry.collection,
        entry.narrator,
        entry.status,
        ...entry.topicTags,
        ...entry.penghayatan,
      ].join(' ')
    )

    return tokens.every((token) => corpus.includes(token))
  })
}

const TABAYYUN_DISCLAIMER_MS =
  'Semakan ini memadankan mesej anda dengan himpunan isu viral kurasi Malaysia secara segera (offline-ready). Ia bukan fatwa rasmi — sentiasa sahkan semula melalui Portal MyHadith JAKIM atau Pejabat Mufti Wilayah Persekutuan sebelum berkongsi.'

export function checkViralTabayyun(pastedText: string): TabayyunCheckResult {
  const cleaned = pastedText.trim()
  if (!cleaned) {
    return {
      query: '',
      hasInput: false,
      status: 'empty',
      statusLabelMs: '',
      matchedIssues: [],
      disclaimerMs: TABAYYUN_DISCLAIMER_MS,
      officialLinks: {
        myhadith: MYHADITH_OFFICIAL_URL,
        muftiWp: MUFTIWP_OFFICIAL_URL,
        esmaf: ESMAF_OFFICIAL_URL,
      },
    }
  }

  const normalizedInput = normalizeText(cleaned)
  const matches: TabayyunMatch[] = []

  for (const issue of VIRAL_TABAYYUN_ISSUES) {
    const matchedKeywords: string[] = []
    let score = 0

    for (const kw of issue.viralClaimKeywords) {
      const normalizedKw = normalizeText(kw)
      if (!normalizedKw) continue

      if (normalizedInput.includes(normalizedKw)) {
        matchedKeywords.push(kw)
        // Multi-word phrase matches carry higher confidence than single generic words
        const wordCount = normalizedKw.split(' ').length
        score += wordCount >= 2 ? wordCount * 3 : 2
      }
    }

    // Also allow title overlap when user pastes the issue headline
    const titleWords = normalizeText(issue.title)
      .split(' ')
      .filter((w) => w.length >= 4 && !['hadis', 'dalam', 'bulan', 'untuk', 'daripada', 'kelebihan', 'khusus'].includes(w))
    const titleHits = titleWords.filter((w) => normalizedInput.includes(w))
    if (titleHits.length >= 2) {
      score += titleHits.length
    }

    if (matchedKeywords.length > 0 || score >= 3) {
      matches.push({
        issue,
        matchedKeywords: matchedKeywords.length > 0 ? matchedKeywords : titleHits.slice(0, 3),
        score,
      })
    }
  }

  matches.sort((a, b) => b.score - a.score)

  const hasMatch = matches.length > 0

  return {
    query: cleaned,
    hasInput: true,
    status: hasMatch ? 'matched' : 'unverified-not-in-local-records',
    statusLabelMs: hasMatch
      ? `Ditemui ${matches.length} padanan dalam rekod kurasi tempatan`
      : TABAYYUN_NOT_FOUND_STATUS_MS,
    matchedIssues: matches,
    disclaimerMs: TABAYYUN_DISCLAIMER_MS,
    officialLinks: {
      myhadith: MYHADITH_OFFICIAL_URL,
      muftiWp: MUFTIWP_OFFICIAL_URL,
      esmaf: ESMAF_OFFICIAL_URL,
    },
  }
}
