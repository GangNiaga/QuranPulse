package com.quranpulse.app.azan;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import com.quranpulse.app.MainActivity;
import com.quranpulse.app.R;

/**
 * Calm OLED Gold Home Screen & Lock Screen Widget showing next JAKIM prayer name,
 * prayer time (MYT), human-readable Malay countdown, and JAKIM zone code.
 */
public class AzanWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH_WIDGET = "com.quranpulse.app.azan.ACTION_REFRESH_WIDGET";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, widgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (ACTION_REFRESH_WIDGET.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            || Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            updateAllWidgets(context);
        }
    }

    public static int getInstalledWidgetCount(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context.getApplicationContext());
            if (manager == null) return 0;
            ComponentName provider = new ComponentName(context.getApplicationContext(), AzanWidgetProvider.class);
            int[] ids = manager.getAppWidgetIds(provider);
            return ids != null ? ids.length : 0;
        } catch (Exception ignored) {
            return 0;
        }
    }

    public static int updateAllWidgets(Context context) {
        Context appCtx = context.getApplicationContext();
        AppWidgetManager manager = AppWidgetManager.getInstance(appCtx);
        if (manager == null) return 0;
        ComponentName provider = new ComponentName(appCtx, AzanWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        if (ids == null || ids.length == 0) return 0;

        for (int widgetId : ids) {
            updateSingleWidget(appCtx, manager, widgetId);
        }
        return ids.length;
    }

    private static void updateSingleWidget(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_prayer_countdown);
        String zone = AzanPreferences.getZone(context);
        long nowMs = System.currentTimeMillis();

        AzanScheduler.NextSlotInfo nextSlot = AzanScheduler.findNextUpcomingSlot(context, nowMs);
        views.setTextViewText(R.id.widget_zone_code, zone);

        if (nextSlot != null) {
            views.setTextViewText(R.id.widget_prayer_name, nextSlot.prayerLabel);
            views.setTextViewText(R.id.widget_prayer_time, nextSlot.timeLabel);
            views.setTextViewText(R.id.widget_countdown, formatCountdownMs(nextSlot.triggerAtMs - nowMs));
        } else {
            long savedEpoch = AzanPreferences.getNextAzanEpochMs(context);
            String savedPrayer = AzanPreferences.getNextAzanPrayer(context);
            if (savedEpoch > nowMs && !savedPrayer.isEmpty()) {
                views.setTextViewText(R.id.widget_prayer_name, savedPrayer);
                views.setTextViewText(R.id.widget_prayer_time, "--:--");
                views.setTextViewText(R.id.widget_countdown, formatCountdownMs(savedEpoch - nowMs));
            } else {
                views.setTextViewText(R.id.widget_prayer_name, "Solat Seterusnya");
                views.setTextViewText(R.id.widget_prayer_time, "--:--");
                views.setTextViewText(R.id.widget_countdown, "Buka app untuk segerak 30 hari");
            }
        }

        // Tapping widget opens QuranPulse directly
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            context,
            200 + appWidgetId,
            openIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPi);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    static String formatCountdownMs(long diffMs) {
        if (diffMs <= 60_000L) {
            return "Kurang 1 minit lagi";
        }
        long totalMinutes = diffMs / 60_000L;
        long hours = totalMinutes / 60L;
        long minutes = totalMinutes % 60L;
        if (hours > 0 && minutes > 0) {
            return "Dalam " + hours + "j " + minutes + "m";
        }
        if (hours > 0) {
            return "Dalam " + hours + " jam";
        }
        return "Dalam " + minutes + " minit";
    }
}
