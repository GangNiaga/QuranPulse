/**
 * Koleksi Doa & Zikir Berstruktur — QuranPulse
 *
 * Prinsip Kualiti & Kepatuhan:
 * - Teks Arab sahih (tiada transliterasi Rumi — mematuhi KDN Akta 326).
 * - Terjemahan Bahasa Melayu yang tenang, tepat dan mudah difahami.
 * - Sumber rujukan sahih: Al-Quran, Sahih al-Bukhari, Sahih Muslim,
 *   Sunan at-Tirmizi, Sunan Abi Daud, Hisnul Muslim.
 * - Token `accentKey` bersifat muted/editorial untuk tema dwi-mod (cerah & gelap).
 */

export type DuaTabGroup = 'harian' | 'situasi' | 'perasaan';

export type DuaAccentKey =
  | 'emerald'
  | 'teal'
  | 'slate'
  | 'amber'
  | 'indigo'
  | 'sage'
  | 'stone'
  | 'rose';

export interface DuaCategory {
  id: string;
  group: DuaTabGroup;
  titleMs: string;
  accentKey: DuaAccentKey;
  /** Ringkasan pendek kategori untuk paparan kad. */
  descriptionMs?: string;
  /** Pertanyaan semantik Bahasa Melayu untuk pautan ke `searchQuranSemantic()`. */
  emotionQuery?: string;
}

export interface DuaEntry {
  id: string;
  categoryId: string;
  titleMs: string;
  arabic: string;
  /**
   * Pilihan transliterasi Rumi HANYA untuk doa/lafaz niat bukan ayat al-Quran,
   * sentiasa dipasangkan dengan teks Arab & OFF secara lalai (MKI Ke-24 / KDN Akta 326).
   */
  rumiOptional?: string;
  translationMs: string;
  source: string;
  repeatLabel?: string;
  fiqhNoteMs?: string;
  isQuran?: boolean;
}

export const DUA_CATEGORIES: readonly DuaCategory[] = [
  // ── HARIAN (6 kategori) ───────────────────────────────────────────
  {
    id: 'makan-minum',
    group: 'harian',
    titleMs: 'Makan & Minum',
    accentKey: 'amber',
    descriptionMs: 'Adab dan kesyukuran sebelum serta selepas menjamu selera.',
  },
  {
    id: 'rumah',
    group: 'harian',
    titleMs: 'Rumah',
    accentKey: 'sage',
    descriptionMs: 'Doa ketika melangkah masuk dan keluar dari kediaman.',
  },
  {
    id: 'azan-masjid',
    group: 'harian',
    titleMs: 'Azan & Masjid',
    accentKey: 'teal',
    descriptionMs: 'Bacaan ketika mendengar azan serta masuk dan keluar masjid.',
  },
  {
    id: 'tidur-bangun',
    group: 'harian',
    titleMs: 'Tidur & Bangun',
    accentKey: 'indigo',
    descriptionMs: 'Zikir menenangkan sebelum lena dan syukur ketika terjaga.',
  },
  {
    id: 'zikir-pagi-petang',
    group: 'harian',
    titleMs: 'Pagi & Petang',
    accentKey: 'emerald',
    descriptionMs: 'Benteng harian dan pengisian jiwa di awal pagi serta petang.',
  },
  {
    id: 'perlindungan-iman',
    group: 'harian',
    titleMs: 'Iman & Perlindungan',
    accentKey: 'slate',
    descriptionMs: 'Memohon keteguhan hati, ilmu bermanfaat dan pemeliharaan Allah.',
  },

  // ── SITUASI (6 kategori) ──────────────────────────────────────────
  {
    id: 'istikharah',
    group: 'situasi',
    titleMs: 'Istikharah',
    accentKey: 'indigo',
    descriptionMs: 'Memohon petunjuk dan pilihan terbaik daripada Allah.',
  },
  {
    id: 'musafir',
    group: 'situasi',
    titleMs: 'Musafir',
    accentKey: 'teal',
    descriptionMs: 'Doa memulakan perjalanan dan memohon keselamatan pulang.',
  },
  {
    id: 'haji-umrah',
    group: 'situasi',
    titleMs: 'Haji & Umrah',
    accentKey: 'stone',
    descriptionMs: 'Talbiyah dan doa di tempat-tempat suci Tanah Haram.',
  },
  {
    id: 'rezeki-hutang',
    group: 'situasi',
    titleMs: 'Rezeki & Hutang',
    accentKey: 'amber',
    descriptionMs: 'Memohon rezeki halal yang luas dan bebas daripada belenggu hutang.',
  },
  {
    id: 'keluarga-zuriat',
    group: 'situasi',
    titleMs: 'Keluarga & Zuriat',
    accentKey: 'sage',
    descriptionMs: 'Doa untuk ibu bapa, pasangan dan keturunan yang soleh.',
  },
  {
    id: 'adab-sosial',
    group: 'situasi',
    titleMs: 'Adab & Majlis',
    accentKey: 'slate',
    descriptionMs: 'Penutup majlis, doa kebaikan dan ucapan terima kasih.',
  },

  // ── PERASAAN (8 kategori, dipautkan ke carian semantik Al-Quran) ──
  {
    id: 'resah',
    group: 'perasaan',
    titleMs: 'Resah & Gelisah',
    accentKey: 'teal',
    descriptionMs: 'Ketenangan hati ketika fikiran serabut dan jiwa tidak tenteram.',
    emotionQuery: 'ketenangan hati ketika resah dan gelisah',
  },
  {
    id: 'sedih',
    group: 'perasaan',
    titleMs: 'Sedih & Ujian',
    accentKey: 'slate',
    descriptionMs: 'Kekuatan dan harapan di saat ditimpa kesedihan atau ujian berat.',
    emotionQuery: 'kesabaran dan kekuatan ketika sedih dan diuji',
  },
  {
    id: 'syukur',
    group: 'perasaan',
    titleMs: 'Bersyukur',
    accentKey: 'emerald',
    descriptionMs: 'Mengungkapkan rasa syukur atas nikmat yang berpanjangan.',
    emotionQuery: 'bersyukur atas nikmat Allah',
  },
  {
    id: 'sakit',
    group: 'perasaan',
    titleMs: 'Sakit & Sembuh',
    accentKey: 'sage',
    descriptionMs: 'Memohon kesembuhan, kelegaan dan ganjaran kesabaran.',
    emotionQuery: 'kesembuhan dan rahmat ketika sakit',
  },
  {
    id: 'hutang-cemas',
    group: 'perasaan',
    titleMs: 'Sempit Rezeki',
    accentKey: 'amber',
    descriptionMs: 'Keyakinan dan jalan keluar ketika berhadapan kesempitan hidup.',
    emotionQuery: 'kelapangan rezeki dan pertolongan ketika sempit',
  },
  {
    id: 'taubat',
    group: 'perasaan',
    titleMs: 'Taubat & Ampun',
    accentKey: 'indigo',
    descriptionMs: 'Kembali kepada Allah dengan penuh keinsafan dan pengharapan.',
    emotionQuery: 'keampunan dan taubat kepada Allah',
  },
  {
    id: 'marah',
    group: 'perasaan',
    titleMs: 'Marah & Sabar',
    accentKey: 'rose',
    descriptionMs: 'Meredakan amarah dan memohon kelapangan dada.',
    emotionQuery: 'menahan marah dan bersabar',
  },
  {
    id: 'takut',
    group: 'perasaan',
    titleMs: 'Takut & Tenang',
    accentKey: 'stone',
    descriptionMs: 'Sandaran perlindungan apabila diselubungi rasa takut atau bimbang.',
    emotionQuery: 'perlindungan Allah ketika takut dan cemas',
  },
];

export const DUA_ENTRIES: readonly DuaEntry[] = [
  // ── 1. Makan & Minum ──────────────────────────────────────────────
  {
    id: 'makan-sebelum',
    categoryId: 'makan-minum',
    titleMs: 'Sebelum Makan',
    arabic: 'بِسْمِ اللَّهِ',
    translationMs: 'Dengan nama Allah.',
    source: 'Sahih al-Bukhari',
  },
  {
    id: 'makan-lupa',
    categoryId: 'makan-minum',
    titleMs: 'Jika Lupa Membaca di Awal Makan',
    arabic: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ',
    translationMs: 'Dengan nama Allah pada awalnya dan pada akhirnya.',
    source: 'Sunan Abi Daud & at-Tirmizi',
  },
  {
    id: 'makan-selepas',
    categoryId: 'makan-minum',
    titleMs: 'Selepas Makan',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    translationMs: 'Segala puji bagi Allah yang telah memberiku makanan ini dan mengurniakannya kepadaku tanpa daya dan kekuatan daripadaku.',
    source: 'Sunan Abi Daud & at-Tirmizi',
  },

  // ── 2. Rumah ──────────────────────────────────────────────────────
  {
    id: 'rumah-keluar',
    categoryId: 'rumah',
    titleMs: 'Keluar Rumah',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    translationMs: 'Dengan nama Allah, aku bertawakal kepada Allah; tiada daya dan tiada kekuatan melainkan dengan pertolongan Allah.',
    source: 'Sunan Abi Daud & at-Tirmizi',
  },
  {
    id: 'rumah-masuk',
    categoryId: 'rumah',
    titleMs: 'Masuk Rumah',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ بِسْمِ اللَّهِ وَلَجْنَا وَبِسْمِ اللَّهِ خَرَجْنَا وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا',
    translationMs: 'Ya Allah, aku memohon kepada-Mu kebaikan tempat masuk dan kebaikan tempat keluar. Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Allah Tuhan kami, kami bertawakal.',
    source: 'Sunan Abi Daud',
  },

  // ── 3. Azan & Masjid ──────────────────────────────────────────────
  {
    id: 'azan-selepas',
    categoryId: 'azan-masjid',
    titleMs: 'Selepas Azan',
    arabic: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    translationMs: 'Ya Allah, Tuhan seruan yang sempurna ini dan solat yang akan didirikan, kurniakanlah kepada Muhammad al-Wasilah dan keutamaan, serta bangkitkanlah baginda pada kedudukan yang terpuji seperti yang Engkau janjikan.',
    source: 'Sahih al-Bukhari',
  },
  {
    id: 'masjid-masuk',
    categoryId: 'azan-masjid',
    titleMs: 'Masuk Masjid',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    translationMs: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
    source: 'Sahih Muslim',
  },
  {
    id: 'masjid-keluar',
    categoryId: 'azan-masjid',
    titleMs: 'Keluar Masjid',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    translationMs: 'Ya Allah, sesungguhnya aku memohon daripada kurniaan-Mu.',
    source: 'Sahih Muslim',
  },
  {
    id: 'solat-qunut-subuh',
    categoryId: 'azan-masjid',
    titleMs: 'Doa Qunut Subuh',
    arabic:
      'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ، فَلَكَ الْحَمْدُ عَلَى مَا قَضَيْتَ، وَأَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ، وَصَلَّى اللَّهُ عَلَى سَيِّدِنَا مُحَمَّدٍ النَّبِيِّ الْأُمِّيِّ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلَّمَ',
    rumiOptional:
      "Allahummahdini fiman hadait, wa 'afini fiman 'afait, wa tawallani fiman tawallait, wa barik li fima a'tait, wa qini syarra ma qadait, fa innaka taqdi wa la yuqda 'alaik, wa innahu la yazillu man walait, wa la ya'izzu man 'adait, tabarakta rabbana wa ta'alait, falakal-hamdu 'ala ma qadait, wa astaghfiruka wa atubu ilaik, wa sallallahu 'ala sayyidina Muhammadin-nabiyyil-ummiyyi wa 'ala alihi wa sahbihi wa sallam.",
    translationMs:
      'Ya Allah, berilah aku petunjuk sebagaimana mereka yang Engkau beri petunjuk, afiatkanlah aku, pimpinlah aku, berkatilah kurniaan-Mu, dan peliharalah aku daripada keburukan takdir-Mu. Sesungguhnya Engkaulah yang menetapkan hukum dan tiada yang dapat menghukum-Mu. Maha Suci Engkau wahai Tuhan kami dan Maha Tinggi; segala puji bagi-Mu atas ketentuan-Mu, aku memohon ampun dan bertaubat kepada-Mu.',
    source: "Sunan Abi Daud & Mazhab Syafi'i (Pejabat Mufti WP)",
    fiqhNoteMs:
      "Sunat Ab'adh dalam Mazhab Syafi'i (dibaca ketika iktidal rakaat ke-2 solat Subuh). Jika tertinggal secara lupa atau sengaja, disunatkan melakukan Sujud Sahwi sebelum salam. Pandangan mazhab lain dihormati sebagai khilaf muktabar.",
  },
  {
    id: 'solat-wirid-selepas',
    categoryId: 'azan-masjid',
    titleMs: 'Wirid & Doa Selepas Solat Fardu',
    arabic:
      'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ (٣×) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ. اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    rumiOptional:
      "Astaghfirullahal-'azim (3x). Allahumma antas-salam wa minkas-salam, tabarakta ya zal-jalali wal-ikram. Allahumma a'inni 'ala zikrika wa syukrika wa husni 'ibadatik.",
    translationMs:
      'Aku memohon ampun kepada Allah Yang Maha Agung (3x). Ya Allah, Engkaulah Maha Sejahtera dan daripada-Mu datang kesejahteraan, Maha Berkat Engkau wahai Pemilik keagungan dan kemuliaan. Ya Allah, bantulah aku untuk mengingati-Mu, bersyukur kepada-Mu dan memperelok ibadahku.',
    source: 'Sahih Muslim & Sunan Abi Daud (Amalan Masjid/Surau Malaysia)',
    repeatLabel: 'Istighfar 3x',
    fiqhNoteMs:
      'Lazim disambung di masjid dan surau Malaysia dengan Ayat al-Kursi, Tasbih 33×, Tahmid 33×, Takbir 33× serta doa penutup.',
  },

  // ── 4. Tidur & Bangun ─────────────────────────────────────────────
  {
    id: 'tidur-sebelum',
    categoryId: 'tidur-bangun',
    titleMs: 'Sebelum Tidur',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    translationMs: 'Dengan nama-Mu ya Allah, aku mati (tidur) dan aku hidup (bangun).',
    source: 'Sahih al-Bukhari',
  },
  {
    id: 'tidur-bangun',
    categoryId: 'tidur-bangun',
    titleMs: 'Bangun Tidur',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    translationMs: 'Segala puji bagi Allah yang telah menghidupkan kami kembali setelah mematikan (menidurkan) kami, dan kepada-Nya kami akan dibangkitkan.',
    source: 'Sahih al-Bukhari',
  },

  // ── 5. Pagi & Petang ──────────────────────────────────────────────
  {
    id: 'pagi-petang-perlindungan',
    categoryId: 'zikir-pagi-petang',
    titleMs: 'Perlindungan Segala Mudarat',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    translationMs: 'Dengan nama Allah yang tidak memberi mudarat bersama nama-Nya sesuatu pun di bumi mahupun di langit, dan Dialah Yang Maha Mendengar lagi Maha Mengetahui.',
    source: 'Sunan Abi Daud & at-Tirmizi',
    repeatLabel: '3x',
  },
  {
    id: 'pagi-petang-reda',
    categoryId: 'zikir-pagi-petang',
    titleMs: 'Reda Dengan Islam',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    translationMs: 'Aku reda Allah sebagai Tuhanku, Islam sebagai agamaku, dan Muhammad sebagai nabiku.',
    source: 'Hisnul Muslim',
    repeatLabel: '3x',
  },
  {
    id: 'pagi-petang-sayyidul-istighfar',
    categoryId: 'zikir-pagi-petang',
    titleMs: 'Sayyidul Istighfar',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translationMs: 'Ya Allah, Engkaulah Tuhanku, tiada tuhan melainkan Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku berpegang pada perjanjian dan janji-Mu sekadar kemampuanku. Aku berlindung dengan-Mu daripada kejahatan yang telah aku lakukan. Aku mengakui nikmat-Mu kepadaku dan aku mengakui dosaku, maka ampunilah aku kerana sesungguhnya tiada yang mengampuni dosa melainkan Engkau.',
    source: 'Sahih al-Bukhari',
    repeatLabel: '1x',
  },
  {
    id: 'pagi-petang-al-mathurat-nota',
    categoryId: 'zikir-pagi-petang',
    titleMs: "Zikir Pagi & Petang (Al-Ma'thurat)",
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    rumiOptional:
      "Asbahna wa asbahal-mulku lillahi wal-hamdu lillah, la ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli syai'in qadir.",
    translationMs:
      'Kami berpagi dan segala kekuasaan menjadi milik Allah, dan segala puji bagi Allah. Tiada tuhan melainkan Allah Yang Maha Esa tiada sekutu bagi-Nya; bagi-Nya kerajaan dan segala pujian, dan Dia Maha Kuasa atas segala sesuatu.',
    source: "Sahih Muslim & Al-Ma'thurat (Sughra/Kubra)",
    fiqhNoteMs:
      "Susunan Al-Ma'thurat (Sughra & Kubra) menghimpunkan ayat al-Quran dan zikir daripada hadis muktabar. Menurut Pejabat Mufti WP, ia harus diamalkan secara individu atau berjemaah tanpa syarat ijazah khusus. Pada waktu petang, tukar 'asbahna' kepada 'amsaina'.",
  },

  // ── 6. Iman & Perlindungan ────────────────────────────────────────
  {
    id: 'iman-tetap-hati',
    categoryId: 'perlindungan-iman',
    titleMs: 'Keteguhan Hati Dalam Hidayah',
    arabic: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ',
    translationMs: 'Wahai Tuhan kami, janganlah Engkau palingkan hati kami sesudah Engkau memberi petunjuk kepada kami, dan kurniakanlah kepada kami rahmat dari sisi-Mu; sesungguhnya Engkau Maha Pemberi kurnia.',
    source: 'Al-Quran (Ali Imran 3:8)',
    isQuran: true,
  },
  {
    id: 'iman-ilmu-rezeki',
    categoryId: 'perlindungan-iman',
    titleMs: 'Ilmu Bermanfaat & Rezeki Baik',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    translationMs: 'Ya Allah, sesungguhnya aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik dan amalan yang diterima.',
    source: 'Hisnul Muslim',
  },
  {
    id: 'niat-wuduk',
    categoryId: 'perlindungan-iman',
    titleMs: 'Niat & Rukun Wuduk',
    arabic: 'نَوَيْتُ رَفْعَ الْحَدَثِ الْأَصْغَرِ لِلَّهِ تَعَالَى',
    rumiOptional: "Nawaitu raf'al-hadathil-asghari lillahi ta'ala.",
    translationMs: 'Sahaja aku mengangkat hadas kecil (berwuduk) kerana Allah Taala.',
    source: "Panduan Fiqh Mazhab Syafi'i (Pejabat Mufti WP)",
    fiqhNoteMs:
      "6 Rukun Wuduk Syafi'i: (1) Niat dalam hati ketika membasuh muka, (2) Membasuh muka, (3) Membasuh kedua tangan hingga siku, (4) Menyapu sebahagian kepala, (5) Membasuh kedua kaki hingga buku lali, (6) Tertib. Lafaz lisan sunat membantu hati.",
  },
  {
    id: 'niat-puasa-ramadan',
    categoryId: 'perlindungan-iman',
    titleMs: 'Niat Puasa Ramadan (Fardu)',
    arabic: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هَذِهِ السَّنَةِ لِلَّهِ تَعَالَى',
    rumiOptional: "Nawaitu sauma ghadin 'an ada'i fardi syahri ramadana hazihis-sanati lillahi ta'ala.",
    translationMs: 'Sahaja aku berpuasa esok hari bagi menunaikan fardu bulan Ramadan tahun ini kerana Allah Taala.',
    source: "Mazhab Syafi'i & Pejabat Mufti WP",
    fiqhNoteMs:
      'Wajib berniat pada waktu malam (antara Maghrib hingga terbit fajar Subuh) bagi setiap malam puasa fardu termasuk puasa Ramadan dan puasa qada. Tempat niat di dalam hati; melafazkannya dengan lisan adalah sunat.',
  },
  {
    id: 'niat-puasa-qada',
    categoryId: 'perlindungan-iman',
    titleMs: 'Niat Puasa Qada & Sunat',
    arabic: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ قَضَاءِ فَرْضِ رَمَضَانَ لِلَّهِ تَعَالَى',
    rumiOptional: "Nawaitu sauma ghadin 'an qada'i fardi ramadana lillahi ta'ala.",
    translationMs: 'Sahaja aku berpuasa esok hari kerana menggantikan (qada) fardu Ramadan kerana Allah Taala.',
    source: "Mazhab Syafi'i & Pejabat Mufti WP",
    fiqhNoteMs:
      'Bagi puasa sunat (Isnin/Khamis, 6 Syawal, Arafah), niat boleh dilakukan sehingga sebelum gelincir matahari (Zohor) selagi belum melakukan perkara membatalkan puasa.',
  },

  // ── 7. Istikharah ─────────────────────────────────────────────────
  {
    id: 'istikharah-utama',
    categoryId: 'istikharah',
    titleMs: 'Doa Solat Istikharah',
    arabic: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ',
    translationMs: 'Ya Allah, sesungguhnya aku memohon pilihan yang terbaik dengan ilmu-Mu, memohon kemampuan dengan kekuasaan-Mu, dan memohon daripada kurniaan-Mu yang agung.',
    source: 'Sahih al-Bukhari',
  },
  {
    id: 'istikharah-petunjuk',
    categoryId: 'istikharah',
    titleMs: 'Memohon Kemudahan & Pilihan Terbaik',
    arabic: 'اللَّهُمَّ خِرْ لِي وَاخْتَرْ لِي',
    translationMs: 'Ya Allah, berikanlah pilihan terbaik untukku dan tetapkanlah ia bagiku.',
    source: 'Hisnul Muslim',
  },

  // ── 8. Musafir ────────────────────────────────────────────────────
  {
    id: 'musafir-naik-kenderaan',
    categoryId: 'musafir',
    titleMs: 'Memulakan Perjalanan',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
    translationMs: 'Maha Suci Allah yang telah menundukkan semua ini untuk kami sedangkan kami sebelum ini tidak mampu menguasainya. Dan sesungguhnya kepada Tuhan kami, kami akan kembali.',
    source: 'Al-Quran (Az-Zukhruf 43:13–14)',
    isQuran: true,
  },
  {
    id: 'musafir-pulang',
    categoryId: 'musafir',
    titleMs: 'Ketika Pulang Dari Musafir',
    arabic: 'آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ',
    translationMs: 'Kami kembali dalam keadaan bertaubat, beribadah dan memuji Tuhan kami.',
    source: 'Sahih al-Bukhari & Muslim',
  },
  {
    id: 'niat-jamak-qasar',
    categoryId: 'musafir',
    titleMs: 'Niat Solat Jamak & Qasar (Musafir 81 km)',
    arabic:
      'أُصَلِّي فَرْضَ الظُّهْرِ رَكْعَتَيْنِ قَصْرًا مَجْمُوعًا إِلَيْهِ الْعَصْرُ أَدَاءً لِلَّهِ تَعَالَى',
    rumiOptional:
      "Usalli fardaz-zuhri rak'ataini qasran majmu'an ilaihil-'asru ada'an lillahi ta'ala.",
    translationMs:
      'Sahaja aku solat fardu Zohor dua rakaat qasar dihimpunkan kepadanya solat Asar tunai kerana Allah Taala.',
    source: "Muzakarah MKI Kali Ke-118 (81 km) & Mazhab Syafi'i",
    fiqhNoteMs:
      'Jarak 2 marhalah rasmi Malaysia ialah 81 km (taqribi). Hanya solat 4 rakaat (Zohor, Asar, Isyak) boleh diqasarkan menjadi 2 rakaat; Maghrib kekal 3 rakaat dan Subuh kekal 2 rakaat. Tempoh mukim tidak melebihi 3 hari penuh (tidak termasuk hari pergi & pulang).',
  },

  // ── 9. Haji & Umrah ───────────────────────────────────────────────
  {
    id: 'haji-talbiyah',
    categoryId: 'haji-umrah',
    titleMs: 'Talbiyah',
    arabic: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ لَا شَرِيكَ لَكَ',
    translationMs: 'Aku menyahut seruan-Mu ya Allah, aku menyahut seruan-Mu. Aku menyahut seruan-Mu, tiada sekutu bagi-Mu. Sesungguhnya segala puji, nikmat dan kerajaan adalah milik-Mu; tiada sekutu bagi-Mu.',
    source: 'Sahih al-Bukhari & Muslim',
  },
  {
    id: 'haji-hasanah',
    categoryId: 'haji-umrah',
    titleMs: 'Doa Antara Rukun Yamani & Hajar Aswad',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    translationMs: 'Wahai Tuhan kami, kurniakanlah kepada kami kebaikan di dunia dan kebaikan di akhirat, serta peliharalah kami daripada azab neraka.',
    source: 'Al-Quran (Al-Baqarah 2:201)',
    isQuran: true,
  },

  // ── 10. Rezeki & Hutang ───────────────────────────────────────────
  {
    id: 'rezeki-halal',
    categoryId: 'rezeki-hutang',
    titleMs: 'Kecukupan Rezeki Halal',
    arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
    translationMs: 'Ya Allah, cukupkanlah aku dengan rezeki halal-Mu agar terhindar daripada yang haram, dan kayakanlah aku dengan kurniaan-Mu agar tidak bergantung kepada selain-Mu.',
    source: 'Sunan at-Tirmizi',
  },
  {
    id: 'rezeki-bebas-hutang',
    categoryId: 'rezeki-hutang',
    titleMs: 'Perlindungan Dari Beban Hutang',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ وَأَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ وَأَعُوذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ وَأَعُوذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ',
    translationMs: 'Ya Allah, aku berlindung dengan-Mu daripada rasa gelisah dan sedih, daripada lemah dan malas, daripada penakut dan bakhil, serta daripada beban hutang yang menguasai dan tekanan manusia.',
    source: 'Sahih al-Bukhari',
  },
  {
    id: 'niat-zakat-fitrah',
    categoryId: 'rezeki-hutang',
    titleMs: 'Niat Zakat Fitrah (Diri Sendiri)',
    arabic: 'هَذِهِ زَكَاةُ الْفِطْرِ الْمَفْرُوضَةِ عَنِّي لِلَّهِ تَعَالَى',
    rumiOptional: "Hazihi zakatul-fitril-mafrudati 'anni lillahi ta'ala.",
    translationMs: 'Inilah zakat fitrah yang difardukan ke atas diriku kerana Allah Taala.',
    source: "Panduan Zakat Negeri Malaysia & Mazhab Syafi'i",
    fiqhNoteMs:
      "Menurut muktamad Mazhab Syafi'i, akad lisan ijab-qabul tidak wajib untuk sahnya zakat fitrah — memadai niat di dalam hati ketika menyerahkan bayaran kepada amil atau saluran rasmi MAIN/PPZ. Bayaran melalui platform dalam talian rasmi juga sah.",
  },

  // ── 11. Keluarga & Zuriat ─────────────────────────────────────────
  {
    id: 'keluarga-zuriat-soleh',
    categoryId: 'keluarga-zuriat',
    titleMs: 'Pasangan & Zuriat Penyejuk Mata',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    translationMs: 'Wahai Tuhan kami, kurniakanlah kepada kami pasangan dan zuriat yang menjadi penyejuk mata kami, dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.',
    source: 'Al-Quran (Al-Furqan 25:74)',
    isQuran: true,
  },
  {
    id: 'keluarga-ibu-bapa',
    categoryId: 'keluarga-zuriat',
    titleMs: 'Doa Untuk Ibu Bapa',
    arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    translationMs: 'Wahai Tuhanku, cucurilah rahmat kepada kedua-duanya sebagaimana mereka telah mendidikku sewaktu kecil.',
    source: 'Al-Quran (Al-Isra 17:24)',
    isQuran: true,
  },

  // ── 12. Adab & Majlis ─────────────────────────────────────────────
  {
    id: 'adab-kaffarah-majlis',
    categoryId: 'adab-sosial',
    titleMs: 'Penutup Majlis',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ',
    translationMs: 'Maha Suci Engkau ya Allah dan segala puji bagi-Mu. Aku bersaksi bahawa tiada tuhan melainkan Engkau; aku memohon ampun dan bertaubat kepada-Mu.',
    source: 'Sunan at-Tirmizi & Abi Daud',
  },
  {
    id: 'adab-terima-kasih',
    categoryId: 'adab-sosial',
    titleMs: 'Ucapan Balas Kebaikan',
    arabic: 'جَزَاكَ اللَّهُ خَيْرًا',
    translationMs: 'Semoga Allah membalasmu dengan kebaikan.',
    source: 'Sunan at-Tirmizi',
  },
  {
    id: 'niat-solat-jenazah',
    categoryId: 'adab-sosial',
    titleMs: 'Niat Solat Jenazah (Fardu Kifayah)',
    arabic: 'أُصَلِّي عَلَى هَذَا الْمَيِّتِ أَرْبَعَ تَكْبِيرَاتٍ فَرْضَ كِفَايَةٍ لِلَّهِ تَعَالَى',
    rumiOptional: "Usalli 'ala hazal-mayyiti arba'a takbiratin farda kifayatin lillahi ta'ala.",
    translationMs: 'Sahaja aku solat ke atas jenazah lelaki ini dengan empat takbir fardu kifayah kerana Allah Taala.',
    source: "Panduan Fiqh Mazhab Syafi'i (Pejabat Mufti WP)",
    fiqhNoteMs:
      "Wajib berwuduk dan menutup aurat. Tukar 'hazal-mayyiti' (lelaki) kepada 'hazihil-mayyitati' (perempuan) atau 'ha'ula'il-amwat' (jamak/kanak-kanak). Tambah 'imaman'/'ma'muman' jika berjemaah, atau 'gha'iban' bagi solat jenazah ghaib.",
  },

  // ── 13. Perasaan: Resah & Gelisah ─────────────────────────────────
  {
    id: 'resah-lapang-dada',
    categoryId: 'resah',
    titleMs: 'Kelapangan Dada & Urusan',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    translationMs: 'Wahai Tuhanku, lapangkanlah dadaku dan mudahkanlah urusanku.',
    source: 'Al-Quran (Taha 20:25–26)',
    isQuran: true,
  },
  {
    id: 'resah-zikir-tenang',
    categoryId: 'resah',
    titleMs: 'Ketenangan Dengan Mengingati Allah',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translationMs: 'Ketahuilah bahawa dengan mengingati Allah itu, hati menjadi tenang.',
    source: 'Al-Quran (Ar-Ra’d 13:28)',
    isQuran: true,
  },

  // ── 14. Perasaan: Sedih & Ujian ───────────────────────────────────
  {
    id: 'sedih-cukuplah-allah',
    categoryId: 'sedih',
    titleMs: 'Sandaran Ketika Ditimpa Ujian',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    translationMs: 'Cukuplah Allah bagi kami, dan Dialah sebaik-baik Pelindung.',
    source: 'Al-Quran (Ali Imran 3:173)',
    isQuran: true,
  },
  {
    id: 'sedih-mengadu-allah',
    categoryId: 'sedih',
    titleMs: 'Mengadu Kesedihan Kepada Allah',
    arabic: 'إِنَّمَا أَشْكُو بَثِّي وَحُزْنِي إِلَى اللَّهِ',
    translationMs: 'Sesungguhnya aku hanya mengadukan kesusahan dan kesedihanku kepada Allah.',
    source: 'Al-Quran (Yusuf 12:86)',
    isQuran: true,
  },
  {
    id: 'sedih-musibah',
    categoryId: 'sedih',
    titleMs: 'Ucapan Ketika Ditimpa Musibah',
    arabic: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
    translationMs: 'Sesungguhnya kami milik Allah dan kepada-Nya kami kembali. Ya Allah, berilah aku ganjaran atas musibahku ini dan gantikanlah dengan yang lebih baik daripadanya.',
    source: 'Sahih Muslim',
  },

  // ── 15. Perasaan: Bersyukur ───────────────────────────────────────
  {
    id: 'syukur-ilham',
    categoryId: 'syukur',
    titleMs: 'Doa Mensyukuri Nikmat',
    arabic: 'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَى وَالِدَيَّ',
    translationMs: 'Wahai Tuhanku, ilhamkanlah daku supaya tetap bersyukur akan nikmat-Mu yang Engkau kurniakan kepadaku dan kepada ibu bapaku.',
    source: 'Al-Quran (An-Naml 27:19)',
    isQuran: true,
  },
  {
    id: 'syukur-ibadah',
    categoryId: 'syukur',
    titleMs: 'Mohon Dibantu Untuk Bersyukur',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    translationMs: 'Ya Allah, bantulah aku untuk mengingati-Mu, bersyukur kepada-Mu dan memperbaiki ibadahku kepada-Mu.',
    source: 'Sunan Abi Daud',
  },

  // ── 16. Perasaan: Sakit & Sembuh ──────────────────────────────────
  {
    id: 'sakit-kesembuhan',
    categoryId: 'sakit',
    titleMs: 'Doa Memohon Kesembuhan',
    arabic: 'اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَاسَ اشْفِهِ وَأَنْتَ الشَّافِي لَا شِفَاءَ إِلَّا شِفَاؤُكَ شِفَاءً لَا يُغَادِرُ سَقَمًا',
    translationMs: 'Ya Allah, Tuhan sekalian manusia, hilangkanlah kesakitan ini. Sembuhkanlah, kerana Engkaulah Yang Maha Penyembuh. Tiada kesembuhan melainkan kesembuhan daripada-Mu, kesembuhan yang tidak meninggalkan sebarang penyakit.',
    source: 'Sahih al-Bukhari & Muslim',
  },
  {
    id: 'sakit-ayyub',
    categoryId: 'sakit',
    titleMs: 'Doa Nabi Ayyub',
    arabic: 'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ',
    translationMs: 'Sesungguhnya aku ditimpa kemudaratan, dan Engkaulah Yang Maha Penyayang di antara segala penyayang.',
    source: 'Al-Quran (Al-Anbiya 21:83)',
    isQuran: true,
  },

  // ── 17. Perasaan: Sempit Rezeki ───────────────────────────────────
  {
    id: 'sempit-musa',
    categoryId: 'hutang-cemas',
    titleMs: 'Doa Nabi Musa Memohon Kebaikan',
    arabic: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    translationMs: 'Wahai Tuhanku, sesungguhnya aku sangat memerlukan apa jua kebaikan yang Engkau turunkan kepadaku.',
    source: 'Al-Quran (Al-Qasas 28:24)',
    isQuran: true,
  },
  {
    id: 'sempit-mudah',
    categoryId: 'hutang-cemas',
    titleMs: 'Memohon Urusan Dimudahkan',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    translationMs: 'Ya Allah, tiada kemudahan melainkan apa yang Engkau jadikan mudah, dan Engkau menjadikan kesukaran itu mudah apabila Engkau menghendakinya.',
    source: 'Hisnul Muslim',
  },

  // ── 18. Perasaan: Taubat & Ampun ──────────────────────────────────
  {
    id: 'taubat-yunus',
    categoryId: 'taubat',
    titleMs: 'Tasbih Nabi Yunus',
    arabic: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    translationMs: 'Tiada tuhan melainkan Engkau, Maha Suci Engkau; sesungguhnya aku termasuk dalam kalangan orang-orang yang menzalimi diri sendiri.',
    source: 'Al-Quran (Al-Anbiya 21:87)',
    isQuran: true,
  },
  {
    id: 'taubat-adam',
    categoryId: 'taubat',
    titleMs: 'Doa Taubat Nabi Adam',
    arabic: 'رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    translationMs: 'Wahai Tuhan kami, kami telah menzalimi diri kami sendiri; jika Engkau tidak mengampuni kami dan memberi rahmat kepada kami, nescaya kami menjadi orang yang rugi.',
    source: 'Al-Quran (Al-A’raf 7:23)',
    isQuran: true,
  },

  // ── 19. Perasaan: Marah & Sabar ───────────────────────────────────
  {
    id: 'marah-istiadah',
    categoryId: 'marah',
    titleMs: 'Ketika Dilanda Kemarahan',
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    translationMs: 'Aku berlindung dengan Allah daripada syaitan yang direjam.',
    source: 'Sahih al-Bukhari & Muslim',
  },
  {
    id: 'marah-mohon-sabar',
    categoryId: 'marah',
    titleMs: 'Memohon Kesabaran & Keteguhan',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا',
    translationMs: 'Wahai Tuhan kami, limpahkanlah kesabaran ke atas kami dan teguhkanlah langkah kami.',
    source: 'Al-Quran (Al-Baqarah 2:250)',
    isQuran: true,
  },

  // ── 20. Perasaan: Takut & Tenang ──────────────────────────────────
  {
    id: 'takut-perlindungan',
    categoryId: 'takut',
    titleMs: 'Berlindung Dari Kejahatan Makhluk',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translationMs: 'Aku berlindung dengan kalimat Allah yang sempurna daripada kejahatan segala apa yang Dia ciptakan.',
    source: 'Sahih Muslim',
  },
  {
    id: 'takut-rahmat',
    categoryId: 'takut',
    titleMs: 'Memohon Rahmat & Pertolongan',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
    translationMs: 'Wahai Yang Maha Hidup, wahai Yang Maha Kekal Menguruskan makhluk-Nya, dengan rahmat-Mu aku memohon pertolongan.',
    source: 'Sunan at-Tirmizi',
  },
];

const CATEGORY_MAP = new Map<string, DuaCategory>(
  DUA_CATEGORIES.map((category) => [category.id, category]),
);

/**
 * Mengembalikan senarai kategori doa bagi kumpulan tab yang dipilih.
 */
export function getCategoriesByGroup(group: DuaTabGroup): DuaCategory[] {
  return DUA_CATEGORIES.filter((category) => category.group === group);
}

/**
 * Mengembalikan semua entri doa di dalam sesuatu kategori.
 */
export function getDuasByCategory(categoryId: string): DuaEntry[] {
  return DUA_ENTRIES.filter((entry) => entry.categoryId === categoryId);
}

/**
 * Carian tempatan pantas merentasi tajuk, terjemahan Melayu, teks Arab dan sumber.
 */
export function searchDuasLocal(query: string): DuaEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...DUA_ENTRIES];
  }

  return DUA_ENTRIES.filter((entry) => {
    const category = CATEGORY_MAP.get(entry.categoryId);
    return (
      entry.titleMs.toLowerCase().includes(normalized) ||
      entry.translationMs.toLowerCase().includes(normalized) ||
      entry.source.toLowerCase().includes(normalized) ||
      entry.arabic.includes(query.trim()) ||
      Boolean(category?.titleMs.toLowerCase().includes(normalized))
    );
  });
}

/**
 * Mengembalikan pertanyaan semantik Bahasa Melayu untuk kategori `perasaan`,
 * sedia digunakan terus oleh `searchQuranSemantic()`.
 */
export function getEmotionSearchQuery(categoryId: string): string | null {
  const category = CATEGORY_MAP.get(categoryId);
  if (!category || category.group !== 'perasaan') {
    return null;
  }
  return category.emotionQuery ?? null;
}
