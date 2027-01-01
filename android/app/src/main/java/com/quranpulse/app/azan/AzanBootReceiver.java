package com.quranpulse.app.azan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/**
 * Restores all cached 30-day Azan alarms and updates Calm OLED home screen widgets
 * after device reboot, app update, clock/timezone changes, or Exact Alarm permission changes.
 */
public class AzanBootReceiver extends BroadcastReceiver {
    private static final String TAG = "QuranPulseAzanBoot";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        Context appCtx = context.getApplicationContext();
        Log.i(TAG, "Rescheduling cached Azan alarms and refreshing widgets after event: " + action);
        AzanScheduler.scheduleFromCachedJson(appCtx);
        AzanScheduler.scheduleDhikrAlarm(appCtx);
        AzanWidgetProvider.updateAllWidgets(appCtx);
    }
}
