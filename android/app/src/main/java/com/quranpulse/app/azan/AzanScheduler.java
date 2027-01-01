package com.quranpulse.app.azan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationManagerCompat;

import com.quranpulse.app.MainActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Schedules up to 30 days of JAKIM e-Solat prayer times via AlarmManager
 * (setAlarmClock / setExactAndAllowWhileIdle), triggers automatic next-month
 * download before day 25 (Asia/Kuala_Lumpur), and supplies live next-prayer
 * lookups for the Calm OLED Gold home screen widget.
 */
public final class AzanScheduler {
    private static final String TAG = "QuranPulseAzan";
    public static final String ACTION_TRIGGER_AZAN = "com.quranpulse.app.azan.ACTION_TRIGGER_AZAN";
    public static final String ACTION_REFRESH_MONTHLY_CACHE = "com.quranpulse.app.azan.ACTION_REFRESH_MONTHLY_CACHE";
    public static final String ACTION_TRIGGER_DHIKR = "com.quranpulse.app.azan.ACTION_TRIGGER_DHIKR";

    public static final String EXTRA_PRAYER_NAME = "prayer_name";
    public static final String EXTRA_PRAYER_TIME = "prayer_time";
    public static final String EXTRA_ZONE = "zone";

    private static final int PRAYER_REQUEST_CODE_BASE = 10000;
    private static final int DHIKR_REQUEST_CODE = 999950;
    private static final int MAX_DAYS_TO_SCHEDULE = 30;
    private static final int REFRESH_ALARM_REQUEST_CODE = 990025;
    private static final int AUTO_REFRESH_DAY_OF_MONTH = 24; // Before day 25
    private static final TimeZone MALAYSIA_TZ = TimeZone.getTimeZone("Asia/Kuala_Lumpur");

    private static final String[][] PRAYER_FIELDS = new String[][] {
        { "subuh", "fajr", "Subuh" },
        { "zohor", "dhuhr", "Zohor" },
        { "asar", "asr", "Asar" },
        { "maghrib", "maghrib", "Maghrib" },
        { "isyak", "isha", "Isyak" }
    };

    public static final class ScheduleResult {
        public final int scheduledCount;
        public final long nextEpochMs;
        public final String nextPrayer;
        public final String nextLabel;

        public ScheduleResult(int scheduledCount, long nextEpochMs, String nextPrayer, String nextLabel) {
            this.scheduledCount = scheduledCount;
            this.nextEpochMs = nextEpochMs;
            this.nextPrayer = nextPrayer;
            this.nextLabel = nextLabel;
        }
    }

    public static final class NextSlotInfo {
        public final long triggerAtMs;
        public final String prayerLabel;
        public final String timeLabel;
        public final String dateStr;

        public NextSlotInfo(long triggerAtMs, String prayerLabel, String timeLabel, String dateStr) {
            this.triggerAtMs = triggerAtMs;
            this.prayerLabel = prayerLabel;
            this.timeLabel = timeLabel;
            this.dateStr = dateStr;
        }
    }

    private AzanScheduler() {}

    public static boolean canScheduleExactAlarms(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return true;
        }
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    public static boolean isBatteryOptimizationIgnored(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return true;
        }
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(context.getPackageName());
    }

    public static boolean isNotificationAllowed(Context context) {
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    public static int pendingIntentFlags(int baseFlags) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return baseFlags | PendingIntent.FLAG_IMMUTABLE;
        }
        return baseFlags;
    }

    public static void cancelAllPrayerAlarms(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int maxSlots = (MAX_DAYS_TO_SCHEDULE + 2) * PRAYER_FIELDS.length;
        for (int i = 0; i < maxSlots; i++) {
            Intent intent = new Intent(context, AzanAlarmReceiver.class);
            intent.setAction(ACTION_TRIGGER_AZAN);
            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                PRAYER_REQUEST_CODE_BASE + i,
                intent,
                pendingIntentFlags(PendingIntent.FLAG_NO_CREATE)
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
        // Also cancel dhikr alarm
        Intent dhikrIntent = new Intent(context, AzanAlarmReceiver.class);
        dhikrIntent.setAction(ACTION_TRIGGER_DHIKR);
        PendingIntent dhikrPi = PendingIntent.getBroadcast(
            context,
            DHIKR_REQUEST_CODE,
            dhikrIntent,
            pendingIntentFlags(PendingIntent.FLAG_NO_CREATE)
        );
        if (dhikrPi != null) {
            am.cancel(dhikrPi);
            dhikrPi.cancel();
        }
    }

    /**
     * Finds the very next upcoming prayer from cached 30-day JAKIM e-Solat JSON.
     * Used by AzanWidgetProvider even when Azan audio toggle is paused.
     */
    public static NextSlotInfo findNextUpcomingSlot(Context context, long nowMs) {
        String rawJson = AzanPreferences.getScheduleJson(context);
        long maxHorizonMs = nowMs + (MAX_DAYS_TO_SCHEDULE * 24L * 60L * 60L * 1000L);
        List<NextSlotInfo> slots = parseFutureSlots(rawJson, nowMs, maxHorizonMs);
        if (slots.isEmpty()) {
            return null;
        }
        Collections.sort(slots, Comparator.comparingLong(a -> a.triggerAtMs));
        return slots.get(0);
    }

    /**
     * Re-schedules up to 30 days of future prayer alarms from persistent SharedPreferences
     * and refreshes all installed Calm OLED Gold home screen widgets.
     */
    public static ScheduleResult scheduleFromCachedJson(Context context) {
        cancelAllPrayerAlarms(context);

        if (!AzanPreferences.isEnabled(context)) {
            AzanPreferences.saveScheduleSummary(context, 0, 0L, "", "");
            AzanWidgetProvider.updateAllWidgets(context);
            return new ScheduleResult(0, 0L, "", "");
        }

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) {
            AzanWidgetProvider.updateAllWidgets(context);
            return new ScheduleResult(0, 0L, "", "");
        }

        String zone = AzanPreferences.getZone(context);
        String rawJson = AzanPreferences.getScheduleJson(context);
        long nowMs = System.currentTimeMillis();
        long maxHorizonMs = nowMs + (MAX_DAYS_TO_SCHEDULE * 24L * 60L * 60L * 1000L);

        List<NextSlotInfo> slots = parseFutureSlots(rawJson, nowMs, maxHorizonMs);
        Collections.sort(slots, Comparator.comparingLong(a -> a.triggerAtMs));

        boolean exactAllowed = canScheduleExactAlarms(context);
        int scheduled = 0;
        int maxCount = MAX_DAYS_TO_SCHEDULE * PRAYER_FIELDS.length;

        for (NextSlotInfo slot : slots) {
            if (scheduled >= maxCount) break;
            Intent intent = new Intent(context, AzanAlarmReceiver.class);
            intent.setAction(ACTION_TRIGGER_AZAN);
            intent.putExtra(EXTRA_PRAYER_NAME, slot.prayerLabel);
            intent.putExtra(EXTRA_PRAYER_TIME, slot.timeLabel);
            intent.putExtra(EXTRA_ZONE, zone);

            PendingIntent triggerPi = PendingIntent.getBroadcast(
                context,
                PRAYER_REQUEST_CODE_BASE + scheduled,
                intent,
                pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
            );

            scheduleSingleAlarm(context, am, slot.triggerAtMs, triggerPi, exactAllowed);
            scheduled++;
        }

        long nextEpoch = 0L;
        String nextPrayer = "";
        String nextLabel = "";
        if (!slots.isEmpty()) {
            NextSlotInfo first = slots.get(0);
            nextEpoch = first.triggerAtMs;
            nextPrayer = first.prayerLabel;
            nextLabel = first.prayerLabel + " • " + first.timeLabel + " (" + first.dateStr + ")";
        }

        AzanPreferences.saveScheduleSummary(context, scheduled, nextEpoch, nextPrayer, nextLabel);
        scheduleNextMonthRefreshAlarm(context);
        scheduleDhikrAlarm(context);
        AzanWidgetProvider.updateAllWidgets(context);

        return new ScheduleResult(scheduled, nextEpoch, nextPrayer, nextLabel);
    }

    public static void scheduleDhikrAlarm(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent intent = new Intent(context, AzanAlarmReceiver.class);
        intent.setAction(ACTION_TRIGGER_DHIKR);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            DHIKR_REQUEST_CODE,
            intent,
            pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        if (!AzanPreferences.isDhikrEnabled(context)) {
            am.cancel(pi);
            pi.cancel();
            return;
        }

        String timeStr = AzanPreferences.getDhikrTime(context); // e.g. "09:00"
        String[] parts = timeStr.split(":");
        int hour = 9;
        int minute = 0;
        if (parts.length >= 2) {
            try {
                hour = Integer.parseInt(parts[0].trim());
                minute = Integer.parseInt(parts[1].trim());
            } catch (Exception ignored) {}
        }

        Calendar now = Calendar.getInstance(MALAYSIA_TZ);
        Calendar target = Calendar.getInstance(MALAYSIA_TZ);
        target.set(Calendar.HOUR_OF_DAY, hour);
        target.set(Calendar.MINUTE, minute);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (target.getTimeInMillis() <= now.getTimeInMillis()) {
            String freq = AzanPreferences.getDhikrFrequency(context);
            if ("weekly".equals(freq)) {
                target.add(Calendar.DAY_OF_YEAR, 7);
            } else {
                target.add(Calendar.DAY_OF_YEAR, 1);
            }
        }

        boolean exactAllowed = canScheduleExactAlarms(context);
        scheduleSingleAlarm(context, am, target.getTimeInMillis(), pi, exactAllowed);
    }

    private static void scheduleSingleAlarm(
        Context context,
        AlarmManager am,
        long triggerAtMs,
        PendingIntent triggerPi,
        boolean exactAllowed
    ) {
        try {
            if (exactAllowed) {
                Intent showIntent = new Intent(context, MainActivity.class);
                showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    0,
                    showIntent,
                    pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
                );
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAtMs, showPi);
                am.setAlarmClock(info, triggerPi);
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, triggerPi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, triggerPi);
            }
        } catch (SecurityException se) {
            Log.w(TAG, "Exact alarm permission revoked; falling back to inexact idle alarm", se);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, triggerPi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, triggerPi);
            }
        }
    }

    /**
     * Schedules an automatic refresh alarm on day 24 at 09:00 MYT (before day 25)
     * so next month's JAKIM e-Solat prayer times are fetched ahead of month rollover.
     */
    public static void scheduleNextMonthRefreshAlarm(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Calendar cal = Calendar.getInstance(MALAYSIA_TZ);
        long nowMs = cal.getTimeInMillis();

        Calendar target = Calendar.getInstance(MALAYSIA_TZ);
        target.set(Calendar.DAY_OF_MONTH, AUTO_REFRESH_DAY_OF_MONTH);
        target.set(Calendar.HOUR_OF_DAY, 9);
        target.set(Calendar.MINUTE, 0);
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);

        if (target.getTimeInMillis() <= nowMs) {
            target.add(Calendar.MONTH, 1);
            target.set(Calendar.DAY_OF_MONTH, AUTO_REFRESH_DAY_OF_MONTH);
        }

        Intent refreshIntent = new Intent(context, AzanAlarmReceiver.class);
        refreshIntent.setAction(ACTION_REFRESH_MONTHLY_CACHE);
        PendingIntent refreshPi = PendingIntent.getBroadcast(
            context,
            REFRESH_ALARM_REQUEST_CODE,
            refreshIntent,
            pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        long triggerMs = target.getTimeInMillis();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMs, refreshPi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, triggerMs, refreshPi);
        }
    }

    /**
     * Fetches current and next month JAKIM e-Solat schedules from api.waktusolat.app
     * on a background thread and updates the 30-day native alarm cache.
     */
    public static boolean fetchAndScheduleMonthlyFromNetwork(Context context) {
        String zone = AzanPreferences.getZone(context);
        Calendar nowCal = Calendar.getInstance(MALAYSIA_TZ);
        int year1 = nowCal.get(Calendar.YEAR);
        int month1 = nowCal.get(Calendar.MONTH) + 1;

        Calendar nextCal = (Calendar) nowCal.clone();
        nextCal.add(Calendar.MONTH, 1);
        int year2 = nextCal.get(Calendar.YEAR);
        int month2 = nextCal.get(Calendar.MONTH) + 1;

        JSONArray combined = new JSONArray();
        boolean ok1 = appendMonthFromApi(zone, year1, month1, combined);
        boolean ok2 = appendMonthFromApi(zone, year2, month2, combined);

        if ((ok1 || ok2) && combined.length() > 0) {
            String ym = String.format(Locale.US, "%04d-%02d", year1, month1);
            AzanPreferences.setScheduleJson(context, combined.toString(), ym);
            scheduleFromCachedJson(context);
            return true;
        }

        AzanPreferences.setNeedsRefresh(context, true);
        AzanWidgetProvider.updateAllWidgets(context);
        return false;
    }

    private static boolean appendMonthFromApi(String zone, int year, int month, JSONArray out) {
        HttpURLConnection conn = null;
        try {
            String urlStr = String.format(
                Locale.US,
                "https://api.waktusolat.app/v2/solat/%s?year=%d&month=%d",
                zone,
                year,
                month
            );
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(10000);
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("User-Agent", "QuranPulseMalaysia-Android/1.0");

            if (conn.getResponseCode() != 200) {
                return false;
            }

            StringBuilder sb = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
            }

            JSONObject root = new JSONObject(sb.toString());
            JSONArray prayers = root.optJSONArray("prayers");
            if (prayers == null) return false;

            SimpleDateFormat hhmm = new SimpleDateFormat("HH:mm", Locale.US);
            hhmm.setTimeZone(MALAYSIA_TZ);

            for (int i = 0; i < prayers.length(); i++) {
                JSONObject item = prayers.optJSONObject(i);
                if (item == null) continue;
                int day = item.optInt("day", i + 1);
                String dateStr = String.format(Locale.US, "%04d-%02d-%02d", year, month, day);

                JSONObject dayObj = new JSONObject();
                dayObj.put("date", dateStr);
                dayObj.put("fajr", formatTimeField(item, "fajr", hhmm));
                dayObj.put("dhuhr", formatTimeField(item, "dhuhr", hhmm));
                dayObj.put("asr", formatTimeField(item, "asr", hhmm));
                dayObj.put("maghrib", formatTimeField(item, "maghrib", hhmm));
                dayObj.put("isha", formatTimeField(item, "isha", hhmm));
                out.put(dayObj);
            }
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Failed monthly e-Solat refresh for " + zone + " " + year + "-" + month, e);
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String formatTimeField(JSONObject item, String key, SimpleDateFormat hhmm) {
        Object val = item.opt(key);
        if (val instanceof Number) {
            long sec = ((Number) val).longValue();
            return hhmm.format(new Date(sec * 1000L));
        }
        if (val instanceof String) {
            String s = ((String) val).trim();
            if (s.length() >= 5 && s.contains(":")) {
                return s.substring(0, 5);
            }
        }
        return "";
    }

    private static List<NextSlotInfo> parseFutureSlots(String rawJson, long nowMs, long maxHorizonMs) {
        List<NextSlotInfo> list = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(rawJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject dayObj = arr.optJSONObject(i);
                if (dayObj == null) continue;
                String dateStr = dayObj.optString("date", "").trim();
                String[] dateParts = dateStr.split("-");
                if (dateParts.length != 3) continue;

                int year = Integer.parseInt(dateParts[0]);
                int month = Integer.parseInt(dateParts[1]) - 1;
                int day = Integer.parseInt(dateParts[2]);

                for (String[] fieldSpec : PRAYER_FIELDS) {
                    String timeVal = dayObj.optString(fieldSpec[0], "").trim();
                    if (timeVal.isEmpty()) {
                        timeVal = dayObj.optString(fieldSpec[1], "").trim();
                    }
                    if (timeVal.isEmpty() || !timeVal.contains(":")) continue;

                    String[] hm = timeVal.split(":");
                    if (hm.length < 2) continue;
                    int hour = Integer.parseInt(hm[0].trim());
                    int minute = Integer.parseInt(hm[1].trim());
                    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) continue;

                    Calendar cal = Calendar.getInstance(MALAYSIA_TZ);
                    cal.set(Calendar.YEAR, year);
                    cal.set(Calendar.MONTH, month);
                    cal.set(Calendar.DAY_OF_MONTH, day);
                    cal.set(Calendar.HOUR_OF_DAY, hour);
                    cal.set(Calendar.MINUTE, minute);
                    cal.set(Calendar.SECOND, 0);
                    cal.set(Calendar.MILLISECOND, 0);

                    long epochMs = cal.getTimeInMillis();
                    if (epochMs > nowMs + 5000L && epochMs <= maxHorizonMs) {
                        String cleanTime = String.format(Locale.US, "%02d:%02d", hour, minute);
                        list.add(new NextSlotInfo(epochMs, fieldSpec[2], cleanTime, dateStr));
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Unable to parse cached Azan schedule JSON", e);
        }
        return list;
    }
}
