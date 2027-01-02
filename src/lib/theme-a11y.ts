/**
 * Utiliti tulen kontras warna WCAG 2.1, tema langit waktu solat 6-fasa,
 * penyelesai jadual waktu solat aktif, dan pengumuman kebolehcapaian.
 * Dipisahkan daripada komponen React untuk ujian unit deterministik.
 * (Nota: Tidak menyentuh globals.css.)
 */

export type ThemeId = 'dark' | 'sepia' | 'light' | 'contrast'

export type PrayerPhaseId = 'fajr' | 'syuruk' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export interface PrayerAtmosphere {
  phaseId: PrayerPhaseId
  phaseLabelMs: string
  gradient: string
  skyGlow: string
  horizonGlow: string
  hillBackColor: string
  hillFrontColor: string
  borderAccent: string
  cloudColor: string
  cloudOpacity: number
  starOpacity: number
  sunRayOpacity: number
  arcStart: string
  arcMid: string
  arcEnd: string
  orbFill: string
  orbRing: string
  trackStroke: string
  skylineStroke: string
  skylineFill: string
  domeFill: string
  phaseText: string
  primaryText: string
  secondaryText: string
  mutedText: string
  goldText: string
  stripBg: string
  stripBorder: string
  activeSlotBg: string
  activeSlotBorder: string
  isNight: boolean
}

export interface PrayerSlotVisual {
  phaseId: PrayerPhaseId
  background: string
  borderColor: string
  glowShadow: string
  iconColor: string
  labelColor: string
  timeColor: string
}

export const PRAYER_PHASE_ORDER: readonly {
  id: PrayerPhaseId
  name: string
  shortLabelMs: string
}[] = [
  { id: 'fajr', name: 'Subuh', shortLabelMs: 'Subuh' },
  { id: 'syuruk', name: 'Syuruk', shortLabelMs: 'Syuruk' },
  { id: 'dhuhr', name: 'Zohor', shortLabelMs: 'Zohor' },
  { id: 'asr', name: 'Asar', shortLabelMs: 'Asar' },
  { id: 'maghrib', name: 'Maghrib', shortLabelMs: 'Maghrib' },
  { id: 'isha', name: 'Isyak', shortLabelMs: 'Isyak' },
]

export interface ThemeIdentity {
  id: ThemeId
  label: string
  taglineMs: string
  fontSummary: string
  displayFontName: string
  bodyFontName: string
  arabicFontName: string
  swatches: [string, string, string]
}

export const THEME_IDENTITIES: Record<ThemeId, ThemeIdentity> = {
  dark: {
    id: 'dark',
    label: 'Gelap',
    taglineMs: 'Nusantara Malam · Tenang',
    fontSummary: 'Fraunces · Plus Jakarta · Amiri',
    displayFontName: 'Fraunces',
    bodyFontName: 'Plus Jakarta Sans',
    arabicFontName: 'Amiri',
    swatches: ['#0a1f1d', '#12312e', '#e2b34e'],
  },
  sepia: {
    id: 'sepia',
    label: 'Sepia',
    taglineMs: 'Mushaf Klasik · Kertas Hangat',
    fontSummary: 'Cormorant · Lora · Scheherazade',
    displayFontName: 'Cormorant Garamond',
    bodyFontName: 'Lora',
    arabicFontName: 'Scheherazade New',
    swatches: ['#f6efe0', '#fcf8ef', '#8a5805'],
  },
  light: {
    id: 'light',
    label: 'Terang',
    taglineMs: 'Siang Cerah · Kontemporari',
    fontSummary: 'Outfit · DM Sans · Noto Naskh',
    displayFontName: 'Outfit',
    bodyFontName: 'DM Sans',
    arabicFontName: 'Noto Naskh Arabic',
    swatches: ['#f6f8f7', '#ffffff', '#0f6b60'],
  },
  contrast: {
    id: 'contrast',
    label: 'Kontras',
    taglineMs: 'OLED AAA · Kejelasan Maksimum',
    fontSummary: 'Lexend · Noto Sans Arabic',
    displayFontName: 'Lexend',
    bodyFontName: 'Lexend',
    arabicFontName: 'Noto Sans Arabic',
    swatches: ['#05110f', '#0a1d1b', '#ffd666'],
  },
}

interface PhaseBase {
  phaseId: PrayerPhaseId
  phaseLabelMs: string
  isNight: boolean
  starOpacity: number
  sunRayOpacity: number
  cloudOpacity: number
  darkGradient: string
  darkSkyGlow: string
  darkHorizonGlow: string
  darkHills: [string, string]
  darkBorder: string
  sepiaGradient: string
  sepiaSkyGlow: string
  sepiaHorizonGlow: string
  sepiaHills: [string, string]
  lightGradient: string
  lightSkyGlow: string
  lightHorizonGlow: string
  lightHills: [string, string]
  contrastGradient: string
  contrastSkyGlow: string
  darkArc: [string, string, string, string]
  sepiaArc: [string, string, string, string]
  lightArc: [string, string, string, string]
  contrastArc: [string, string, string, string]
}

const PHASE_BASES: Record<PrayerPhaseId, PhaseBase> = {
  fajr: {
    phaseId: 'fajr',
    phaseLabelMs: 'Fajar Subuh',
    isNight: true,
    starOpacity: 0.72,
    sunRayOpacity: 0.08,
    cloudOpacity: 0.2,
    darkGradient: 'linear-gradient(155deg, #0D1736 0%, #222F58 38%, #5D3C59 72%, #8C514B 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 80% 60% at 78% 88%, rgba(246, 162, 118, 0.42) 0%, rgba(146, 164, 232, 0.18) 46%, transparent 78%)',
    darkHorizonGlow: '#F6A276',
    darkHills: ['#2A2542', '#17172C'],
    darkBorder: 'rgba(186, 178, 238, 0.28)',
    sepiaGradient: 'linear-gradient(155deg, #DFE0E8 0%, #EADCD5 45%, #ECCBB9 82%, #E5B99E 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 76% 58% at 78% 86%, rgba(214, 126, 86, 0.26) 0%, transparent 75%)',
    sepiaHorizonGlow: '#D67E56',
    sepiaHills: ['#C8B4A8', '#B89E90'],
    lightGradient: 'linear-gradient(155deg, #D8E2FA 0%, #EBE3F6 46%, #FBE5DC 82%, #FDEBD6 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 76% 58% at 78% 86%, rgba(246, 146, 108, 0.3) 0%, transparent 76%)',
    lightHorizonGlow: '#EB8B65',
    lightHills: ['#C8CBE3', '#B5BAD8'],
    contrastGradient: 'linear-gradient(155deg, #050C22 0%, #101A3B 54%, #2B1726 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 72% 55% at 78% 86%, rgba(255, 142, 96, 0.24) 0%, transparent 75%)',
    darkArc: ['#8DB5F0', '#F0BE72', '#F28A62', '#FBEAD6'],
    sepiaArc: ['#465C8C', '#8A5805', '#B83D12', '#8A5805'],
    lightArc: ['#3B5B9C', '#9E6114', '#C2410C', '#3B5B9C'],
    contrastArc: ['#7BB6FF', '#FFD666', '#FF7A45', '#FFFFFF'],
  },
  syuruk: {
    phaseId: 'syuruk',
    phaseLabelMs: 'Sinar Pagi',
    isNight: false,
    starOpacity: 0,
    sunRayOpacity: 0.3,
    cloudOpacity: 0.28,
    darkGradient: 'linear-gradient(155deg, #0E4556 0%, #186464 42%, #3D6C52 74%, #7A6128 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 76% 62% at 80% 30%, rgba(250, 210, 98, 0.44) 0%, rgba(108, 218, 206, 0.18) 50%, transparent 78%)',
    darkHorizonGlow: '#FAD262',
    darkHills: ['#1D4644', '#0F2B2B'],
    darkBorder: 'rgba(246, 204, 92, 0.3)',
    sepiaGradient: 'linear-gradient(155deg, #E2EFE8 0%, #EFE8CB 48%, #F2D8A0 85%, #E8C784 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 74% 58% at 80% 28%, rgba(232, 174, 48, 0.3) 0%, transparent 74%)',
    sepiaHorizonGlow: '#CC8E1E',
    sepiaHills: ['#C9C2A2', '#B7AE8B'],
    lightGradient: 'linear-gradient(155deg, #D2F1EE 0%, #EBF8EA 48%, #FEF0CC 86%, #FDE5B4 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 74% 58% at 80% 26%, rgba(248, 196, 72, 0.36) 0%, transparent 74%)',
    lightHorizonGlow: '#E6A222',
    lightHills: ['#BBE0D8', '#A6D1C8'],
    contrastGradient: 'linear-gradient(155deg, #06212A 0%, #0D302C 56%, #2C210B 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 70% 55% at 80% 28%, rgba(255, 214, 102, 0.24) 0%, transparent 74%)',
    darkArc: ['#7CE4D2', '#F6CE62', '#F27E3A', '#FAE086'],
    sepiaArc: ['#0F6B60', '#9A6306', '#B83D12', '#B83D12'],
    lightArc: ['#0F6B60', '#B4690E', '#C2410C', '#C2410C'],
    contrastArc: ['#52F2DF', '#FFD666', '#FF7A45', '#FFD666'],
  },
  dhuhr: {
    phaseId: 'dhuhr',
    phaseLabelMs: 'Tengah Hari',
    isNight: false,
    starOpacity: 0,
    sunRayOpacity: 0.24,
    cloudOpacity: 0.34,
    darkGradient: 'linear-gradient(155deg, #0A4675 0%, #13688C 44%, #1A7A88 76%, #0D4454 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 78% 64% at 62% 12%, rgba(142, 232, 252, 0.4) 0%, rgba(250, 226, 146, 0.16) 46%, transparent 78%)',
    darkHorizonGlow: '#8EE8FC',
    darkHills: ['#144E61', '#0B303E'],
    darkBorder: 'rgba(136, 228, 250, 0.3)',
    sepiaGradient: 'linear-gradient(155deg, #DDEAF0 0%, #EAE7D8 50%, #E7D9BD 88%, #DFCCA8 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 74% 58% at 62% 14%, rgba(68, 162, 198, 0.26) 0%, transparent 74%)',
    sepiaHorizonGlow: '#3D8BA8',
    sepiaHills: ['#BAC6C4', '#A7B5B3'],
    lightGradient: 'linear-gradient(155deg, #C7E8FC 0%, #DEF2FC 48%, #EEF8FD 82%, #F7FCFE 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 76% 60% at 62% 12%, rgba(56, 180, 240, 0.3) 0%, transparent 74%)',
    lightHorizonGlow: '#2998D6',
    lightHills: ['#B4D8EB', '#9EC9E0'],
    contrastGradient: 'linear-gradient(155deg, #062138 0%, #0A2E3A 56%, #051820 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 72% 56% at 62% 14%, rgba(82, 224, 255, 0.22) 0%, transparent 74%)',
    darkArc: ['#86E4F8', '#F2CE6E', '#F2823E', '#FAE086'],
    sepiaArc: ['#18647A', '#8A5805', '#B83D12', '#B83D12'],
    lightArc: ['#0B6E99', '#8A5600', '#C2410C', '#0B6E99'],
    contrastArc: ['#52E8FF', '#FFD666', '#FF7A45', '#FFD666'],
  },
  asr: {
    phaseId: 'asr',
    phaseLabelMs: 'Petang Asar',
    isNight: false,
    starOpacity: 0,
    sunRayOpacity: 0.32,
    cloudOpacity: 0.26,
    darkGradient: 'linear-gradient(155deg, #1E3E4A 0%, #4E4224 44%, #7A5021 76%, #402C18 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 78% 62% at 84% 46%, rgba(248, 184, 78, 0.46) 0%, rgba(238, 122, 56, 0.18) 50%, transparent 78%)',
    darkHorizonGlow: '#F8B84E',
    darkHills: ['#3B3522', '#211F16'],
    darkBorder: 'rgba(240, 186, 84, 0.34)',
    sepiaGradient: 'linear-gradient(155deg, #F6E0B4 0%, #EECF9C 48%, #E4BC82 84%, #D9AC6E 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 76% 58% at 84% 46%, rgba(220, 140, 36, 0.32) 0%, transparent 74%)',
    sepiaHorizonGlow: '#C97B1E',
    sepiaHills: ['#CEB083', '#BC9A6A'],
    lightGradient: 'linear-gradient(155deg, #FBE7C4 0%, #F8EED8 50%, #FBF5E6 84%, #FDF9F0 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 76% 58% at 84% 46%, rgba(242, 166, 56, 0.34) 0%, transparent 74%)',
    lightHorizonGlow: '#D98B26',
    lightHills: ['#E5CFA8', '#D6BC90'],
    contrastGradient: 'linear-gradient(155deg, #162228 0%, #2C1F0A 54%, #1A1308 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 72% 56% at 84% 46%, rgba(255, 200, 90, 0.24) 0%, transparent 74%)',
    darkArc: ['#E9BC56', '#F49C44', '#EA6232', '#F8CE70'],
    sepiaArc: ['#8A5805', '#A8560C', '#B83D12', '#8A5805'],
    lightArc: ['#9A6000', '#B85C0B', '#C2410C', '#9A6000'],
    contrastArc: ['#FFD666', '#FFA045', '#FF7A45', '#FFD666'],
  },
  maghrib: {
    phaseId: 'maghrib',
    phaseLabelMs: 'Senja Maghrib',
    isNight: false,
    starOpacity: 0.35,
    sunRayOpacity: 0.16,
    cloudOpacity: 0.28,
    darkGradient: 'linear-gradient(155deg, #1D1333 0%, #4E203C 38%, #8E372E 72%, #BD5A28 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 84% 58% at 78% 84%, rgba(252, 128, 66, 0.52) 0%, rgba(236, 182, 82, 0.22) 46%, transparent 78%)',
    darkHorizonGlow: '#FC8042',
    darkHills: ['#3A1A2C', '#220F1C'],
    darkBorder: 'rgba(248, 134, 78, 0.38)',
    sepiaGradient: 'linear-gradient(155deg, #E2D1D8 0%, #EBC7B8 48%, #E7B296 82%, #DC9F80 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 80% 56% at 78% 82%, rgba(214, 92, 52, 0.32) 0%, transparent 74%)',
    sepiaHorizonGlow: '#C4532E',
    sepiaHills: ['#C9A298', '#B68B80'],
    lightGradient: 'linear-gradient(155deg, #EBDDF2 0%, #F8DBD8 48%, #FDE0C8 82%, #FDEBD6 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 80% 56% at 78% 82%, rgba(242, 114, 68, 0.34) 0%, transparent 74%)',
    lightHorizonGlow: '#D95D34',
    lightHills: ['#DFC0BE', '#CFABA8'],
    contrastGradient: 'linear-gradient(155deg, #140922 0%, #2C0E1B 52%, #421B0C 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 76% 54% at 78% 82%, rgba(255, 126, 72, 0.28) 0%, transparent 74%)',
    darkArc: ['#F4C666', '#F47E42', '#D94626', '#FFA05C'],
    sepiaArc: ['#8A5805', '#B83D12', '#8F2912', '#B83D12'],
    lightArc: ['#9A5208', '#C2410C', '#9A2E14', '#C2410C'],
    contrastArc: ['#FFD666', '#FF8547', '#FF5722', '#FF8547'],
  },
  isha: {
    phaseId: 'isha',
    phaseLabelMs: 'Malam Isyak',
    isNight: true,
    starOpacity: 0.95,
    sunRayOpacity: 0,
    cloudOpacity: 0.12,
    darkGradient: 'linear-gradient(155deg, #050B1C 0%, #0B1B36 42%, #0E293B 76%, #081C21 100%)',
    darkSkyGlow: 'radial-gradient(ellipse 72% 58% at 82% 22%, rgba(132, 192, 242, 0.3) 0%, rgba(108, 214, 200, 0.12) 48%, transparent 76%)',
    darkHorizonGlow: '#84C0F2',
    darkHills: ['#0D2133', '#071320'],
    darkBorder: 'rgba(136, 192, 240, 0.28)',
    sepiaGradient: 'linear-gradient(155deg, #D9DAE4 0%, #E2DACB 50%, #DDD0B4 84%, #D4C3A0 100%)',
    sepiaSkyGlow: 'radial-gradient(ellipse 70% 54% at 82% 24%, rgba(76, 108, 156, 0.24) 0%, transparent 74%)',
    sepiaHorizonGlow: '#486692',
    sepiaHills: ['#B7B9C0', '#A4A7B0'],
    lightGradient: 'linear-gradient(155deg, #D6E1F3 0%, #E4EDF8 50%, #EFF5FA 84%, #F7FAFC 100%)',
    lightSkyGlow: 'radial-gradient(ellipse 70% 56% at 82% 24%, rgba(88, 134, 204, 0.26) 0%, transparent 74%)',
    lightHorizonGlow: '#4C76B8',
    lightHills: ['#BCCCE0', '#A8BCD4'],
    contrastGradient: 'linear-gradient(155deg, #030714 0%, #061322 56%, #030D0F 100%)',
    contrastSkyGlow: 'radial-gradient(ellipse 68% 52% at 82% 24%, rgba(114, 186, 255, 0.22) 0%, transparent 74%)',
    darkArc: ['#86C2F0', '#EECA74', '#86D6CC', '#F8EED8'],
    sepiaArc: ['#355178', '#8A5805', '#2D423E', '#152926'],
    lightArc: ['#2D548A', '#0F6B60', '#2E4844', '#0D2422'],
    contrastArc: ['#74C2FF', '#FFD666', '#52F2DF', '#FFFFFF'],
  },
}

/**
 * Mengurai rentetan "HH:MM" kepada jumlah minit sejak tengah malam (0..1439).
 */
export function parsePrayerMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':')
  const h = parseInt(hStr || '0', 10)
  const m = parseInt(mStr || '0', 10)
  if (Number.isNaN(h) || Number.isNaN(m)) return 0
  return (((h * 60 + m) % 1440) + 1440) % 1440
}

export interface ActivePrayerSchedule {
  currentPrayer: { name: string; time: string }
  nextPrayer: { name: string; time: string }
  phaseProgress: number
  minutesUntilNext: number
}

/**
 * Menentukan waktu solat semasa (untuk latar langit langsung), waktu seterusnya
 * (untuk kiraan detik), dan kemajuan fasa (4..96%).
 */
export function resolveActivePrayerSchedule(
  currentMinutes: number,
  prayerList: readonly { name: string; time: string }[]
): ActivePrayerSchedule {
  if (prayerList.length === 0) {
    return {
      currentPrayer: { name: 'Subuh', time: '05:55' },
      nextPrayer: { name: 'Syuruk', time: '07:10' },
      phaseProgress: 50,
      minutesUntilNext: 60,
    }
  }

  const normalizedNow = ((currentMinutes % 1440) + 1440) % 1440
  const mins = prayerList.map((p) => parsePrayerMinutes(p.time))

  let nextIdx = 0
  for (let i = 0; i < mins.length; i++) {
    if (normalizedNow < mins[i]) {
      nextIdx = i
      break
    }
    if (i === mins.length - 1) nextIdx = 0
  }

  const currentIdx = (nextIdx - 1 + prayerList.length) % prayerList.length
  const startMin = mins[currentIdx]
  const endMin = mins[nextIdx]

  let span = endMin - startMin
  if (span <= 0) span += 1440

  let elapsed = normalizedNow - startMin
  if (elapsed < 0) elapsed += 1440

  let minutesUntilNext = endMin - normalizedNow
  if (minutesUntilNext <= 0) minutesUntilNext += 1440

  const rawPercent = span > 0 ? (elapsed / span) * 100 : 50
  const phaseProgress = Math.max(4, Math.min(96, Math.round(rawPercent)))

  return {
    currentPrayer: prayerList[currentIdx],
    nextPrayer: prayerList[nextIdx],
    phaseProgress,
    minutesUntilNext,
  }
}

/**
 * Mengitar pratonton fasa langit: Auto -> 6 waktu solat -> kembali ke Auto.
 */
export function cyclePrayerPreviewPhase(current: PrayerPhaseId | null): PrayerPhaseId | null {
  if (current === null) return PRAYER_PHASE_ORDER[0].id
  const idx = PRAYER_PHASE_ORDER.findIndex((p) => p.id === current)
  if (idx === -1 || idx === PRAYER_PHASE_ORDER.length - 1) return null
  return PRAYER_PHASE_ORDER[idx + 1].id
}

/**
 * Mengembalikan palet langit masa nyata yang selaras dengan 4 tema QuranPulse.
 */
export function getPrayerAtmosphere(prayerName: string, themeId: ThemeId = 'dark'): PrayerAtmosphere {
  const normalized = prayerName.trim().toLowerCase()
  let base: PhaseBase = PHASE_BASES.isha
  if (normalized.includes('subuh') || normalized.includes('fajr')) base = PHASE_BASES.fajr
  else if (normalized.includes('syuruk') || normalized.includes('sunrise') || normalized.includes('dhuha')) base = PHASE_BASES.syuruk
  else if (normalized.includes('zohor') || normalized.includes('dhuhr') || normalized.includes('zuhur')) base = PHASE_BASES.dhuhr
  else if (normalized.includes('asar') || normalized.includes('asr')) base = PHASE_BASES.asr
  else if (normalized.includes('maghrib')) base = PHASE_BASES.maghrib

  if (themeId === 'sepia') {
    const [arcStart, arcMid, arcEnd, orbFill] = base.sepiaArc
    return {
      phaseId: base.phaseId,
      phaseLabelMs: base.phaseLabelMs,
      gradient: base.sepiaGradient,
      skyGlow: base.sepiaSkyGlow,
      horizonGlow: base.sepiaHorizonGlow,
      hillBackColor: base.sepiaHills[0],
      hillFrontColor: base.sepiaHills[1],
      borderAccent: 'rgba(138, 88, 5, 0.24)',
      cloudColor: '#FFFBF2',
      cloudOpacity: base.cloudOpacity,
      starOpacity: base.starOpacity * 0.45,
      sunRayOpacity: base.sunRayOpacity * 0.85,
      arcStart,
      arcMid,
      arcEnd,
      orbFill,
      orbRing: '#FCF8EF',
      trackStroke: '#152926',
      skylineStroke: '#4B5E59',
      skylineFill: '#E6D6B8',
      domeFill: '#8A5805',
      phaseText: '#0B564D',
      primaryText: '#152926',
      secondaryText: '#2D423E',
      mutedText: '#4B5E59',
      goldText: '#6E4402',
      stripBg: 'rgba(252, 248, 239, 0.72)',
      stripBorder: 'rgba(138, 88, 5, 0.22)',
      activeSlotBg: 'rgba(138, 88, 5, 0.16)',
      activeSlotBorder: '#B83D12',
      isNight: base.isNight,
    }
  }

  if (themeId === 'light') {
    const [arcStart, arcMid, arcEnd, orbFill] = base.lightArc
    return {
      phaseId: base.phaseId,
      phaseLabelMs: base.phaseLabelMs,
      gradient: base.lightGradient,
      skyGlow: base.lightSkyGlow,
      horizonGlow: base.lightHorizonGlow,
      hillBackColor: base.lightHills[0],
      hillFrontColor: base.lightHills[1],
      borderAccent: 'rgba(15, 107, 96, 0.2)',
      cloudColor: '#FFFFFF',
      cloudOpacity: Math.min(0.65, base.cloudOpacity * 2.1),
      starOpacity: base.starOpacity * 0.42,
      sunRayOpacity: base.sunRayOpacity * 0.9,
      arcStart,
      arcMid,
      arcEnd,
      orbFill,
      orbRing: '#FFFFFF',
      trackStroke: '#0F6B60',
      skylineStroke: '#0F6B60',
      skylineFill: '#D9ECE8',
      domeFill: '#0F6B60',
      phaseText: '#0F6B60',
      primaryText: '#0D2422',
      secondaryText: '#2E4844',
      mutedText: '#465D59',
      goldText: '#8A5600',
      stripBg: 'rgba(255, 255, 255, 0.74)',
      stripBorder: 'rgba(15, 107, 96, 0.18)',
      activeSlotBg: 'rgba(15, 107, 96, 0.13)',
      activeSlotBorder: '#C2410C',
      isNight: base.isNight,
    }
  }

  if (themeId === 'contrast') {
    const [arcStart, arcMid, arcEnd, orbFill] = base.contrastArc
    return {
      phaseId: base.phaseId,
      phaseLabelMs: base.phaseLabelMs,
      gradient: base.contrastGradient,
      skyGlow: base.contrastSkyGlow,
      horizonGlow: base.darkHorizonGlow,
      hillBackColor: '#0B161B',
      hillFrontColor: '#050C10',
      borderAccent: 'rgba(255, 255, 255, 0.26)',
      cloudColor: '#FFFFFF',
      cloudOpacity: base.cloudOpacity * 0.45,
      starOpacity: base.starOpacity,
      sunRayOpacity: base.sunRayOpacity * 0.6,
      arcStart,
      arcMid,
      arcEnd,
      orbFill,
      orbRing: '#FFFFFF',
      trackStroke: '#52F2DF',
      skylineStroke: '#52F2DF',
      skylineFill: '#05110F',
      domeFill: '#FFD666',
      phaseText: '#52F2DF',
      primaryText: '#FFFFFF',
      secondaryText: '#E8F4F1',
      mutedText: '#BDD4CE',
      goldText: '#FFD666',
      stripBg: 'rgba(5, 17, 15, 0.84)',
      stripBorder: 'rgba(255, 255, 255, 0.28)',
      activeSlotBg: 'rgba(255, 214, 102, 0.22)',
      activeSlotBorder: '#FF7A45',
      isNight: base.isNight,
    }
  }

  const [arcStart, arcMid, arcEnd, orbFill] = base.darkArc
  return {
    phaseId: base.phaseId,
    phaseLabelMs: base.phaseLabelMs,
    gradient: base.darkGradient,
    skyGlow: base.darkSkyGlow,
    horizonGlow: base.darkHorizonGlow,
    hillBackColor: base.darkHills[0],
    hillFrontColor: base.darkHills[1],
    borderAccent: base.darkBorder,
    cloudColor: '#F7EFE2',
    cloudOpacity: base.cloudOpacity,
    starOpacity: base.starOpacity,
    sunRayOpacity: base.sunRayOpacity,
    arcStart,
    arcMid,
    arcEnd,
    orbFill,
    orbRing: '#F7F1E3',
    trackStroke: '#C6E4DE',
    skylineStroke: '#C6E4DE',
    skylineFill: '#09181A',
    domeFill: '#E2B34E',
    phaseText: '#9CE5DA',
    primaryText: '#FBF7EE',
    secondaryText: '#E1ECE8',
    mutedText: '#B7CEC8',
    goldText: '#F4CE74',
    stripBg: 'rgba(6, 18, 22, 0.44)',
    stripBorder: 'rgba(255, 255, 255, 0.16)',
    activeSlotBg: 'rgba(244, 206, 116, 0.22)',
    activeSlotBorder: '#F26430',
    isNight: base.isNight,
  }
}

interface SlotPalette {
  phaseId: PrayerPhaseId
  dark: { defaultBg: string; currentBg: string; nextBg: string; accent: string; glow: string }
  sepia: { defaultBg: string; currentBg: string; nextBg: string; accent: string; glow: string }
  light: { defaultBg: string; currentBg: string; nextBg: string; accent: string; glow: string }
  contrast: { defaultBg: string; currentBg: string; nextBg: string; accent: string; glow: string }
}

const PRAYER_SLOT_PALETTES: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', SlotPalette> = {
  fajr: {
    phaseId: 'fajr',
    dark: {
      defaultBg: 'linear-gradient(165deg, rgba(28, 43, 92, 0.52) 0%, rgba(114, 68, 94, 0.36) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(44, 68, 138, 0.78) 0%, rgba(154, 86, 114, 0.68) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(64, 92, 168, 0.92) 0%, rgba(212, 116, 114, 0.84) 100%)',
      accent: '#F6AE99',
      glow: '0 6px 16px -4px rgba(232, 132, 126, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
    },
    sepia: {
      defaultBg: 'linear-gradient(165deg, rgba(226, 214, 212, 0.55) 0%, rgba(242, 224, 200, 0.52) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(210, 198, 222, 0.78) 0%, rgba(240, 212, 184, 0.74) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(196, 184, 222, 0.92) 0%, rgba(242, 196, 168, 0.88) 100%)',
      accent: '#63437D',
      glow: '0 5px 14px -4px rgba(99, 67, 125, 0.26), inset 0 1px 0 rgba(255, 252, 245, 0.85)',
    },
    light: {
      defaultBg: 'linear-gradient(165deg, rgba(228, 232, 250, 0.62) 0%, rgba(248, 230, 226, 0.58) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(208, 216, 248, 0.86) 0%, rgba(248, 214, 206, 0.82) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(192, 202, 248, 0.96) 0%, rgba(250, 202, 190, 0.92) 100%)',
      accent: '#4F46A8',
      glow: '0 5px 14px -4px rgba(79, 70, 168, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
    },
    contrast: {
      defaultBg: 'linear-gradient(165deg, rgba(24, 34, 72, 0.78) 0%, rgba(62, 32, 54, 0.68) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(36, 52, 108, 0.94) 0%, rgba(96, 46, 78, 0.86) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(48, 70, 140, 0.98) 0%, rgba(132, 58, 88, 0.94) 100%)',
      accent: '#FFB5A7',
      glow: '0 0 0 1px rgba(255, 181, 167, 0.65), 0 6px 14px -4px rgba(0, 0, 0, 0.55)',
    },
  },
  dhuhr: {
    phaseId: 'dhuhr',
    dark: {
      defaultBg: 'linear-gradient(165deg, rgba(18, 78, 114, 0.48) 0%, rgba(24, 112, 116, 0.34) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(24, 112, 158, 0.78) 0%, rgba(36, 152, 148, 0.66) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(34, 138, 188, 0.92) 0%, rgba(52, 178, 168, 0.84) 100%)',
      accent: '#7CE4F2',
      glow: '0 6px 16px -4px rgba(84, 210, 226, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
    },
    sepia: {
      defaultBg: 'linear-gradient(165deg, rgba(214, 232, 226, 0.56) 0%, rgba(238, 234, 210, 0.5) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(190, 222, 216, 0.82) 0%, rgba(232, 228, 198, 0.76) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(168, 214, 208, 0.94) 0%, rgba(226, 226, 188, 0.9) 100%)',
      accent: '#0B635B',
      glow: '0 5px 14px -4px rgba(11, 99, 91, 0.24), inset 0 1px 0 rgba(255, 252, 245, 0.85)',
    },
    light: {
      defaultBg: 'linear-gradient(165deg, rgba(216, 242, 252, 0.65) 0%, rgba(224, 246, 240, 0.58) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(188, 232, 250, 0.88) 0%, rgba(202, 240, 232, 0.82) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(164, 224, 250, 0.96) 0%, rgba(182, 236, 224, 0.92) 100%)',
      accent: '#026C94',
      glow: '0 5px 14px -4px rgba(2, 108, 148, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
    },
    contrast: {
      defaultBg: 'linear-gradient(165deg, rgba(10, 48, 72, 0.78) 0%, rgba(12, 66, 68, 0.68) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(14, 76, 112, 0.94) 0%, rgba(18, 98, 96, 0.88) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(18, 98, 142, 0.98) 0%, rgba(24, 128, 122, 0.94) 100%)',
      accent: '#52F2DF',
      glow: '0 0 0 1px rgba(82, 242, 223, 0.65), 0 6px 14px -4px rgba(0, 0, 0, 0.55)',
    },
  },
  asr: {
    phaseId: 'asr',
    dark: {
      defaultBg: 'linear-gradient(165deg, rgba(28, 66, 90, 0.48) 0%, rgba(124, 88, 36, 0.36) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(44, 92, 118, 0.78) 0%, rgba(168, 118, 42, 0.68) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(58, 114, 134, 0.92) 0%, rgba(212, 148, 48, 0.86) 100%)',
      accent: '#F6CF70',
      glow: '0 6px 16px -4px rgba(242, 186, 72, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
    },
    sepia: {
      defaultBg: 'linear-gradient(165deg, rgba(242, 228, 198, 0.6) 0%, rgba(236, 212, 168, 0.52) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(240, 220, 178, 0.84) 0%, rgba(232, 196, 138, 0.78) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(242, 210, 152, 0.96) 0%, rgba(232, 182, 108, 0.9) 100%)',
      accent: '#8A5200',
      glow: '0 5px 14px -4px rgba(138, 82, 0, 0.25), inset 0 1px 0 rgba(255, 252, 245, 0.85)',
    },
    light: {
      defaultBg: 'linear-gradient(165deg, rgba(252, 242, 214, 0.68) 0%, rgba(248, 228, 186, 0.6) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(252, 232, 184, 0.9) 0%, rgba(246, 212, 148, 0.84) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(252, 222, 154, 0.96) 0%, rgba(246, 198, 118, 0.92) 100%)',
      accent: '#9A5B00',
      glow: '0 5px 14px -4px rgba(154, 91, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
    },
    contrast: {
      defaultBg: 'linear-gradient(165deg, rgba(32, 54, 62, 0.78) 0%, rgba(78, 54, 14, 0.68) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(44, 78, 88, 0.94) 0%, rgba(116, 78, 18, 0.88) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(56, 98, 108, 0.98) 0%, rgba(148, 98, 22, 0.94) 100%)',
      accent: '#FFD666',
      glow: '0 0 0 1px rgba(255, 214, 102, 0.7), 0 6px 14px -4px rgba(0, 0, 0, 0.55)',
    },
  },
  maghrib: {
    phaseId: 'maghrib',
    dark: {
      defaultBg: 'linear-gradient(165deg, rgba(72, 34, 66, 0.52) 0%, rgba(148, 62, 42, 0.38) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(104, 44, 82, 0.8) 0%, rgba(196, 82, 46, 0.7) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(132, 52, 90, 0.94) 0%, rgba(236, 102, 52, 0.88) 100%)',
      accent: '#FF9A6C',
      glow: '0 6px 16px -4px rgba(242, 100, 48, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.26)',
    },
    sepia: {
      defaultBg: 'linear-gradient(165deg, rgba(240, 216, 204, 0.58) 0%, rgba(242, 208, 184, 0.52) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(236, 198, 184, 0.82) 0%, rgba(242, 190, 158, 0.78) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(234, 182, 166, 0.94) 0%, rgba(244, 174, 134, 0.9) 100%)',
      accent: '#B83D12',
      glow: '0 5px 14px -4px rgba(184, 61, 18, 0.26), inset 0 1px 0 rgba(255, 252, 245, 0.85)',
    },
    light: {
      defaultBg: 'linear-gradient(165deg, rgba(250, 226, 222, 0.66) 0%, rgba(252, 224, 204, 0.6) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(248, 208, 200, 0.88) 0%, rgba(252, 204, 174, 0.84) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(246, 192, 182, 0.96) 0%, rgba(252, 188, 148, 0.92) 100%)',
      accent: '#C2410C',
      glow: '0 5px 14px -4px rgba(194, 65, 12, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
    },
    contrast: {
      defaultBg: 'linear-gradient(165deg, rgba(58, 20, 42, 0.8) 0%, rgba(102, 34, 16, 0.7) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(88, 28, 58, 0.94) 0%, rgba(146, 48, 20, 0.88) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(114, 34, 68, 0.98) 0%, rgba(182, 62, 24, 0.94) 100%)',
      accent: '#FF8552',
      glow: '0 0 0 1px rgba(255, 133, 82, 0.72), 0 6px 14px -4px rgba(0, 0, 0, 0.55)',
    },
  },
  isha: {
    phaseId: 'isha',
    dark: {
      defaultBg: 'linear-gradient(165deg, rgba(12, 24, 52, 0.56) 0%, rgba(18, 52, 68, 0.42) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(22, 42, 86, 0.82) 0%, rgba(30, 82, 98, 0.72) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(32, 60, 118, 0.94) 0%, rgba(44, 112, 124, 0.86) 100%)',
      accent: '#9EC5FF',
      glow: '0 6px 16px -4px rgba(114, 166, 242, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
    },
    sepia: {
      defaultBg: 'linear-gradient(165deg, rgba(214, 222, 232, 0.56) 0%, rgba(226, 224, 212, 0.52) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(192, 206, 224, 0.82) 0%, rgba(212, 218, 208, 0.76) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(172, 192, 220, 0.94) 0%, rgba(198, 210, 202, 0.9) 100%)',
      accent: '#284A7E',
      glow: '0 5px 14px -4px rgba(40, 74, 126, 0.24), inset 0 1px 0 rgba(255, 252, 245, 0.85)',
    },
    light: {
      defaultBg: 'linear-gradient(165deg, rgba(218, 230, 248, 0.66) 0%, rgba(226, 238, 244, 0.6) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(192, 212, 244, 0.88) 0%, rgba(204, 228, 238, 0.84) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(170, 198, 242, 0.96) 0%, rgba(186, 220, 236, 0.92) 100%)',
      accent: '#264E8A',
      glow: '0 5px 14px -4px rgba(38, 78, 138, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
    },
    contrast: {
      defaultBg: 'linear-gradient(165deg, rgba(10, 20, 46, 0.82) 0%, rgba(14, 42, 56, 0.72) 100%)',
      currentBg: 'linear-gradient(165deg, rgba(18, 36, 78, 0.94) 0%, rgba(22, 68, 86, 0.88) 100%)',
      nextBg: 'linear-gradient(165deg, rgba(26, 52, 108, 0.98) 0%, rgba(30, 92, 112, 0.94) 100%)',
      accent: '#9EC5FF',
      glow: '0 0 0 1px rgba(158, 197, 255, 0.7), 0 6px 14px -4px rgba(0, 0, 0, 0.55)',
    },
  },
}

/**
 * Mengembalikan visual jubin mikro-langit bagi 5 waktu solat fardu
 * (Subuh, Zohor, Asar, Maghrib, Isyak) merentas 4 tema.
 */
export function getPrayerSlotVisual(
  prayerName: string,
  themeId: ThemeId = 'dark',
  state: 'default' | 'current' | 'next' = 'default'
): PrayerSlotVisual {
  const normalized = prayerName.trim().toLowerCase()
  let key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' = 'isha'
  if (normalized.includes('subuh') || normalized.includes('fajr')) key = 'fajr'
  else if (normalized.includes('zohor') || normalized.includes('dhuhr') || normalized.includes('zuhur')) key = 'dhuhr'
  else if (normalized.includes('asar') || normalized.includes('asr')) key = 'asr'
  else if (normalized.includes('maghrib')) key = 'maghrib'

  const palette = PRAYER_SLOT_PALETTES[key]
  const t = palette[themeId]
  const isLightFamily = themeId === 'light' || themeId === 'sepia'

  const background = state === 'next' ? t.nextBg : state === 'current' ? t.currentBg : t.defaultBg

  const borderColor =
    state === 'next'
      ? t.accent
      : state === 'current'
        ? isLightFamily
          ? 'rgba(15, 107, 96, 0.45)'
          : 'rgba(255, 255, 255, 0.36)'
        : isLightFamily
          ? 'rgba(15, 107, 96, 0.14)'
          : 'rgba(255, 255, 255, 0.12)'

  const glowShadow =
    state === 'next'
      ? t.glow
      : state === 'current'
        ? isLightFamily
          ? '0 3px 10px -3px rgba(15, 107, 96, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.8)'
          : '0 4px 12px -4px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
        : isLightFamily
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.72)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.08)'

  const labelColor =
    state === 'next'
      ? isLightFamily
        ? t.accent
        : '#FFF8E8'
      : state === 'current'
        ? t.accent
        : isLightFamily
          ? '#2E4844'
          : '#DCECE8'

  const timeColor = isLightFamily
    ? state === 'default'
      ? '#152926'
      : '#091A18'
    : state === 'default'
      ? '#EEF6F4'
      : '#FFFFFF'

  return {
    phaseId: palette.phaseId,
    background,
    borderColor,
    glowShadow,
    iconColor: t.accent,
    labelColor,
    timeColor,
  }
}

/**
 * Mengira kejelasan relatif WCAG 2.1 bagi kod warna heksadesimal 6-digit.
 */
export function getRelativeLuminance(hex: string): number {
  const cleaned = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    throw new Error(`Invalid hex color: ${hex}`)
  }
  const r = parseInt(cleaned.slice(0, 2), 16) / 255
  const g = parseInt(cleaned.slice(2, 4), 16) / 255
  const b = parseInt(cleaned.slice(4, 6), 16) / 255

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

/**
 * Mengira nisbah kontras WCAG 2.1 antara dua warna heksadesimal 6-digit (julat 1..21).
 */
export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = getRelativeLuminance(foregroundHex)
  const l2 = getRelativeLuminance(backgroundHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

/**
 * Token palet rujukan untuk pengesahan automatik WCAG AA/AAA.
 */
export const THEME_CONTRAST_TOKENS: Record<
  ThemeId,
  {
    canvas: string
    surface: string
    heroBgSample: string
    ink: string
    inkSecondary: string
    inkMuted: string
    goldSolid: string
    goldInk: string
    terracotta: string
    terracottaInk: string
    accent: string
  }
> = {
  dark: {
    canvas: '#0a1f1d',
    surface: '#12312e',
    heroBgSample: '#0e2b27',
    ink: '#f7f1e3',
    inkSecondary: '#d5e4df',
    inkMuted: '#99b5ae',
    goldSolid: '#e2b34e',
    goldInk: '#091a18',
    terracotta: '#f26430',
    terracottaInk: '#091a18',
    accent: '#6cd6c8',
  },
  sepia: {
    canvas: '#f6efe0',
    surface: '#fcf8ef',
    heroBgSample: '#e8d5b0',
    ink: '#152926',
    inkSecondary: '#2d423e',
    inkMuted: '#4b5e59',
    goldSolid: '#8a5805',
    goldInk: '#fffdf7',
    terracotta: '#b83d12',
    terracottaInk: '#fffdf9',
    accent: '#0f6b60',
  },
  light: {
    canvas: '#f6f8f7',
    surface: '#ffffff',
    heroBgSample: '#eaf4f1',
    ink: '#0d2422',
    inkSecondary: '#2e4844',
    inkMuted: '#465d59',
    goldSolid: '#8a5600',
    goldInk: '#ffffff',
    terracotta: '#c2410c',
    terracottaInk: '#ffffff',
    accent: '#0f6b60',
  },
  contrast: {
    canvas: '#05110f',
    surface: '#0a1d1b',
    heroBgSample: '#071614',
    ink: '#ffffff',
    inkSecondary: '#e8f4f1',
    inkMuted: '#bdd4ce',
    goldSolid: '#ffd666',
    goldInk: '#05110f',
    terracotta: '#ff7a45',
    terracottaInk: '#05110f',
    accent: '#52f2df',
  },
}

/**
 * Menjana pengumuman pembaca skrin yang sopan untuk detik sasaran Tasbih.
 */
export function getTasbihMilestoneAnnouncement(count: number, target: number): string | null {
  if (count <= 0) return null
  if (count === target) {
    return `Alhamdulillah, sasaran ${target} zikir selesai.`
  }
  if (count === 33 || count === 66 || count === 99 || (count % 10 === 0 && count < target)) {
    return `Kiraan zikir ${count} daripada ${target}.`
  }
  return null
}
