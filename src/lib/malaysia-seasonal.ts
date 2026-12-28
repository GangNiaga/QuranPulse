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
  actions: SeasonalContextAction[]
}

export interface HijriDateInput {
  day: number
  month: number
  monthNameMs: string
  year: number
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
  const isFriday = date.getDay() === 5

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
