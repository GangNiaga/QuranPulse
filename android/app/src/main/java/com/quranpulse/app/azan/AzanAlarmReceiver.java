package com.quranpulse.app.azan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import androidx.core.content.ContextCompat;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Receives exact prayer time alarms and monthly pre-day-25 e-Solat refresh triggers.
 * Strictly honors the user's Azan-disabled toggle and updates home screen widgets.
 */
public class AzanAlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "QuranPulseAzanReceiver";
    private static final ExecutorService REFRESH_EXECUTOR = Executors.newSingleThreadExecutor();

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        if (AzanScheduler.ACTION_TRIGGER_AZAN.equals(action)) {
            AzanWidgetProvider.updateAllWidgets(context);

            if (!AzanPreferences.isEnabled(context)) {
                Log.i(TAG, "Azan disabled by user preference; skipping playback cleanly.");
                return;
            }
            String prayerName = intent.getStringExtra(AzanScheduler.EXTRA_PRAYER_NAME);
            String zone = intent.getStringExtra(AzanScheduler.EXTRA_ZONE);
            if (zone == null || zone.isEmpty()) {
                zone = AzanPreferences.getZone(context);
            }

            Intent serviceIntent = new Intent(context, AzanForegroundService.class);
            serviceIntent.setAction(AzanForegroundService.ACTION_PLAY_AZAN);
            serviceIntent.putExtra(AzanForegroundService.EXTRA_PRAYER_NAME, prayerName);
            serviceIntent.putExtra(AzanForegroundService.EXTRA_ZONE, zone);
            serviceIntent.putExtra(AzanForegroundService.EXTRA_SHORT_AZAN, AzanPreferences.isShortAzan(context));
            serviceIntent.putExtra(AzanForegroundService.EXTRA_IS_TEST, false);

            try {
                ContextCompat.startForegroundService(context, serviceIntent);
            } catch (Exception e) {
                Log.e(TAG, "Unable to start AzanForegroundService", e);
            }
            return;
        }

        if (AzanScheduler.ACTION_TRIGGER_DHIKR.equals(action)) {
            AzanWidgetProvider.updateAllWidgets(context);

            if (!AzanPreferences.isDhikrEnabled(context)) {
                Log.i(TAG, "Dhikr reminder disabled by user preference; skipping notification.");
                return;
            }

            Intent serviceIntent = new Intent(context, AzanForegroundService.class);
            serviceIntent.setAction(AzanForegroundService.ACTION_SHOW_DHIKR);

            try {
                ContextCompat.startForegroundService(context, serviceIntent);
            } catch (Exception e) {
                Log.e(TAG, "Unable to start AzanForegroundService for dhikr", e);
            }
            return;
        }

        if (AzanScheduler.ACTION_REFRESH_MONTHLY_CACHE.equals(action)) {
            PendingResult pendingResult = goAsync();
            Context appCtx = context.getApplicationContext();
            REFRESH_EXECUTOR.execute(() -> {
                try {
                    AzanScheduler.fetchAndScheduleMonthlyFromNetwork(appCtx);
                } finally {
                    pendingResult.finish();
                }
            });
        }
    }
}
