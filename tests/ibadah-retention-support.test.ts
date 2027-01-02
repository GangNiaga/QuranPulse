import { describe, test, expect, beforeEach } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  DOA_PLAYLIST_TRACKS,
  getTracksByCategory,
  getNextPlaylistIndex,
} from '@/components/quranpulse/tabs/ibadah/DoaPlaylist'
import {
  QUICK_SUPPORT_AMOUNTS,
  HALAL_AFFILIATE_SLOTS,
  SUPPORT_CHANNEL_CONFIG,
} from '@/components/quranpulse/tabs/ibadah/SokongBeradab'

describe('Sprint B.1 — Mod Uzur/Haid, Qadha Puasa, Doa Playlist & Sokong Beradab', () => {
  beforeEach(() => {
    useQuranPulseStore.setState({
      streak: 14,
      uzurMode: {
        active: false,
        startedDate: null,
        pausedStreakValue: null,
        historyDates: [],
      },
      qadhaPuasaEntries: [],
      penyokongPro: {
        dailyAiQuotaLimit: 10,
        dailyAiUsedCount: 0,
        dailyAiUsageDate: '',
        tier: 'percuma',
      },
    })
  })

  test('Mod Uzur / Haid pauses prayer streak locally and restores it intact when resumed', () => {
    const store = useQuranPulseStore.getState()
    expect(store.streak).toBe(14)
    expect(store.uzurMode.active).toBe(false)

    // Activate Mod Uzur
    store.setUzurModeActive(true, '2026-12-29')
    let state = useQuranPulseStore.getState()
    expect(state.uzurMode.active).toBe(true)
    expect(state.uzurMode.startedDate).toBe('2026-12-29')
    expect(state.uzurMode.pausedStreakValue).toBe(14)
    expect(state.uzurMode.historyDates).toContain('2026-12-29')

    // Even if streak fluctuated while paused, resuming restores preserved streak
    useQuranPulseStore.setState({ streak: 0 })
    useQuranPulseStore.getState().setUzurModeActive(false, '2027-01-04')
    state = useQuranPulseStore.getState()
    expect(state.uzurMode.active).toBe(false)
    expect(state.streak).toBe(14)
    expect(state.uzurMode.pausedStreakValue).toBeNull()
  })

  test('Penjejak Qadha Puasa tracks owed days, completed replacements, balance & deletion', () => {
    const { addQadhaPuasaEntry, getQadhaPuasaBalance, deleteQadhaPuasaEntry } =
      useQuranPulseStore.getState()

    addQadhaPuasaEntry({ days: 7, type: 'owed', reason: "Uzur syar'ie", date: '2026-03-15' })
    addQadhaPuasaEntry({ days: 2, type: 'completed', reason: 'Puasa Isnin Khamis', date: '2026-04-20' })

    expect(getQadhaPuasaBalance()).toEqual({
      totalOwed: 7,
      totalCompleted: 2,
      remaining: 5,
    })

    // Over-completing clamps remaining at 0
    addQadhaPuasaEntry({ days: 10, type: 'completed', date: '2026-05-01' })
    expect(getQadhaPuasaBalance().remaining).toBe(0)

    const newestId = useQuranPulseStore.getState().qadhaPuasaEntries[0].id
    deleteQadhaPuasaEntry(newestId)
    expect(getQadhaPuasaBalance().remaining).toBe(5)
  })

  test('Doa Playlist filters Pagi/Petang/Harian and advances continuously with loop support', () => {
    expect(DOA_PLAYLIST_TRACKS.length).toBeGreaterThanOrEqual(9)
    expect(getTracksByCategory('pagi').length).toBeGreaterThanOrEqual(3)
    expect(getTracksByCategory('petang').length).toBeGreaterThanOrEqual(3)
    expect(getTracksByCategory('harian').length).toBeGreaterThanOrEqual(3)

    expect(getNextPlaylistIndex(0, 3, true)).toBe(1)
    expect(getNextPlaylistIndex(2, 3, true)).toBe(0)
    expect(getNextPlaylistIndex(2, 3, false)).toBeNull()
    expect(getNextPlaylistIndex(0, 0, true)).toBeNull()
  })

  test('Penyokong Pro framework enforces daily free AI quota and unlocks opt-in Penyokong Pro', () => {
    const store = useQuranPulseStore.getState()
    for (let i = 0; i < 10; i++) {
      const res = store.recordDailyAiUsage()
      expect(res.allowed).toBe(true)
    }
    const blocked = store.recordDailyAiUsage()
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)

    store.setPenyokongTier('penyokong')
    const proRes = store.recordDailyAiUsage()
    expect(proRes.allowed).toBe(true)
  })

  test('SokongBeradab defaults to empty personal/bank/QR config unless env vars are set and links official MY portals', () => {
    expect(Array.from(QUICK_SUPPORT_AMOUNTS)).toEqual([5, 10, 30, 50])
    expect(HALAL_AFFILIATE_SLOTS.length).toBe(2)

    expect(SUPPORT_CHANNEL_CONFIG.qrPath).toBe(process.env.NEXT_PUBLIC_SUPPORT_QR_PATH?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.recipientName).toBe(process.env.NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.paymentUrl).toBe(process.env.NEXT_PUBLIC_SUPPORT_PAYMENT_URL?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.merchantName).toBe(process.env.NEXT_PUBLIC_SUPPORT_MERCHANT_NAME?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.duitNowAccount).toBe(process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_ACCOUNT?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.duitNowBank).toBe(process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_BANK?.trim() || '')
    expect(SUPPORT_CHANNEL_CONFIG.duitNowName).toBe(process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_NAME?.trim() || '')

    const sokongSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'ibadah', 'SokongBeradab.tsx'),
      'utf8'
    )
    expect(sokongSrc).toContain("process.env.NEXT_PUBLIC_SUPPORT_QR_PATH?.trim() || ''")
    expect(sokongSrc).toContain("process.env.NEXT_PUBLIC_SUPPORT_PAYMENT_URL?.trim() || ''")
    expect(sokongSrc).toContain("process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_ACCOUNT?.trim() || ''")
    expect(sokongSrc).toContain('gowakaf.ywm.gov.my')
    expect(sokongSrc).toContain('maiwp.gov.my')
    expect(sokongSrc).toContain('wakaf.maidam.gov.my')
    expect(sokongSrc).toContain('JAWHAR 2026')
    expect(sokongSrc).toContain('Bukan Wakaf Tunai')
    expect(sokongSrc).not.toContain('/images/tng-qr.jpg')

    const wakafSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'ibadah', 'WakafView.tsx'),
      'utf8'
    )
    expect(wakafSrc).toContain("from '@/lib/wakaf-data'")
    expect(wakafSrc).toContain('OFFICIAL_WAKAF_CHANNELS')
    expect(wakafSrc).toContain('SokongBeradab')
    expect(wakafSrc).toContain('wakaf.maidam.gov.my')
    expect(wakafSrc).not.toContain('SUPPORT_QR_PATH')
    expect(wakafSrc).not.toContain('SUPPORT_DUITNOW_ACCOUNT')
    expect(wakafSrc).not.toContain('tng-qr')
  })

  test('PrayerTimesView integrates Panduan Musafir (Mazhab Syafi\'i) without automated Layak/Tidak Layak verdict', () => {
    const ptSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'ibadah', 'PrayerTimesView.tsx'),
      'utf8'
    )
    expect(ptSrc).toContain('buildMusafirGuidance')
    expect(ptSrc).toContain('MUSAFIR_GUIDE_TITLE_MS')
    expect(ptSrc).toContain('SYAFII_MUSAFIR_CHECKLIST')
    expect(ptSrc).not.toContain('isEligibleJamakQasar')
    expect(ptSrc).not.toContain('Layak Qasar')
    expect(ptSrc).not.toContain('Layak Jamak')
  })
})

