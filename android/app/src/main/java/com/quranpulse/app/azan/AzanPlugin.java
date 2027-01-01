package com.quranpulse.app.azan;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Capacitor Native Bridge exposing Android Azan scheduling, AudioFocus & Silent/DND
 * etiquette diagnostics, Calm OLED widget sync, permission intents, Test/Stop controls,
 * and persistent preferences.
 */
@CapacitorPlugin(name = "AzanNative")
public class AzanPlugin extends Plugin {

    @PluginMethod
    public void scheduleMonthlyAzan(PluginCall call) {
        Context ctx = getContext();
        String zone = call.getString("zone", AzanPreferences.getZone(ctx));
        Boolean enabled = call.getBoolean("enabled");
        Boolean shortAzan = call.getBoolean("shortAzan");
        Boolean respectSilentDnd = call.getBoolean("respectSilentDnd");
        JSArray scheduleArr = call.getArray("schedule");

        if (zone != null && !zone.trim().isEmpty()) {
            AzanPreferences.setZone(ctx, zone);
        }
        if (enabled != null) {
            AzanPreferences.setEnabled(ctx, enabled);
        }
        if (shortAzan != null) {
            AzanPreferences.setShortAzan(ctx, shortAzan);
        }
        if (respectSilentDnd != null) {
            AzanPreferences.setRespectSilentDnd(ctx, respectSilentDnd);
        }
        if (scheduleArr != null && scheduleArr.length() > 0) {
            SimpleDateFormat ymFmt = new SimpleDateFormat("yyyy-MM", Locale.US);
            ymFmt.setTimeZone(TimeZone.getTimeZone("Asia/Kuala_Lumpur"));
            String ym = ymFmt.format(new Date());
            AzanPreferences.setScheduleJson(ctx, scheduleArr.toString(), ym);
        }

        AzanScheduler.ScheduleResult result = AzanScheduler.scheduleFromCachedJson(ctx);
        JSObject ret = buildHealthJson(ctx);
        ret.put("scheduledCount", result.scheduledCount);
        ret.put("nextScheduledAzan", result.nextLabel);
        ret.put("nextScheduledPrayer", result.nextPrayer);
        ret.put("nextScheduledEpochMs", result.nextEpochMs);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAzanHealth(PluginCall call) {
        call.resolve(buildHealthJson(getContext()));
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Context ctx = getContext();
        boolean allowed = AzanScheduler.canScheduleExactAlarms(ctx);
        boolean opened = false;
        if (!allowed && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                opened = true;
            } catch (Exception ignored) {
                opened = false;
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        ret.put("exactAlarmAllowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryOptimizationExemption(PluginCall call) {
        Context ctx = getContext();
        boolean ignored = AzanScheduler.isBatteryOptimizationIgnored(ctx);
        boolean opened = false;
        if (!ignored && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                opened = true;
            } catch (Exception ignoredEx) {
                opened = false;
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        ret.put("batteryOptimizationIgnored", ignored);
        call.resolve(ret);
    }

    @PluginMethod
    public void testAzan(PluginCall call) {
        Context ctx = getContext();
        boolean shortAzan = Boolean.TRUE.equals(call.getBoolean("shortAzan", AzanPreferences.isShortAzan(ctx)));
        String prayerName = call.getString("prayerName", "Ujian");

        Intent serviceIntent = new Intent(ctx, AzanForegroundService.class);
        serviceIntent.setAction(AzanForegroundService.ACTION_PLAY_AZAN);
        serviceIntent.putExtra(AzanForegroundService.EXTRA_PRAYER_NAME, prayerName);
        serviceIntent.putExtra(AzanForegroundService.EXTRA_ZONE, AzanPreferences.getZone(ctx));
        serviceIntent.putExtra(AzanForegroundService.EXTRA_SHORT_AZAN, shortAzan);
        serviceIntent.putExtra(AzanForegroundService.EXTRA_IS_TEST, true);

        ContextCompat.startForegroundService(ctx, serviceIntent);

        JSObject ret = new JSObject();
        ret.put("started", true);
        ret.put("shortAzan", shortAzan);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopAzan(PluginCall call) {
        Context ctx = getContext();
        Intent stopIntent = new Intent(ctx, AzanForegroundService.class);
        stopIntent.setAction(AzanForegroundService.ACTION_STOP_AZAN);
        ctx.startService(stopIntent);

        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void refreshWidget(PluginCall call) {
        int updatedCount = AzanWidgetProvider.updateAllWidgets(getContext());
        JSObject ret = new JSObject();
        ret.put("updated", updatedCount > 0);
        ret.put("widgetCount", updatedCount);
        call.resolve(ret);
    }

    @PluginMethod
    public void setPreferences(PluginCall call) {
        Context ctx = getContext();
        Boolean enabled = call.getBoolean("enabled");
        Boolean shortAzan = call.getBoolean("shortAzan");
        Boolean respectSilentDnd = call.getBoolean("respectSilentDnd");
        String zone = call.getString("zone");

        if (enabled != null) {
            AzanPreferences.setEnabled(ctx, enabled);
        }
        if (shortAzan != null) {
            AzanPreferences.setShortAzan(ctx, shortAzan);
        }
        if (respectSilentDnd != null) {
            AzanPreferences.setRespectSilentDnd(ctx, respectSilentDnd);
        }
        if (zone != null && !zone.trim().isEmpty()) {
            AzanPreferences.setZone(ctx, zone);
        }

        AzanScheduler.scheduleFromCachedJson(ctx);
        AzanWidgetProvider.updateAllWidgets(ctx);
        call.resolve(buildPreferencesJson(ctx));
    }

    @PluginMethod
    public void setDhikrPreferences(PluginCall call) {
        Context ctx = getContext();
        Boolean enabled = call.getBoolean("enabled");
        String time = call.getString("time");
        String frequency = call.getString("frequency");

        if (enabled != null) {
            AzanPreferences.setDhikrEnabled(ctx, enabled);
        }
        if (time != null && !time.trim().isEmpty()) {
            AzanPreferences.setDhikrTime(ctx, time);
        }
        if (frequency != null && !frequency.trim().isEmpty()) {
            AzanPreferences.setDhikrFrequency(ctx, frequency);
        }

        AzanScheduler.scheduleDhikrAlarm(ctx);
        AzanWidgetProvider.updateAllWidgets(ctx);
        call.resolve(buildDhikrJson(ctx));
    }

    @PluginMethod
    public void getDhikrPreferences(PluginCall call) {
        call.resolve(buildDhikrJson(getContext()));
    }

    @PluginMethod
    public void getPreferences(PluginCall call) {
        call.resolve(buildPreferencesJson(getContext()));
    }

    private JSObject buildPreferencesJson(Context ctx) {
        JSObject ret = new JSObject();
        ret.put("enabled", AzanPreferences.isEnabled(ctx));
        ret.put("shortAzan", AzanPreferences.isShortAzan(ctx));
        ret.put("respectSilentDnd", AzanPreferences.isRespectSilentDnd(ctx));
        ret.put("zone", AzanPreferences.getZone(ctx));
        ret.put("lastRefreshYearMonth", AzanPreferences.getLastRefreshYearMonth(ctx));
        ret.put("scheduledCount", AzanPreferences.getScheduledCount(ctx));
        ret.put("dhikrEnabled", AzanPreferences.isDhikrEnabled(ctx));
        ret.put("dhikrTime", AzanPreferences.getDhikrTime(ctx));
        ret.put("dhikrFrequency", AzanPreferences.getDhikrFrequency(ctx));
        return ret;
    }

    private JSObject buildDhikrJson(Context ctx) {
        JSObject ret = new JSObject();
        ret.put("dhikrEnabled", AzanPreferences.isDhikrEnabled(ctx));
        ret.put("dhikrTime", AzanPreferences.getDhikrTime(ctx));
        ret.put("dhikrFrequency", AzanPreferences.getDhikrFrequency(ctx));
        return ret;
    }

    private JSObject buildHealthJson(Context ctx) {
        JSObject ret = new JSObject();
        ret.put("isNative", true);
        ret.put("exactAlarmAllowed", AzanScheduler.canScheduleExactAlarms(ctx));
        ret.put("batteryOptimizationIgnored", AzanScheduler.isBatteryOptimizationIgnored(ctx));
        ret.put("notificationAllowed", AzanScheduler.isNotificationAllowed(ctx));
        ret.put("nextScheduledAzan", AzanPreferences.getNextAzanLabel(ctx));
        ret.put("nextScheduledPrayer", AzanPreferences.getNextAzanPrayer(ctx));
        ret.put("nextScheduledEpochMs", AzanPreferences.getNextAzanEpochMs(ctx));
        ret.put("scheduledCount", AzanPreferences.getScheduledCount(ctx));
        ret.put("shortAzan", AzanPreferences.isShortAzan(ctx));
        ret.put("respectSilentDnd", AzanPreferences.isRespectSilentDnd(ctx));
        ret.put("audioFocusProtected", true);
        ret.put("ringerMode", AzanForegroundService.getRingerModeLabel(ctx));
        ret.put("dndActive", AzanForegroundService.isDndActive(ctx));
        ret.put("widgetInstalledCount", AzanWidgetProvider.getInstalledWidgetCount(ctx));
        ret.put("enabled", AzanPreferences.isEnabled(ctx));
        ret.put("zone", AzanPreferences.getZone(ctx));
        ret.put("lastRefreshYearMonth", AzanPreferences.getLastRefreshYearMonth(ctx));
        ret.put("needsRefresh", AzanPreferences.needsRefresh(ctx));
        return ret;
    }
}
