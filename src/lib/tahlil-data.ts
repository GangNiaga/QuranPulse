import { getMalaysiaDateString } from './jakim-service'
import {
  DEFAULT_WATERMARK_DOMAIN,
  OFFICIAL_WATERMARK_BRAND,
  buildWhatsAppShareUrl,
} from './verse-poster-canvas'

export type TahlilMode = 'ringkas' | 'lengkap'
export type ArwahPronoun = 'male' | 'female' | 'plural'

export interface ArwahEntry {
  id: string
  name: string
  relation?: string
  /** Tarikh pemergian (opsyenal, format YYYY-MM-DD, kalendar Asia/Kuala_Lumpur) */
  passedAwayDate?: string
}

export type ArwahMilestoneKind = 'day-7' | 'day-40' | 'day-100' | 'haul'
export type ArwahMilestoneStatus = 'today' | 'upcoming' | 'passed'

export interface ArwahMilestone {
  kind: ArwahMilestoneKind
  labelMs: string
  dateStr: string // YYYY-MM-DD (MYT)
  daysDelta: number // 0 = today, >0 = in N days, <0 = N days ago
  status: ArwahMilestoneStatus
  haulYear?: number
}

export interface ArwahReminderSummary {
  passedAwayDate: string
  daysSincePassing: number
  milestones: ArwahMilestone[]
  nextUpcoming: ArwahMilestone | null
}

export interface TahlilStep {
  id: string
  order: number
  title: string
  subtitle?: string
  arabic: string
  rumi: string
  translationMs: string
  repeatRingkas: number
  repeatLengkap: number
  modes: TahlilMode[]
  /** Ayat Al-Quran tidak dipaparkan dalam tulisan Rumi selaras Perkara 6(d) Garis Panduan JAKIM 2024 */
  isQuranVerse?: boolean
  isDoaArwah?: boolean
}

export const ARWAH_PRONOUN_OPTIONS: Array<{
  id: ArwahPronoun
  label: string
  arabicHint: string
}> = [
  { id: 'male', label: 'Lelaki (Arwah Bapa / Datuk)', arabicHint: 'لَهُ / وَارْحَمْهُ' },
  { id: 'female', label: 'Perempuan (Arwah Ibu / Nenek)', arabicHint: 'لَهَا / وَارْحَمْهَا' },
  { id: 'plural', label: 'Jamak (Ibu Bapa & Muslimin)', arabicHint: 'لَهُمْ / وَارْحَمْهُمْ' },
]

export function buildDoaArwahArabic(pronoun: ArwahPronoun): string {
  if (pronoun === 'male') {
    return 'اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ وَوَسِّعْ مَدْخَلَهُ، وَاجْعَلْ قَبْرَهُ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ، وَلَا تَجْعَلْ قَبْرَهُ حُفْرَةً مِنْ حُفَرِ النِّيرَانِ.'
  }
  if (pronoun === 'female') {
    return 'اللَّهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا وَعَافِهَا وَاعْفُ عَنْهَا، وَأَكْرِمْ نُزُلَهَا وَوَسِّعْ مَدْخَلَهَا، وَاجْعَلْ قَبْرَهَا رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ، وَلَا تَجْعَلْ قَبْرَهَا حُفْرَةً مِنْ حُفَرِ النِّيرَانِ.'
  }
  return 'اللَّهُمَّ اغْفِرْ لَهُمْ وَارْحَمْهُمْ وَعَافِهِمْ وَاعْفُ عَنْهُمْ، وَأَكْرِمْ نُزُلَهُمْ وَوَسِّعْ مَدْخَلَهُمْ، وَاجْعَلْ قُبُورَهُمْ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ، وَلَا تَجْعَلْ قُبُورَهُمْ حُفْرَةً مِنْ حُفَرِ النِّيرَانِ.'
}

export function buildDoaArwahRumi(pronoun: ArwahPronoun): string {
  if (pronoun === 'male') {
    return "Allahummaghfir lahu warhamhu wa 'afihi wa'fu 'anhu, wa akrim nuzulahu wa wassi' madkhalahu, waj'al qabrahu raudatan min riyadhil-jannah, wa la taj'al qabrahu hufratan min hufarin-niran."
  }
  if (pronoun === 'female') {
    return "Allahummaghfir laha warhamha wa 'afiha wa'fu 'anha, wa akrim nuzulaha wa wassi' madkhalaha, waj'al qabraha raudatan min riyadhil-jannah, wa la taj'al qabraha hufratan min hufarin-niran."
  }
  return "Allahummaghfir lahum warhamhum wa 'afihim wa'fu 'anhum, wa akrim nuzulahum wa wassi' madkhalahum, waj'al quburahum raudatan min riyadhil-jannah, wa la taj'al quburahum hufratan min hufarin-niran."
}

export function buildDoaArwahTranslation(pronoun: ArwahPronoun, names: string[]): string {
  const cleanNames = names.map((n) => n.trim()).filter(Boolean)
  const targetLabel =
    cleanNames.length > 0
      ? cleanNames.join(', ')
      : pronoun === 'male'
        ? 'Allahyarham'
        : pronoun === 'female'
          ? 'Allahyarhamah'
          : 'kedua-dua ibu bapa, keluarga serta seluruh muslimin dan muslimat'

  return `Ya Allah, ampunilah ${targetLabel}, rahmatilah, sejahterakanlah serta maafkanlah kesalahan mereka. Muliakanlah tempat persinggahan mereka, luaskanlah kubur mereka, dan jadikanlah ia sebahagian daripada taman-taman syurga.`
}

// ─── Rumah Arwah Keluarga: MYT Milestone Helpers (Hari ke-7, 40, 100 & Haul) ──

function parseCalendarDate(dateStr: string): { year: number; month: number; day: number } | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

function formatCalendarDateUTC(utcMs: number): string {
  const d = new Date(utcMs)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toUtcDayMs(parts: { year: number; month: number; day: number }): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

function addCalendarDays(
  parts: { year: number; month: number; day: number },
  days: number
): { dateStr: string; utcMs: number } {
  const utcMs = toUtcDayMs(parts) + days * 86_400_000
  return { dateStr: formatCalendarDateUTC(utcMs), utcMs }
}

function getDaysInMonthUTC(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function resolveMilestoneStatus(daysDelta: number): ArwahMilestoneStatus {
  if (daysDelta === 0) return 'today'
  return daysDelta > 0 ? 'upcoming' : 'passed'
}

/**
 * Computes local Rumah Arwah Keluarga milestone reminders (Hari ke-7, Hari ke-40,
 * Hari ke-100, and yearly Haul) using Asia/Kuala_Lumpur (UTC+8) calendar date.
 */
export function computeArwahMilestones(
  passedAwayDate?: string,
  referenceDate: Date = new Date()
): ArwahReminderSummary | null {
  if (!passedAwayDate) return null
  const passParts = parseCalendarDate(passedAwayDate)
  if (!passParts) return null

  const todayStr = getMalaysiaDateString(referenceDate)
  const todayParts = parseCalendarDate(todayStr)
  if (!todayParts) return null

  const passMs = toUtcDayMs(passParts)
  const todayMs = toUtcDayMs(todayParts)
  const daysSincePassing = Math.round((todayMs - passMs) / 86_400_000)

  const fixedMilestones: Array<{ kind: 'day-7' | 'day-40' | 'day-100'; labelMs: string; offsetDays: number }> = [
    { kind: 'day-7', labelMs: 'Hari ke-7', offsetDays: 7 },
    { kind: 'day-40', labelMs: 'Hari ke-40', offsetDays: 40 },
    { kind: 'day-100', labelMs: 'Hari ke-100', offsetDays: 100 },
  ]

  const milestones: ArwahMilestone[] = fixedMilestones.map(({ kind, labelMs, offsetDays }) => {
    const target = addCalendarDays(passParts, offsetDays)
    const daysDelta = Math.round((target.utcMs - todayMs) / 86_400_000)
    return {
      kind,
      labelMs,
      dateStr: target.dateStr,
      daysDelta,
      status: resolveMilestoneStatus(daysDelta),
    }
  })

  // Compute current/next yearly Haul (Ulang Tahun Pemergian)
  let haulYear = Math.max(1, todayParts.year - passParts.year)
  const buildHaulMs = (yearNum: number) => {
    const targetYear = passParts.year + yearNum
    const clampedDay = Math.min(passParts.day, getDaysInMonthUTC(targetYear, passParts.month))
    const utcMs = Date.UTC(targetYear, passParts.month - 1, clampedDay)
    return { utcMs, dateStr: formatCalendarDateUTC(utcMs) }
  }

  let haulTarget = buildHaulMs(haulYear)
  if (haulTarget.utcMs < todayMs) {
    haulYear += 1
    haulTarget = buildHaulMs(haulYear)
  }

  const haulDelta = Math.round((haulTarget.utcMs - todayMs) / 86_400_000)
  milestones.push({
    kind: 'haul',
    labelMs: `Haul (Tahun ke-${haulYear})`,
    dateStr: haulTarget.dateStr,
    daysDelta: haulDelta,
    status: resolveMilestoneStatus(haulDelta),
    haulYear,
  })

  const upcomingSorted = milestones
    .filter((m) => m.status === 'today' || m.status === 'upcoming')
    .sort((a, b) => a.daysDelta - b.daysDelta)

  return {
    passedAwayDate: formatCalendarDateUTC(passMs),
    daysSincePassing,
    milestones,
    nextUpcoming: upcomingSorted[0] ?? null,
  }
}

export function formatMalaysiaDisplayDate(dateStr: string): string {
  const parts = parseCalendarDate(dateStr)
  if (!parts) return dateStr
  const monthsMs = [
    'Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun',
    'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis',
  ]
  return `${parts.day} ${monthsMs[parts.month - 1]} ${parts.year}`
}

export function formatMilestoneCountdownMs(milestone: ArwahMilestone): string {
  if (milestone.status === 'today') return 'Hari Ini'
  if (milestone.status === 'upcoming') {
    return milestone.daysDelta === 1 ? 'Esok' : `${milestone.daysDelta} hari lagi`
  }
  const ago = Math.abs(milestone.daysDelta)
  return `${ago} hari lalu`
}

export const TAHLIL_STEPS: TahlilStep[] = [
  {
    id: 'pembukaan-fatihah',
    order: 1,
    title: 'Pembukaan & Hadiah Al-Fatihah',
    subtitle: 'Niat hadiah pahala kepada Nabi SAW, ibu bapa & arwah',
    arabic:
      'إِلَى حَضْرَةِ النَّبِيِّ الْمُصْطَفَى مُحَمَّدٍ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ وَعَلَى آلِهِ وَأَصْحَابِهِ، ثُمَّ إِلَى أَرْوَاحِ آبَائِنَا وَأُمَّهَاتِنَا وَأَهْلِ قُبُورِ الْمُسْلِمِينَ، شَيْءٌ لِلَّهِ لَهُمُ الْفَاتِحَةُ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    rumi:
      "Ila hadratin-nabiyyil-mustafa Muhammadin sallallahu 'alaihi wasallam wa 'ala alihi wa ashabihi, thumma ila arwahi aba'ina wa ummahatina wa ahli quburil-muslimin, syai'un lillahi lahumul-Fatihah. (Baca Surah Al-Fatihah hingga akhir).",
    translationMs:
      'Kepada junjungan Nabi Muhammad SAW, ahli keluarga dan sahabat Baginda, serta roh ibu bapa dan ahli kubur sekalian muslimin — Al-Fatihah.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'al-ikhlas',
    order: 2,
    title: 'Surah Al-Ikhlas & Takbir Tahlil',
    subtitle: 'Dibaca 3 kali, disusuli takbir selepas kali ke-3',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
    rumi:
      'Qul huwallahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakul lahu kufuwan ahad. (Diikuti: La ilaha illallahu wallahu akbar).',
    translationMs:
      'Katakanlah: Dialah Allah Yang Maha Esa. Allah tempat bergantung segala sesuatu. Dia tidak beranak dan tidak diperanakkan, dan tiada sesiapa pun yang setara dengan-Nya. Tiada Tuhan selain Allah dan Allah Maha Besar.',
    repeatRingkas: 3,
    repeatLengkap: 3,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'al-falaq',
    order: 3,
    title: 'Surah Al-Falaq & Takbir',
    subtitle: 'Surah 113 (1 kali)',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
    rumi:
      "Qul a'uzu birabbil-falaq. Min syarri ma khalaq. Wa min syarri ghasiqin iza waqab. Wa min syarrin-naffasati fil-'uqad. Wa min syarri hasidin iza hasad. La ilaha illallahu wallahu akbar.",
    translationMs:
      'Katakanlah: Aku berlindung kepada Tuhan yang menguasai waktu subuh, daripada kejahatan makhluk-Nya, malam apabila gelap gelita, tukang sihir, dan orang yang dengki apabila ia mendengki.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'an-nas',
    order: 4,
    title: 'Surah An-Nas & Takbir',
    subtitle: 'Surah 114 (1 kali)',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
    rumi:
      "Qul a'uzu birabbin-nas. Malikin-nas. Ilahin-nas. Min syarril-waswasil-khannas. Allazi yuwaswisu fi sudurin-nas. Minal-jinnati wan-nas. La ilaha illallahu wallahu akbar.",
    translationMs:
      'Katakanlah: Aku berlindung kepada Tuhan manusia, Raja manusia, Sembahan manusia, daripada kejahatan bisikan syaitan yang tersembunyi dari kalangan jin dan manusia.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'baqarah-1-5',
    order: 5,
    title: 'Permulaan Surah Al-Baqarah (1–5)',
    subtitle: 'Disusuli selepas bacaan Al-Fatihah',
    arabic:
      'الم ۝ ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ هُدًى لِلْمُتَّقِينَ ۝ الَّذِينَ يُؤْمِنُونَ بِالْغَيْبِ وَيُقِيمُونَ الصَّلَاةَ وَمِمَّا رَزَقْنَاهُمْ يُنْفِقُونَ ۝ وَالَّذِينَ يُؤْمِنُونَ بِمَا أُنْزِلَ إِلَيْكَ وَمَا أُنْزِلَ مِنْ قَبْلِكَ وَبِالْآخِرَةِ هُمْ يُوقِنُونَ ۝ أُولَٰئِكَ عَلَىٰ هُدًى مِنْ رَبِّهِمْ وَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
    rumi:
      "Alif Lam Mim. Zalikal-kitabu la raiba fihi hudal lil-muttaqin. Allazina yu'minuna bil-ghaibi wa yuqimunas-salata wa mimma razaqnahum yunfiqun. Wallazina yu'minuna bima unzila ilaika wa ma unzila min qablika wa bil-akhirati hum yuqinun. Ula'ika 'ala hudam mir rabbihim wa ula'ika humul-muflihun.",
    translationMs:
      'Kitab Al-Quran ini tiada keraguan padanya, menjadi petunjuk bagi orang yang bertakwa — mereka itulah yang tetap mendapat petunjuk dan mereka itulah orang yang berjaya.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'baqarah-163-kursi',
    order: 6,
    title: 'Al-Baqarah 163 & Ayat Kursi (255)',
    subtitle: 'Ayat keagungan tauhid & perlindungan',
    arabic:
      'وَإِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ لَا إِلَٰهَ إِلَّا هُوَ الرَّحْمَٰنُ الرَّحِيمُ ۝ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ وَلَا يَئُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    rumi:
      "Wa ilahukum ilahuw wahid, la ilaha illa huwar-rahmanur-rahim. Allahu la ilaha illa huwal-hayyul-qayyum, la ta'khuzuhu sinatuw wa la naum...",
    translationMs:
      'Dan Tuhan kamu ialah Tuhan Yang Maha Esa. Allah, tiada Tuhan selain Dia, Yang Hidup kekal lagi terus menerus mengurus makhluk-Nya; tidak mengantuk dan tidak tidur; milik-Nya segala di langit dan di bumi.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'baqarah-284-286',
    order: 7,
    title: 'Penutup Surah Al-Baqarah (284–286)',
    subtitle: 'Bacaan tahlil lengkap & doa keampunan',
    arabic:
      'لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ ... لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    rumi:
      "Lillahi ma fis-samawati wa ma fil-ard... La yukallifullahu nafsan illa wus'aha. Rabbana la tu'akhizna in nasina au akhta'na... Wa'fu 'anna waghfir lana warhamna, anta maulana fansurna 'alal-qaumil-kafirin.",
    translationMs:
      'Allah tidak membebani seseorang melainkan sesuai kesanggupannya. Ya Tuhan kami, maafkanlah kami, ampunilah kami, dan rahmatilah kami. Engkaulah Penolong kami.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'hud-ahzab',
    order: 8,
    title: 'Ayat Rahmat (Hud 73) & Selawat Al-Ahzab (56)',
    subtitle: 'Dibaca dalam susunan Tahlil Lengkap',
    arabic:
      'رَحْمَتُ اللَّهِ وَبَرَكَاتُهُ عَلَيْكُمْ أَهْلَ الْبَيْتِ إِنَّهُ حَمِيدٌ مَجِيدٌ ۝ إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا',
    rumi:
      "Rahmatullahi wa barakatuhu 'alaikum ahlal-bait innahu hamidum majid. Innallaha wa mala'ikatahu yusalluna 'alan-nabiyy, ya ayyuhallazina amanu sallu 'alaihi wa sallimu taslima.",
    translationMs:
      'Rahmat Allah dan keberkatan-Nya dicurahkan atas kamu. Sesungguhnya Allah dan para malaikat-Nya berselawat ke atas Nabi; wahai orang beriman, berselawatlah ke atasnya.',
    repeatRingkas: 1,
    repeatLengkap: 3,
    modes: ['lengkap'],
    isQuranVerse: true,
  },
  {
    id: 'selawat-nabi',
    order: 9,
    title: 'Selawat ke atas Nabi SAW',
    subtitle: 'Dibaca 3 kali',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ',
    rumi: "Allahumma salli 'ala Sayyidina Muhammadin wa 'ala ali Sayyidina Muhammad.",
    translationMs: 'Ya Allah, limpahkanlah selawat ke atas junjungan kami Nabi Muhammad SAW dan ahli keluarga Baginda.',
    repeatRingkas: 3,
    repeatLengkap: 3,
    modes: ['ringkas', 'lengkap'],
  },
  {
    id: 'hasbunallah-hauqalah',
    order: 10,
    title: 'Hasbunallah & Hauqalah',
    subtitle: 'Zikir tawakal dan penyerahan diri kepada Allah',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ نِعْمَ الْمَوْلَى وَنِعْمَ النَّصِيرُ ۝ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    rumi: "Hasbunallahu wa ni'mal-wakil, ni'mal-maula wa ni'man-nasir. Wa la haula wa la quwwata illa billahil-'aliyyil-'azim.",
    translationMs: 'Cukuplah Allah sebagai Penolong kami dan Dialah sebaik-baik Pelindung. Tiada daya dan kekuatan melainkan dengan izin Allah Yang Maha Tinggi lagi Maha Agung.',
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['lengkap'],
  },
  {
    id: 'istighfar',
    order: 11,
    title: 'Istighfar',
    subtitle: 'Memohon keampunan (3 kali)',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
    rumi: "Astaghfirullahal-'azim.",
    translationMs: 'Aku memohon ampun kepada Allah Yang Maha Agung.',
    repeatRingkas: 3,
    repeatLengkap: 3,
    modes: ['ringkas', 'lengkap'],
  },
  {
    id: 'zikir-tahlil',
    order: 12,
    title: 'Zikir Tahlil Utama',
    subtitle: '10× (Ringkas) atau 33× (Lengkap), diakhiri kalimah syahadah',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    rumi: 'La ilaha illallah (Diakhiri: La ilaha illallahu Muhammadur-rasulullah sallallahu \'alaihi wasallam).',
    translationMs: 'Tiada Tuhan yang berhak disembah melainkan Allah (dan Nabi Muhammad itu pesuruh Allah).',
    repeatRingkas: 10,
    repeatLengkap: 33,
    modes: ['ringkas', 'lengkap'],
  },
  {
    id: 'doa-arwah',
    order: 13,
    title: 'Doa Arwah & Doa Selamat',
    subtitle: 'Doa penutup menghadiahkan pahala & memohon keampunan buat arwah',
    arabic: buildDoaArwahArabic('plural'),
    rumi: buildDoaArwahRumi('plural'),
    translationMs: buildDoaArwahTranslation('plural', []),
    repeatRingkas: 1,
    repeatLengkap: 1,
    modes: ['ringkas', 'lengkap'],
    isDoaArwah: true,
  },
]

export function getTahlilStepsForMode(mode: TahlilMode): TahlilStep[] {
  return TAHLIL_STEPS.filter((step) => step.modes.includes(mode)).map((step) =>
    step.isQuranVerse ? { ...step, rumi: '' } : step
  )
}

export function getStepTargetRepeat(step: TahlilStep, mode: TahlilMode): number {
  return mode === 'ringkas' ? step.repeatRingkas : step.repeatLengkap
}

export function buildArwahPosterPayload(arwahList: ArwahEntry[], pronoun: ArwahPronoun) {
  const names = arwahList.map((a) => a.name.trim()).filter(Boolean)
  const dedication =
    names.length > 0
      ? `Al-Fatihah & Doa buat ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` & ${names.length - 3} lagi` : ''}`
      : 'Al-Fatihah buat ibu bapa, keluarga & seluruh muslimin'

  return {
    eyebrow: 'TAHLIL & DOA ARWAH',
    arabic: buildDoaArwahArabic(pronoun),
    translationMs: buildDoaArwahTranslation(pronoun, names),
    reference: 'Doa Arwah · Tahlil Malaysia',
    dedication,
    watermarkBrand: OFFICIAL_WATERMARK_BRAND,
  }
}

export function buildAlFatihahPosterPayload(arwahList: ArwahEntry[]) {
  const names = arwahList.map((a) => a.name.trim()).filter(Boolean)
  const dedication =
    names.length > 0
      ? `Hadiah Al-Fatihah buat ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` & ${names.length - 3} lagi` : ''}`
      : 'Hadiah Al-Fatihah buat ibu bapa, keluarga & seluruh muslimin'

  return {
    eyebrow: 'AL-FATIHAH · RUMAH ARWAH',
    arabic:
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ۝ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ ۝ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ۝ مَـٰلِكِ يَوْمِ ٱلدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ ۝ صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
    translationMs:
      'Dengan nama Allah Yang Maha Pemurah lagi Maha Mengasihani. Segala puji bagi Allah Tuhan sekalian alam. Semoga pahala bacaan Al-Fatihah ini dihadiahkan kepada arwah yang dikasihi.',
    reference: 'Surah Al-Fatihah (1:1–7)',
    dedication,
    watermarkBrand: OFFICIAL_WATERMARK_BRAND,
  }
}

export function buildWhatsAppDoaArwahMessage(
  arwahList: ArwahEntry[],
  pronoun: ArwahPronoun,
  referenceDate: Date = new Date()
): string {
  const names = arwahList.map((a) => a.name.trim()).filter(Boolean)
  const targetLine =
    names.length > 0
      ? `Marilah kita bersama-sama menghadiahkan Al-Fatihah dan Doa Arwah buat ${names.join(', ')}.`
      : 'Marilah kita bersama-sama menghadiahkan Al-Fatihah dan Doa Arwah buat ibu bapa, keluarga serta seluruh muslimin dan muslimat yang telah kembali ke rahmatullah.'

  const milestoneLines: string[] = []
  for (const entry of arwahList) {
    if (!entry.passedAwayDate) continue
    const summary = computeArwahMilestones(entry.passedAwayDate, referenceDate)
    if (!summary?.nextUpcoming) continue
    const next = summary.nextUpcoming
    if (next.status === 'today' || next.daysDelta <= 7) {
      milestoneLines.push(
        `• ${entry.name}: ${next.labelMs} (${formatMalaysiaDisplayDate(next.dateStr)} — ${formatMilestoneCountdownMs(next)})`
      )
    }
  }

  const lines = [
    'Assalamualaikum warahmatullahi wabarakatuh.',
    '',
    targetLine,
    ...(milestoneLines.length > 0 ? ['', 'Peringatan Rumah Arwah:', ...milestoneLines] : []),
    '',
    buildDoaArwahArabic(pronoun),
    '',
    `"${buildDoaArwahTranslation(pronoun, names)}"`,
    '',
    'Al-Fatihah.',
    `— ${OFFICIAL_WATERMARK_BRAND} (${DEFAULT_WATERMARK_DOMAIN})`,
  ]

  return lines.join('\n')
}

export function buildWhatsAppDoaArwahUrl(
  arwahList: ArwahEntry[],
  pronoun: ArwahPronoun,
  referenceDate: Date = new Date()
): string {
  return buildWhatsAppShareUrl(buildWhatsAppDoaArwahMessage(arwahList, pronoun, referenceDate))
}
