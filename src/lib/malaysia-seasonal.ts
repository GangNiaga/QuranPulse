// ─── QuranPulse Malaysia Seasonal & Friday Context Engine ──────────────
// Pure, deterministic context selector for Malaysian Islamic calendar moments
// (Ramadhan, Hari Jumaat, Syawal Puasa 6, Awal Zulhijjah, & Daily Tabayyun).

export type SeasonalContextKind = 'friday' | 'ramadhan' | 'syawal' | 'zulhijjah' | 'daily'

export type IbadahDeepLinkView =
  | 'hadith'
  | 'khutbah'
  | 'prayer'
  | 'tracker'
  | 'tasbih'
  | 'tahlil'

export type SeasonalActionTarget =
  | { type: 'quran'; surahId?: number; ayah?: number }
  | { type: 'ibadah'; view: IbadahDeepLinkView }

export interface SeasonalContextAction {
  id: string
  label: string
  target: SeasonalActionTarget
  href: string
}

export interface SeasonalContextCard {
  kind: SeasonalContextKind
  badge: string
  title: string
  subtitle: string
  isFriday: boolean
  fridayNote?: string
  istiwaAzamNote?: string
  actions: SeasonalContextAction[]
}

export interface HijriDateInput {
  day: number
  month: number
  monthNameMs: string
  year: number
}

export interface IstiwaAzamEvent {
  month: number
  day: number
  leapYearDay: number
  timeMyt: string
  labelMs: string
  guideMs: string
}

/**
 * Tarikh & waktu rasmi Istiwa' A'zam (Rashdul Qibla) bagi semakan arah kiblat
 * dengan bayang matahari di Malaysia (Waktu Piawai Malaysia / SIRIM).
 */
export const ISTIWA_AZAM_DATES_MY: readonly IstiwaAzamEvent[] = [
  {
    month: 5,
    day: 28,
    leapYearDay: 27,
    timeMyt: '5:16 petang',
    labelMs: "Istiwa' A'zam Mei",
    guideMs:
      'Pacak objek tegak lurus di bawah cahaya matahari pada 5:16 petang (MYT). Garis bayang ke arah matahari menunjukkan arah kiblat tepat.',
  },
  {
    month: 7,
    day: 16,
    leapYearDay: 15,
    timeMyt: '5:28 petang',
    labelMs: "Istiwa' A'zam Julai",
    guideMs:
      'Pacak objek tegak lurus di bawah cahaya matahari pada 5:28 petang (MYT). Garis bayang ke arah matahari menunjukkan arah kiblat tepat.',
  },
]

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/**
 * Menentukan indeks hari dalam minggu mengikut zon masa Asia/Kuala_Lumpur
 * (0 = Ahad .. 5 = Jumaat .. 6 = Sabtu) supaya pengesanan Jumaat tepat.
 */
export function getMalaysiaWeekdayIndex(date: Date): number {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kuala_Lumpur',
      weekday: 'short',
    }).format(date)
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    }
    return map[weekday] ?? date.getDay()
  } catch {
    return date.getDay()
  }
}

function getMalaysiaMonthDayYear(date: Date): { year: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date)
    const year = Number(parts.find((p) => p.type === 'year')?.value)
    const month = Number(parts.find((p) => p.type === 'month')?.value)
    const day = Number(parts.find((p) => p.type === 'day')?.value)
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      return { year, month, day }
    }
  } catch {
    // Fallback to local Date fields
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  }
}

export interface IstiwaAzamReminder {
  event: IstiwaAzamEvent
  dateStr: string
  daysUntil: number
  isToday: boolean
  messageMs: string
}

/**
 * Mengembalikan peringatan Istiwa' A'zam apabila tarikh Malaysia semasa
 * berada dalam tetingkap `windowDays` hari sebelum atau pada hari kejadian.
 */
export function getIstiwaAzamReminder(
  date: Date,
  windowDays = 3
): IstiwaAzamReminder | null {
  const { year, month, day } = getMalaysiaMonthDayYear(date)
  const todayUtcMs = Date.UTC(year, month - 1, day)
  const leap = isLeapYear(year)

  for (const event of ISTIWA_AZAM_DATES_MY) {
    const targetDay = leap ? event.leapYearDay : event.day
    const targetUtcMs = Date.UTC(year, event.month - 1, targetDay)
    const daysUntil = Math.round((targetUtcMs - todayUtcMs) / 86_400_000)

    if (daysUntil >= 0 && daysUntil <= windowDays) {
      const mm = String(event.month).padStart(2, '0')
      const dd = String(targetDay).padStart(2, '0')
      const whenLabel =
        daysUntil === 0
          ? 'hari ini'
          : daysUntil === 1
            ? 'esok'
            : `dalam ${daysUntil} hari`
      return {
        event,
        dateStr: `${year}-${mm}-${dd}`,
        daysUntil,
        isToday: daysUntil === 0,
        messageMs: `${event.labelMs} (${whenLabel}, ${event.timeMyt} MYT): ${event.guideMs}`,
      }
    }
  }

  return null
}

const SURAH_AL_KAHFI_ACTION: SeasonalContextAction = {
  id: 'read-al-kahfi',
  label: 'Baca Surah Al-Kahfi',
  target: { type: 'quran', surahId: 18, ayah: 1 },
  href: '/?tab=quran&surah=18&ayah=1',
}

/**
 * Determines the active Malaysian Islamic seasonal / Friday context card.
 *
 * Priority order:
 * 1. Bulan Ramadhan (hijri.month === 9): returns Ramadhan context; when it also
 *    falls on Friday (date.getDay() === 5), sets `isFriday: true`, attaches a
 *    `fridayNote` reminder, and appends the Surah Al-Kahfi deep-link action.
 * 2. Hari Jumaat (date.getDay() === 5, outside Ramadhan): returns Friday Sunnah card.
 * 3. Bulan Syawal (hijri.month === 10): returns Puasa Sunat 6 Syawal card.
 * 4. Awal Zulhijjah (hijri.month === 12 && hijri.day >= 1 && hijri.day <= 13):
 *    returns 10 Hari Terbaik Zulhijjah & Hari Tasyrik card.
 * 5. Default daily: returns 1 Hari 1 Sunnah · Tabayyun card.
 */
export function getMalaysiaSeasonalContext(
  date: Date,
  hijri: HijriDateInput
): SeasonalContextCard {
  const isFriday = getMalaysiaWeekdayIndex(date) === 5
  const istiwaReminder = getIstiwaAzamReminder(date)
  const istiwaAzamNote = istiwaReminder?.messageMs

  // 1. Bulan Ramadhan (Hijri month 9)
  if (hijri.month === 9) {
    const actions: SeasonalContextAction[] = [
      {
        id: 'ramadhan-imsak-berbuka',
        label: 'Waktu Imsak/Berbuka',
        target: { type: 'ibadah', view: 'prayer' },
        href: '/?tab=ibadah&view=prayer',
      },
      {
        id: 'ramadhan-tadarus',
        label: 'Tadarus 30 Juz',
        target: { type: 'quran' },
        href: '/?tab=quran',
      },
      {
        id: 'ramadhan-tahlil',
        label: 'Tahlil & Doa Arwah',
        target: { type: 'ibadah', view: 'tahlil' },
        href: '/?tab=ibadah&view=tahlil',
      },
    ]

    if (isFriday) {
      actions.push(SURAH_AL_KAHFI_ACTION)
    }

    return {
      kind: 'ramadhan',
      badge: 'MOD RAMADHAN MALAYSIA',
      title: 'Ramadhan Kareem — Tadarus & Berbuka',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Semak waktu imsak, berbuka & sasaran tadarus harian`,
      isFriday,
      fridayNote: isFriday
        ? 'Jumaat di bulan Ramadhan · Hidupkan sunnah Surah Al-Kahfi, perbanyakkan selawat & dengarkan Khutbah Jumaat.'
        : undefined,
      ...(istiwaAzamNote ? { istiwaAzamNote } : {}),
      actions,
    }
  }

  // 2. Hari Jumaat (Sayyidul Ayyam)
  if (isFriday) {
    return {
      kind: 'friday',
      badge: 'SUNNAH HARI JUMAAT',
      title: 'Hidupkan Sunnah Hari Jumaat',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Sayyidul Ayyam — Al-Kahfi, khutbah & selawat`,
      isFriday: true,
      ...(istiwaAzamNote ? { istiwaAzamNote } : {}),
      actions: [
        SURAH_AL_KAHFI_ACTION,
        {
          id: 'friday-khutbah',
          label: 'Khutbah Jumaat JAKIM',
          target: { type: 'ibadah', view: 'khutbah' },
          href: '/?tab=ibadah&view=khutbah',
        },
        {
          id: 'friday-hadith',
          label: 'Selawat & Hadis Jumaat',
          target: { type: 'ibadah', view: 'hadith' },
          href: '/?tab=ibadah&view=hadith',
        },
      ],
    }
  }

  // 3. Bulan Syawal (Hijri month 10)
  if (hijri.month === 10) {
    return {
      kind: 'syawal',
      badge: 'SYAWAL · PUASA 6',
      title: 'Kejar Pahala Puasa Sunat 6 Syawal',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Ganjaran seumpama berpuasa sepanjang tahun`,
      isFriday: false,
      ...(istiwaAzamNote ? { istiwaAzamNote } : {}),
      actions: [
        {
          id: 'syawal-tracker',
          label: 'Jejak Puasa',
          target: { type: 'ibadah', view: 'tracker' },
          href: '/?tab=ibadah&view=tracker',
        },
        {
          id: 'syawal-hadith',
          label: 'Semak Hadis Syawal',
          target: { type: 'ibadah', view: 'hadith' },
          href: '/?tab=ibadah&view=hadith',
        },
      ],
    }
  }

  // 4. Awal Zulhijjah & Hari Tasyrik (Hijri month 12, days 1-13)
  if (hijri.month === 12 && hijri.day >= 1 && hijri.day <= 13) {
    return {
      kind: 'zulhijjah',
      badge: 'ZULHIJJAH · TAKBIR',
      title: '10 Hari Terbaik Zulhijjah & Arafah',
      subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Perbanyakkan takbir, tahmid, tahlil & puasa Arafah`,
      isFriday: false,
      ...(istiwaAzamNote ? { istiwaAzamNote } : {}),
      actions: [
        {
          id: 'zulhijjah-tasbih',
          label: 'Tasbih & Takbir',
          target: { type: 'ibadah', view: 'tasbih' },
          href: '/?tab=ibadah&view=tasbih',
        },
        {
          id: 'zulhijjah-prayer',
          label: 'Waktu Solat',
          target: { type: 'ibadah', view: 'prayer' },
          href: '/?tab=ibadah&view=prayer',
        },
      ],
    }
  }

  // 5. Default Daily · Tabayyun
  return {
    kind: 'daily',
    badge: '1 HARI 1 SUNNAH · TABAYYUN',
    title: 'Semak Hadis Sahih Sebelum Sebar',
    subtitle: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H · Amalkan tabayyun & hidupkan amalan sunnah harian`,
    isFriday: false,
    ...(istiwaAzamNote ? { istiwaAzamNote } : {}),
    actions: [
      {
        id: 'daily-hadith-tabayyun',
        label: 'Semak Hadis Viral',
        target: { type: 'ibadah', view: 'hadith' },
        href: '/?tab=ibadah&view=hadith',
      },
      {
        id: 'daily-tahlil',
        label: 'Tahlil & Doa Arwah',
        target: { type: 'ibadah', view: 'tahlil' },
        href: '/?tab=ibadah&view=tahlil',
      },
    ],
  }
}
