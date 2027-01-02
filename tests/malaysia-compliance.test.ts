import { afterEach, describe, expect, test } from 'bun:test'
import {
  ASWJ_FRAMEWORK,
  SYAFII_SAJDAH_AYAHS,
  SUJUD_SYUKUR_AYAHS,
  getAyahSajdahStatus,
  QURAN_COM_LEGACY_DEPRECATION_DATE,
  QF_CONTENT_API_BASE,
  QF_ATTRIBUTION_TEXT,
  QF_NO_AI_TRAINING_NOTE,
  RECOMMENDED_MS_TRANSLATION_ID,
  INDONESIAN_SECONDARY_TRANSLATION_IDS,
  HTML_BUG_TRANSLATION_IDS,
  TAFSIR_ALLOWLIST_IDS,
  TAFSIR_CATALOG,
  isTafsirAllowed,
  QURAN_STRUCTURE_META,
  CHAPTER_RECITERS_META,
  dedupJuzs,
  normalizeReciterAudioUrl,
  sanitizeTimingSegments,
  FAJR_ANGLE_MY,
  ISHA_ANGLE_MY,
  ASR_SHADOW_FACTOR_SYAFII,
  JAMAK_QASAR_DISTANCE_KM,
  MABIMS_CRITERIA,
  KAABAH_COORDS,
  ISTIWA_AZAM_DATES,
  MALAYSIA_HIJRI_EVENTS_2027,
  KDN_TAJWID_COLORS,
  KDN_WAQAF_COLORS,
  QURANCOM_TAJWID_CLASS_MAP,
  MS_MY_TERMINOLOGY,
  MALAYSIA_AI_DISCLAIMER,
  MALAYSIA_HIJRI_DISCLAIMER,
  MALAYSIA_OFFLINE_SOLAT_DISCLAIMER,
} from '@/lib/malaysia-compliance'
import { quranService, getSajdaStatusForAyah, getQuranFoundationAttribution } from '@/lib/quran-service'
import { jakimService, MALAYSIA_PRAYER_CALC_PARAMS } from '@/lib/jakim-service'
import { JAKIM_ZONE_COORDS, calculateQiblaBearing } from '@/components/quranpulse/tabs/ibadah/qibla-utils'
import {
  WAKAF_PACKAGES,
  FIDYAH_RATES_MY,
  WAKAF_KNOWLEDGE_CARDS,
  OFFICIAL_WAKAF_CHANNELS,
  calculateWakafTotal,
  calculateFidyah,
  calculateLhdnTaxDeductionCap,
  summarizeWakafImpact,
  buildAkadWakafText,
  formatWakafCertificateText,
} from '@/lib/wakaf-data'
import { generateEdgeUstazAnswer } from '@/lib/ai-edge/edge-orchestrator'
import { JAKIM_2024_SYSTEM_GUARDRAILS } from '@/lib/jakim-content-policy'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  jakimService.clearCache()
})

describe('malaysia-compliance.ts — ASWJ, Syafi\'i Sajdah, QF v4 & KDN Standards', () => {
  test('enforces exact 14 Syafi\'i sajdah ayahs incl. 22:77 and marks 38:24 as Sujud Syukur', async () => {
    expect(SYAFII_SAJDAH_AYAHS).toHaveLength(14)
    expect(SYAFII_SAJDAH_AYAHS).toContain('22:77')
    expect(SYAFII_SAJDAH_AYAHS).toContain('84:21')
    expect(SYAFII_SAJDAH_AYAHS).not.toContain('38:24')
    expect(SUJUD_SYUKUR_AYAHS).toEqual(['38:24'])

    expect(getAyahSajdahStatus('22:77').status).toBe('sunnah_tilawah')
    expect(getAyahSajdahStatus('38:24').status).toBe('sujud_syukur')
    expect(getAyahSajdahStatus('38:24').rulingMs).toContain('luar solat')
    expect(getAyahSajdahStatus('1:1').status).toBeNull()
    expect(getSajdaStatusForAyah(38, 24).status).toBe('sujud_syukur')

    const sajdaList = await quranService.getSajdaAyahs()
    expect(sajdaList).toHaveLength(14)
    expect(sajdaList.every((s) => s.type === 'recommended')).toBe(true)
    expect(sajdaList.some((s) => s.surah === 22 && s.ayah === 77)).toBe(true)
    expect(sajdaList.some((s) => s.surah === 84 && s.ayah === 21)).toBe(true)
    expect(sajdaList.some((s) => s.surah === 38 && s.ayah === 24)).toBe(false)
  })

  test('quranService overrides offline corpus sajda flag so 38:24 is false and 22:77 is true', async () => {
    const sad24 = await quranService.getAyah(38, 24)
    const hajj77 = await quranService.getAyah(22, 77)
    expect(sad24.sajda).toBe(false)
    expect(hajj77.sajda).toBe(true)
  })

  test('exposes Quran Foundation metadata, attribution, and translation IDs', () => {
    expect(QURAN_COM_LEGACY_DEPRECATION_DATE).toBe('2026-12-01')
    expect(QF_CONTENT_API_BASE).toBe('https://apis.quran.foundation/content/api/v4')
    expect(QF_ATTRIBUTION_TEXT).toContain('Quran Foundation')
    expect(QF_NO_AI_TRAINING_NOTE).toContain('ML/AI')
    expect(RECOMMENDED_MS_TRANSLATION_ID).toBe(39)
    expect(INDONESIAN_SECONDARY_TRANSLATION_IDS).toEqual([33, 141])
    expect(HTML_BUG_TRANSLATION_IDS).toContain(134)
    expect(getQuranFoundationAttribution().contentApiBase).toBe(QF_CONTENT_API_BASE)
  })

  test('enforces Tafsir catalog & allowlist (24 entries, Jalalayn 926 & Ibn Ashur 925 QF-only)', () => {
    expect(TAFSIR_CATALOG).toHaveLength(24)
    expect(TAFSIR_ALLOWLIST_IDS).toEqual([926, 14, 169, 15, 90, 94, 925, 168])
    for (const id of TAFSIR_ALLOWLIST_IDS) {
      expect(isTafsirAllowed(id)).toBe(true)
    }
    expect(isTafsirAllowed(381)).toBe(false)
    expect(isTafsirAllowed(157)).toBe(false)
    expect(isTafsirAllowed(9999)).toBe(false)
    expect(TAFSIR_CATALOG.find((t) => t.id === 926)?.legacyV4Available).toBe(false)
    expect(TAFSIR_CATALOG.find((t) => t.id === 925)?.legacyV4Available).toBe(false)
  })

  test('structure meta, 14 reciters, dedupJuzs, normalizeReciterAudioUrl, and sanitizeTimingSegments', () => {
    expect(QURAN_STRUCTURE_META).toEqual({
      chapters: 114,
      ayahs: 6236,
      pages: 604,
      juzs: 30,
      hizbs: 60,
      rubElHizbs: 240,
      rukus: 558,
      manzils: 7,
      sajdahSyafii: 14,
    })
    expect(CHAPTER_RECITERS_META).toHaveLength(14)

    const dupJuzs = Array.from({ length: 60 }, (_, i) => ({
      id: i + 1,
      juz_number: (i % 30) + 1,
    }))
    const deduped = dedupJuzs(dupJuzs)
    expect(deduped).toHaveLength(30)
    expect(deduped.map((j) => j.juz_number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))

    expect(normalizeReciterAudioUrl('https://download.quranicaudio.com/qdc/yasser_ad-dussary//001.mp3'))
      .toBe('https://download.quranicaudio.com/qdc/yasser_ad-dussary/001.mp3')
    expect(normalizeReciterAudioUrl('  https://example.com//a///b.mp3  '))
      .toBe('https://example.com/a/b.mp3')

    const dirtySegments = [[1, 0, 580], [1], [2], [2, 580, 1200], [3, Number.NaN, 1500], 'bad', [4, 1500, 2100]]
    expect(sanitizeTimingSegments(dirtySegments)).toEqual([
      [1, 0, 580],
      [2, 580, 1200],
      [4, 1500, 2100],
    ])
  })

  test('Malaysia prayer parameters, MABIMS, Kaabah, Istiwa\' A\'zam, Hijri 2027, KDN colors, and terminology', () => {
    expect(FAJR_ANGLE_MY).toBe(18)
    expect(ISHA_ANGLE_MY).toBe(18)
    expect(ASR_SHADOW_FACTOR_SYAFII).toBe(1)
    expect(JAMAK_QASAR_DISTANCE_KM).toBe(81)
    expect(MALAYSIA_PRAYER_CALC_PARAMS.fajrAngle).toBe(18)
    expect(MALAYSIA_PRAYER_CALC_PARAMS.asrShadowFactor).toBe(1)
    expect(MABIMS_CRITERIA.altDeg).toBe(3)
    expect(MABIMS_CRITERIA.elongDeg).toBe(6.4)
    expect(KAABAH_COORDS).toEqual({ lat: 21.422487, lon: 39.826206 })
    expect(ISTIWA_AZAM_DATES).toHaveLength(2)
    expect(MALAYSIA_HIJRI_EVENTS_2027.length).toBeGreaterThanOrEqual(9)
    expect(KDN_TAJWID_COLORS.mad4or5.colorName).toBe('Merah')
    expect(KDN_WAQAF_COLORS.stopAndRestartGreen.colorName).toBe('Hijau')
    expect(QURANCOM_TAJWID_CLASS_MAP.ikhafa).toBe('ikhfa-haqiqi')
    expect(QURANCOM_TAJWID_CLASS_MAP.qalaqah).toBe('qalqalah')
    expect(QURANCOM_TAJWID_CLASS_MAP.idgham_wo_ghunnah).toBe('idgham-bila-ghunnah')
    expect(Object.keys(QURANCOM_TAJWID_CLASS_MAP)).toHaveLength(17)
    expect(MS_MY_TERMINOLOGY.juz).toBe('Juzuk')
    expect(MS_MY_TERMINOLOGY.dhuhr).toBe('Zohor')
    expect(MS_MY_TERMINOLOGY.ablution).toBe('Wuduk')
    expect(ASWJ_FRAMEWORK.fiqh).toContain('Syafi\'i')
    expect(MALAYSIA_AI_DISCLAIMER).toContain('bukan fatwa rasmi')
    expect(MALAYSIA_HIJRI_DISCLAIMER).toContain('Penyimpan Mohor Besar Raja-Raja')
    expect(MALAYSIA_OFFLINE_SOLAT_DISCLAIMER).toContain('18°')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Syiah')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Qadiani')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('MKI Kali Ke-74')
  })
})

describe('jakim-service.ts e-Solat period=year & bearing strip', () => {
  test('fetches period=year from e-solat.gov.my and strips broken bearing field', async () => {
    let requestedUrl = ''
    globalThis.fetch = (async (input: string | URL | Request) => {
      requestedUrl = String(input)
      return new Response(
        JSON.stringify({
          status: 'OK!',
          bearing: '219', // deliberately broken upstream KDH05 bearing
          prayerTime: [
            {
              hijri: '1448-07-23',
              date: '02-Jan-2027',
              imsak: '06:02:00',
              fajr: '06:12:00',
              syuruk: '07:25:00',
              dhuha: '07:50:00',
              dhuhr: '13:26:00',
              asr: '16:48:00',
              maghrib: '19:20:00',
              isha: '20:35:00',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const days = await jakimService.getYearlyPrayerTimesESolat('KDH05')
    expect(requestedUrl).toContain('period=year')
    expect(requestedUrl).toContain('zone=KDH05')
    expect(days).toHaveLength(1)
    expect(days[0].date).toBe('2027-01-02')
    expect(days[0].hijriDate).toBe('23 Rejab 1448H')
    expect('bearing' in days[0]).toBe(false)

    // True great-circle bearing for KDH05 (Kulim/Bandar Baharu) is ~291.6°, NOT 219°
    const trueBearing = calculateQiblaBearing(
      JAKIM_ZONE_COORDS.KDH05.lat,
      JAKIM_ZONE_COORDS.KDH05.lon
    )
    expect(trueBearing).toBeGreaterThan(290.5)
    expect(trueBearing).toBeLessThan(293)
  })
})

describe('wakaf-data.ts — pure domain logic without fake QR or personal banking details', () => {
  test('contains zero personal banking details or fake QR references', () => {
    const serialized = JSON.stringify({
      WAKAF_PACKAGES,
      FIDYAH_RATES_MY,
      WAKAF_KNOWLEDGE_CARDS,
      OFFICIAL_WAKAF_CHANNELS,
    }).toLowerCase()
    expect(serialized).not.toContain('9988')
    expect(serialized).not.toContain('tng-qr')
    expect(serialized).not.toContain('duitnow')
    for (const ch of OFFICIAL_WAKAF_CHANNELS) {
      expect(ch.url.startsWith('https://')).toBe(true)
    }
  })

  test('pure calculations for wakaf, fidyah, LHDN 10% cap, impact summary, akad, and certificate', () => {
    expect(calculateWakafTotal(38, 3)).toBe(114)
    expect(calculateWakafTotal(20, 0)).toBe(20) // clamped min qty 1

    const delayed = calculateFidyah(5, 4, 2, false)
    expect(delayed.multiplier).toBe(2)
    expect(delayed.totalRm).toBe(40)

    const chronic = calculateFidyah(5, 4, 3, true)
    expect(chronic.multiplier).toBe(1)
    expect(chronic.totalRm).toBe(20)
    expect(chronic.formulaLabel).toContain('Uzur kekal')

    const tax = calculateLhdnTaxDeductionCap(60000, 1000)
    expect(tax).toEqual({ maxEligibleRm: 6000, claimableRm: 1000, remainingRoomRm: 5000 })

    const summary = summarizeWakafImpact([
      {
        id: '1', category: 'wakaf-quran', packageId: 'mushaf-alaqsa-soft',
        title: 'Mushaf Al-Aqsa', quantity: 2, amountRm: 40,
        dedicationType: 'arwah', dedicatedTo: 'Bapa',
        organization: 'YWM', status: 'disalurkan', date: '2027-01-02',
      },
      {
        id: '2', category: 'infaq-masjid', packageId: 'infaq-tahfiz-masjid',
        title: 'Infaq Masjid', quantity: 1, amountRm: 25,
        dedicationType: 'diri', dedicatedTo: '',
        organization: 'MAIWP', status: 'dirancang', date: '2027-01-02',
      },
    ])
    expect(summary).toEqual({ totalRm: 65, totalMushaf: 2, completedCount: 1, plannedCount: 1 })

    const akad = buildAkadWakafText('wakaf-quran', 'Mushaf Al-Aqsa', 40, 2, 'arwah', 'Haji Ahmad')
    expect(akad).toContain('Allahyarham/Allahyarhamah Haji Ahmad')

    const cert = formatWakafCertificateText({
      id: '1', category: 'wakaf-quran', packageId: 'mushaf-alaqsa-soft',
      title: 'Mushaf Al-Aqsa', quantity: 2, amountRm: 40,
      dedicationType: 'diri', dedicatedTo: 'Pengguna',
      organization: 'YWM', status: 'dirancang', date: '2027-01-02',
    })
    expect(cert).toContain('bukan resit rasmi LHDN')
  })
})

describe('edge-orchestrator.ts — Malay wording & Rumi filter hygiene', () => {
  test('never contains English typo "now" in fallback response', async () => {
    const res = await generateEdgeUstazAnswer('apakah hukum solat qasar')
    expect(res.answer).not.toContain(' now.')
  })
})
