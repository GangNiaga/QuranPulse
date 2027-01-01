package com.quranpulse.app.azan;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Persistent SharedPreferences store for QuranPulse native Azan settings and
 * cached 30-day JAKIM e-Solat schedules. Survives app updates without reset.
 */
public final class AzanPreferences {
    private static final String PREFS_NAME = "quranpulse_azan_persistent_v1";

    private static final String KEY_ENABLED = "azan_enabled";
    private static final String KEY_SHORT_AZAN = "azan_short_mode";
    private static final String KEY_RESPECT_SILENT_DND = "azan_respect_silent_dnd";
    private static final String KEY_ZONE = "azan_zone";
    private static final String KEY_SCHEDULE_JSON = "azan_schedule_30d_json";
    private static final String KEY_LAST_REFRESH_MS = "azan_last_refresh_ms";
    private static final String KEY_LAST_REFRESH_YM = "azan_last_refresh_ym";
    private static final String KEY_SCHEDULED_COUNT = "azan_scheduled_count";
    private static final String KEY_NEXT_AZAN_EPOCH_MS = "azan_next_epoch_ms";
    private static final String KEY_NEXT_AZAN_PRAYER = "azan_next_prayer";
    private static final String KEY_NEXT_AZAN_LABEL = "azan_next_label";
    private static final String KEY_NEEDS_REFRESH = "azan_needs_refresh";

    // Dhikr reminder keys
    private static final String KEY_DHIKR_ENABLED = "dhikr_enabled";
    private static final String KEY_DHIKR_TIME = "dhikr_time"; // e.g. "09:00"
    private static final String KEY_DHIKR_FREQUENCY = "dhikr_frequency"; // "daily" or "weekly"

    public static boolean isDhikrEnabled(Context context) {
        return prefs(context).getBoolean(KEY_DHIKR_ENABLED, false);
    }

    public static void setDhikrEnabled(Context context, boolean enabled) {
        prefs(context).edit().putBoolean(KEY_DHIKR_ENABLED, enabled).apply();
    }

    public static String getDhikrTime(Context context) {
        String t = prefs(context).getString(KEY_DHIKR_TIME, "09:00");
        return (t == null || t.trim().isEmpty()) ? "09:00" : t.trim();
    }

    public static void setDhikrTime(Context context, String time) {
        if (time == null || time.trim().isEmpty()) return;
        prefs(context).edit().putString(KEY_DHIKR_TIME, time.trim()).apply();
    }

    public static String getDhikrFrequency(Context context) {
        String f = prefs(context).getString(KEY_DHIKR_FREQUENCY, "daily");
        return (f == null || f.trim().isEmpty()) ? "daily" : f.trim().toLowerCase();
    }

    public static void setDhikrFrequency(Context context, String freq) {
        if (freq == null || freq.trim().isEmpty()) return;
        prefs(context).edit().putString(KEY_DHIKR_FREQUENCY, freq.trim().toLowerCase()).apply();
    }

    public static final String DEFAULT_ZONE = "WLY01";

    private AzanPreferences() {}

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static boolean isEnabled(Context context) {
        return prefs(context).getBoolean(KEY_ENABLED, true);
    }

    public static void setEnabled(Context context, boolean enabled) {
        prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply();
    }

    public static boolean isShortAzan(Context context) {
        return prefs(context).getBoolean(KEY_SHORT_AZAN, false);
    }

    public static void setShortAzan(Context context, boolean shortAzan) {
        prefs(context).edit().putBoolean(KEY_SHORT_AZAN, shortAzan).apply();
    }

    /**
     * When true (default), Azan audio NEVER plays loudly when the phone is in
     * Silent/Vibrate mode or Do Not Disturb (DND). Shows polite notification only.
     */
    public static boolean isRespectSilentDnd(Context context) {
        return prefs(context).getBoolean(KEY_RESPECT_SILENT_DND, true);
    }

    public static void setRespectSilentDnd(Context context, boolean respect) {
        prefs(context).edit().putBoolean(KEY_RESPECT_SILENT_DND, respect).apply();
    }

    public static String getZone(Context context) {
        String zone = prefs(context).getString(KEY_ZONE, DEFAULT_ZONE);
        return (zone == null || zone.trim().isEmpty()) ? DEFAULT_ZONE : zone.trim().toUpperCase();
    }

    public static void setZone(Context context, String zone) {
        if (zone == null || zone.trim().isEmpty()) return;
        prefs(context).edit().putString(KEY_ZONE, zone.trim().toUpperCase()).apply();
    }

    public static String getScheduleJson(Context context) {
        String raw = prefs(context).getString(KEY_SCHEDULE_JSON, "[]");
        return (raw == null || raw.trim().isEmpty()) ? "[]" : raw;
    }

    public static void setScheduleJson(Context context, String scheduleJson, String yearMonth) {
        SharedPreferences.Editor editor = prefs(context).edit();
        editor.putString(KEY_SCHEDULE_JSON, scheduleJson != null ? scheduleJson : "[]");
        editor.putLong(KEY_LAST_REFRESH_MS, System.currentTimeMillis());
        if (yearMonth != null && !yearMonth.isEmpty()) {
            editor.putString(KEY_LAST_REFRESH_YM, yearMonth);
        }
        editor.putBoolean(KEY_NEEDS_REFRESH, false);
        editor.apply();
    }

    public static long getLastRefreshMs(Context context) {
        return prefs(context).getLong(KEY_LAST_REFRESH_MS, 0L);
    }

    public static String getLastRefreshYearMonth(Context context) {
        String ym = prefs(context).getString(KEY_LAST_REFRESH_YM, "");
        return ym != null ? ym : "";
    }

    public static int getScheduledCount(Context context) {
        return prefs(context).getInt(KEY_SCHEDULED_COUNT, 0);
    }

    public static long getNextAzanEpochMs(Context context) {
        return prefs(context).getLong(KEY_NEXT_AZAN_EPOCH_MS, 0L);
    }

    public static String getNextAzanPrayer(Context context) {
        String p = prefs(context).getString(KEY_NEXT_AZAN_PRAYER, "");
        return p != null ? p : "";
    }

    public static String getNextAzanLabel(Context context) {
        String l = prefs(context).getString(KEY_NEXT_AZAN_LABEL, "");
        return l != null ? l : "";
    }

    public static void saveScheduleSummary(
        Context context,
        int scheduledCount,
        long nextEpochMs,
        String nextPrayer,
        String nextLabel
    ) {
        prefs(context).edit()
            .putInt(KEY_SCHEDULED_COUNT, Math.max(0, scheduledCount))
            .putLong(KEY_NEXT_AZAN_EPOCH_MS, Math.max(0L, nextEpochMs))
            .putString(KEY_NEXT_AZAN_PRAYER, nextPrayer != null ? nextPrayer : "")
            .putString(KEY_NEXT_AZAN_LABEL, nextLabel != null ? nextLabel : "")
            .apply();
    }

    public static boolean needsRefresh(Context context) {
        return prefs(context).getBoolean(KEY_NEEDS_REFRESH, false);
    }

    public static void setNeedsRefresh(Context context, boolean needsRefresh) {
        prefs(context).edit().putBoolean(KEY_NEEDS_REFRESH, needsRefresh).apply();
    }
}
