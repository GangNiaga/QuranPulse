import { describe, expect, it, beforeEach, afterEach } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import {
  AZAN_PREFS_STORAGE_KEY,
  AZAN_SCHEDULE_STORAGE_KEY,
  build30DayScheduleFromMonthlyPrayers,
  computeNextScheduledAzan,
  countUpcomingAzanSlots,
  getAzanHealth,
  getMalaysiaDateParts,
  loadPersistedAzanPreferences,
  parseMalaysiaDateTimeToEpochMs,
  savePersistedAzanPreferences,
  scheduleMonthlyAzan,
  shouldAutoRefreshNextMonth,
  syncMonthlyAzanFromJakim,
  type AzanDailySchedule,
} from '../src/lib/azan-native'

const ROOT = path.resolve(import.meta.dir, '..')

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  get length(): number {
    return this.map.size
  }
  clear(): void {
    this.map.clear()
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value))
  }
}

let hadOriginalWindow = false
let originalWindowValue: unknown = undefined

beforeEach(() => {
  const g = globalThis as Record<string, unknown>
  hadOriginalWindow = Object.prototype.hasOwnProperty.call(g, 'window')
  originalWindowValue = g.window
  const storage = new MemoryStorage()
  g.window = {
    localStorage: storage,
  }
})

afterEach(() => {
  const g = globalThis as Record<string, unknown>
  if (hadOriginalWindow) {
    g.window = originalWindowValue
  } else {
    delete g.window
  }
})

describe('Native Android Azan Manifest & SDK Compliance (Fasa 2.2)', () => {
  it('sets targetSdkVersion >= 35 and compileSdkVersion >= 35 in android/variables.gradle', () => {
    const gradleVars = fs.readFileSync(path.join(ROOT, 'android/variables.gradle'), 'utf8')
    const targetMatch = gradleVars.match(/targetSdkVersion\s*=\s*(\d+)/)
    const compileMatch = gradleVars.match(/compileSdkVersion\s*=\s*(\d+)/)

    expect(targetMatch).not.toBeNull()
    expect(compileMatch).not.toBeNull()
    expect(Number(targetMatch?.[1])).toBeGreaterThanOrEqual(35)
    expect(Number(compileMatch?.[1])).toBeGreaterThanOrEqual(35)
  })

  it('declares all required Android 14-16 Azan permissions, foregroundServiceType, receivers, and strips AD_ID', () => {
    const manifest = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'),
      'utf8'
    )

    expect(manifest).toContain('android.permission.SCHEDULE_EXACT_ALARM')
    expect(manifest).toContain('android.permission.FOREGROUND_SERVICE')
    expect(manifest).toContain('android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK')
    expect(manifest).toContain('android.permission.RECEIVE_BOOT_COMPLETED')
    expect(manifest).toContain('android.permission.WAKE_LOCK')
    expect(manifest).toContain('android.permission.POST_NOTIFICATIONS')
    expect(manifest).toContain('com.google.android.gms.permission.AD_ID')
    expect(manifest).toContain('tools:node="remove"')
    expect(manifest).toContain('android:name=".azan.AzanForegroundService"')
    expect(manifest).toContain('android:foregroundServiceType="mediaPlayback"')
    expect(manifest).toContain('android:name=".azan.AzanAlarmReceiver"')
    expect(manifest).toContain('android:name=".azan.AzanBootReceiver"')
  })

  it('registers AzanPlugin in MainActivity and bundles raw WAV audio resources', () => {
    const mainActivity = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/java/com/quranpulse/app/MainActivity.java'),
      'utf8'
    )
    expect(mainActivity).toContain('registerPlugin(AzanPlugin.class)')

    const fullWav = path.join(ROOT, 'android/app/src/main/res/raw/azan_full.wav')
    const shortWav = path.join(ROOT, 'android/app/src/main/res/raw/azan_short.wav')
    expect(fs.existsSync(fullWav)).toBe(true)
    expect(fs.existsSync(shortWav)).toBe(true)
    expect(fs.readFileSync(fullWav).subarray(0, 4).toString('ascii')).toBe('RIFF')
    expect(fs.readFileSync(shortWav).subarray(0, 4).toString('ascii')).toBe('RIFF')
  })

  it('implements AudioFocus, Silent/Vibrate/DND etiquette, Volume Down STREAM_ALARM, and Hentikan Azan action (Sprint C)', () => {
    const serviceSrc = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/java/com/quranpulse/app/azan/AzanForegroundService.java'),
      'utf8'
    )
    const mainActivitySrc = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/java/com/quranpulse/app/MainActivity.java'),
      'utf8'
    )

    // AudioFocus (anti-WhatsApp interruption)
    expect(serviceSrc).toContain('requestAudioFocus')
    expect(serviceSrc).toContain('AUDIOFOCUS_GAIN_TRANSIENT')
    expect(serviceSrc).toContain('USAGE_ALARM')
    expect(serviceSrc).toContain('abandonAudioFocus')

    // 100% Silent / Vibrate / DND etiquette
    expect(serviceSrc).toContain('RINGER_MODE_SILENT')
    expect(serviceSrc).toContain('RINGER_MODE_VIBRATE')
    expect(serviceSrc).toContain('INTERRUPTION_FILTER_NONE')
    expect(serviceSrc).toContain('INTERRUPTION_FILTER_PRIORITY')
    expect(serviceSrc).toContain('INTERRUPTION_FILTER_ALARMS')

    // Volume Down adjusts STREAM_ALARM without killing service + Hentikan Azan + Mod Pejabat
    expect(serviceSrc).toContain('STREAM_ALARM')
    expect(serviceSrc).toContain('Hentikan Azan')
    expect(serviceSrc).toContain('Azan Ringkas (Mod Pejabat)')
    expect(mainActivitySrc).toContain('STREAM_ALARM')
    expect(mainActivitySrc).toContain('KEYCODE_VOLUME_DOWN')
  })

  it('wires Calm OLED Gold AzanWidgetProvider for Home Screen & Lock Screen countdown (Sprint C)', () => {
    const manifest = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'),
      'utf8'
    )
    const widgetJava = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/java/com/quranpulse/app/azan/AzanWidgetProvider.java'),
      'utf8'
    )
    const widgetLayout = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/res/layout/widget_prayer_countdown.xml'),
      'utf8'
    )
    const widgetInfo = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/res/xml/prayer_widget_info.xml'),
      'utf8'
    )
    const widgetBg = fs.readFileSync(
      path.join(ROOT, 'android/app/src/main/res/drawable/widget_oled_gold_bg.xml'),
      'utf8'
    )

    expect(manifest).toContain('android:name=".azan.AzanWidgetProvider"')
    expect(manifest).toContain('android.appwidget.action.APPWIDGET_UPDATE')
    expect(manifest).toContain('@xml/prayer_widget_info')
    expect(widgetJava).toContain('extends AppWidgetProvider')
    expect(widgetJava).toContain('updateAllWidgets')
    expect(widgetLayout).toContain('widget_prayer_name')
    expect(widgetLayout).toContain('widget_countdown')
    expect(widgetLayout).toContain('widget_zone_code')
    expect(widgetInfo).toContain('home_screen|keyguard')
    expect(widgetBg).toContain('#08090E')
    expect(widgetBg).toContain('#C9A227')
  })
})

describe('Azan Native Bridge & 30-Day Scheduler Logic', () => {
  it('computes Malaysia UTC+8 dates and triggers auto-refresh before day 25', () => {
    // 2026-12-23T17:00:00Z => 2026-12-24 01:00 MYT (day 24 -> before day 25 threshold!)
    const day24Myt = new Date('2026-12-23T17:00:00Z')
    const parts = getMalaysiaDateParts(day24Myt)
    expect(parts.dateStr).toBe('2026-12-24')
    expect(parts.day).toBe(24)

    // Current month cached, next month (2027-01) missing => must refresh!
    expect(shouldAutoRefreshNextMonth(day24Myt, ['2026-12'])).toBe(true)
    // Both current and next month cached => no refresh needed
    expect(shouldAutoRefreshNextMonth(day24Myt, ['2026-12', '2027-01'])).toBe(false)

    // Mid-month (day 10) with current month cached => no refresh needed yet
    const day10Myt = new Date('2026-12-10T04:00:00Z')
    expect(shouldAutoRefreshNextMonth(day10Myt, ['2026-12'])).toBe(false)
  })

  it('caps rolling schedule to 30 days and computes exact next Azan in MYT', () => {
    const now = new Date('2026-12-29T04:30:00Z') // 12:30 MYT
    const sampleDays: AzanDailySchedule[] = []
    for (let offset = -1; offset < 40; offset++) {
      const d = new Date(Date.UTC(2026, 11, 29 + offset))
      const iso = d.toISOString().slice(0, 10)
      sampleDays.push({
        date: iso,
        fajr: '05:55',
        dhuhr: '13:18',
        asr: '16:40',
        maghrib: '19:15',
        isha: '20:30',
      })
    }

    const capped = build30DayScheduleFromMonthlyPrayers(sampleDays, now)
    expect(capped.length).toBe(30)
    expect(capped[0].date).toBe('2026-12-29')

    const next = computeNextScheduledAzan(capped, now)
    expect(next).not.toBeNull()
    expect(next?.prayer).toBe('Zohor')
    expect(next?.time).toBe('13:18')
    expect(next?.date).toBe('2026-12-29')
    expect(next?.epochMs).toBe(parseMalaysiaDateTimeToEpochMs('2026-12-29', '13:18'))

    // 4 remaining today (Zohor, Asar, Maghrib, Isyak) + 29 full days * 5 = 149 slots
    expect(countUpcomingAzanSlots(capped, now)).toBe(149)
  })

  it('persists Short Azan, Silent/DND respect & zone preferences cleanly without resetting unrelated fields', () => {
    // Default respectSilentDnd is true
    expect(loadPersistedAzanPreferences().respectSilentDnd).toBe(true)

    savePersistedAzanPreferences({ zone: 'sgr04', shortAzan: true, enabled: true, respectSilentDnd: false })
    savePersistedAzanPreferences({ lastRefreshYearMonth: '2026-12' })

    const loaded = loadPersistedAzanPreferences()
    expect(loaded.zone).toBe('SGR04')
    expect(loaded.shortAzan).toBe(true)
    expect(loaded.respectSilentDnd).toBe(false)
    expect(loaded.enabled).toBe(true)
    expect(loaded.lastRefreshYearMonth).toBe('2026-12')
    expect(globalThis.window.localStorage.getItem(AZAN_PREFS_STORAGE_KEY)).toContain('SGR04')
  })

  it('schedules monthly Azan via web fallback and reports health accurately', async () => {
    const res = await scheduleMonthlyAzan({
      zone: 'WLY01',
      enabled: true,
      shortAzan: true,
      schedule: [
        {
          date: '2029-05-01',
          fajr: '05:45',
          dhuhr: '13:12',
          asr: '16:30',
          maghrib: '19:18',
          isha: '20:30',
        },
      ],
    })

    expect(res.ok).toBe(true)
    expect(res.shortAzan).toBe(true)
    expect(res.scheduledCount).toBe(5)
    expect(res.nextScheduledPrayer).toBe('Subuh')
    expect(globalThis.window.localStorage.getItem(AZAN_SCHEDULE_STORAGE_KEY)).toContain('2029-05-01')

    const health = await getAzanHealth()
    expect(health.zone).toBe('WLY01')
    expect(health.shortAzan).toBe(true)
    expect(health.respectSilentDnd).toBe(true)
    expect(health.widgetInstalledCount).toBe(0)
    expect(health.scheduledCount).toBe(5)
  })

  it('syncs current + next month e-Solat cache via syncMonthlyAzanFromJakim and handles offline failure honestly', async () => {
    const now = new Date('2029-05-24T02:00:00Z') // 10:00 MYT
    const mockFetch = (async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('month=5')) {
        return new Response(
          JSON.stringify({
            prayers: [
              { day: 24, fajr: '05:42', dhuhr: '13:11', asr: '16:33', maghrib: '19:21', isha: '20:35' },
              { day: 25, fajr: '05:42', dhuhr: '13:11', asr: '16:33', maghrib: '19:21', isha: '20:35' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          prayers: [
            { day: 1, fajr: '05:43', dhuhr: '13:13', asr: '16:35', maghrib: '19:23', isha: '20:37' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const okRes = await syncMonthlyAzanFromJakim('WLY01', mockFetch, now)
    expect(okRes.ok).toBe(true)
    expect(okRes.scheduledCount).toBeGreaterThanOrEqual(14)

    const failingFetch = (async () => {
      throw new Error('network down')
    }) as unknown as typeof fetch

    const failRes = await syncMonthlyAzanFromJakim('WLY01', failingFetch, now)
    expect(failRes.ok).toBe(false)
    expect(failRes.error).toContain('Gagal memuat waktu solat rasmi')
  })
})
