package com.quranpulse.app.azan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;

import java.util.Random;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;

import com.quranpulse.app.MainActivity;
import com.quranpulse.app.R;

/**
 * Android Foreground Service (mediaPlayback) for QuranPulse "Anti-Putus & Beradab" Azan:
 * 1. Requests AudioFocus (AUDIOFOCUS_GAIN_TRANSIENT, USAGE_ALARM) so incoming WhatsApp
 *    notifications NEVER cut off or abort Azan playback; abandons focus cleanly on finish.
 * 2. Strictly respects Silent/Vibrate ringer mode (RINGER_MODE_SILENT / RINGER_MODE_VIBRATE),
 *    Do Not Disturb (INTERRUPTION_FILTER_NONE / PRIORITY / ALARMS), and user's Azan-disabled
 *    toggle — NEVER plays loud audio when phone is silent/DND or Azan is disabled.
 * 3. Plays on USAGE_ALARM / STREAM_ALARM so hardware Volume Down smoothly lowers volume
 *    instead of killing the service; exposes "Hentikan Azan" action & "Azan Ringkas (Mod Pejabat)".
 */
public class AzanForegroundService extends Service {
    private static final String TAG = "QuranPulseAzanService";
    public static final String CHANNEL_ID = "quranpulse_azan_media_v1";
    public static final int NOTIFICATION_ID = 77101;
    public static final int NOTIFICATION_ID_SILENT = 77102;

    public static final String ACTION_PLAY_AZAN = "com.quranpulse.app.azan.ACTION_PLAY_AZAN";
    public static final String ACTION_STOP_AZAN = "com.quranpulse.app.azan.ACTION_STOP_AZAN";
    public static final String ACTION_SHOW_DHIKR = "com.quranpulse.app.azan.ACTION_SHOW_DHIKR";
    public static final String ACTION_OFF_DHIKR = "com.quranpulse.app.azan.ACTION_OFF_DHIKR";

    public static final String EXTRA_PRAYER_NAME = "prayer_name";
    public static final String EXTRA_ZONE = "zone";
    public static final String EXTRA_SHORT_AZAN = "short_azan";
    public static final String EXTRA_IS_TEST = "is_test";

    private static volatile boolean activePlayback = false;

    // Calm dhikr reminder phrases — Arabic script with casual Malay lowercase label.
    // No Quran verses, no prophecy/angel imagery — JAKIM 2024 compliant.
    private static final String[][] DHIKR_PHRASES = new String[][] {
        { "سُبْحَانَ اللَّهِ", "ingat allah sekejap" },
        { "اَلْحَمْدُ لِلَّهِ", "syukur kepada allah" },
        { "اللَّهُ أَكْبَرُ", "allah agung" },
        { "لَآ اِلَہَ اِلَّا اَلَّهُ", "tiada tuhan selain allah" },
        { "اَسْتَغْفِرُ اللَّهَ", "minta maaf kepada allah" },
    };

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;

    private final AudioManager.OnAudioFocusChangeListener audioFocusChangeListener = focusChange -> {
        if (mediaPlayer == null) return;
        switch (focusChange) {
            case AudioManager.AUDIOFOCUS_GAIN:
                try {
                    mediaPlayer.setVolume(1.0f, 1.0f);
                } catch (Exception ignored) {}
                break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT:
                // Incoming notification (e.g. WhatsApp) — briefly soften volume, NEVER stop Azan
                try {
                    mediaPlayer.setVolume(0.35f, 0.35f);
                } catch (Exception ignored) {}
                break;
            case AudioManager.AUDIOFOCUS_LOSS:
                // Permanent focus loss (e.g. incoming voice call) — stop respectfully
                stopPlaybackAndSelf();
                break;
            default:
                break;
        }
    };

    public static boolean isPlaying() {
        return activePlayback;
    }

    /**
     * Adjusts only STREAM_ALARM volume downward when hardware Volume Down is pressed
     * while Azan is active — never kills the foreground service abruptly.
     */
    public static void lowerAlarmVolumeStep(Context context) {
        AudioManager am = (AudioManager) context.getApplicationContext().getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            am.adjustStreamVolume(
                AudioManager.STREAM_ALARM,
                AudioManager.ADJUST_LOWER,
                AudioManager.FLAG_SHOW_UI
            );
        }
    }

    public static String getRingerModeLabel(Context context) {
        AudioManager am = (AudioManager) context.getApplicationContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return "unknown";
        int mode = am.getRingerMode();
        if (mode == AudioManager.RINGER_MODE_SILENT) return "silent";
        if (mode == AudioManager.RINGER_MODE_VIBRATE) return "vibrate";
        return "normal";
    }

    public static boolean isDndActive(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return false;
        }
        NotificationManager nm = (NotificationManager) context.getApplicationContext()
            .getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        int filter = nm.getCurrentInterruptionFilter();
        return filter == NotificationManager.INTERRUPTION_FILTER_NONE
            || filter == NotificationManager.INTERRUPTION_FILTER_PRIORITY
            || filter == NotificationManager.INTERRUPTION_FILTER_ALARMS;
    }

    /**
     * Checks etiquette policy before playing loud audio:
     * returns null if playback is allowed, or a Bahasa Melayu suppression reason if audio must be muted.
     */
    @Nullable
    public static String getAudioSuppressionReason(Context context, boolean isTest) {
        if (!isTest && !AzanPreferences.isEnabled(context)) {
            return "Azan dimatikan oleh pengguna";
        }
        if (isTest || !AzanPreferences.isRespectSilentDnd(context)) {
            return null;
        }

        AudioManager am = (AudioManager) context.getApplicationContext().getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            int ringerMode = am.getRingerMode();
            if (ringerMode == AudioManager.RINGER_MODE_SILENT) {
                return "Mod Senyap aktif — notifikasi tanpa bunyi";
            }
            if (ringerMode == AudioManager.RINGER_MODE_VIBRATE) {
                return "Mod Getar aktif — notifikasi & getaran sahaja";
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            NotificationManager nm = (NotificationManager) context.getApplicationContext()
                .getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                int filter = nm.getCurrentInterruptionFilter();
                if (filter == NotificationManager.INTERRUPTION_FILTER_NONE) {
                    return "Mod Jangan Ganggu (Senyap Penuh) aktif";
                }
                if (filter == NotificationManager.INTERRUPTION_FILTER_PRIORITY) {
                    return "Mod Jangan Ganggu (Keutamaan) aktif";
                }
                if (filter == NotificationManager.INTERRUPTION_FILTER_ALARMS) {
                    return "Mod Jangan Ganggu (Penggera Sahaja) aktif";
                }
            }
        }

        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        ensureNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP_AZAN.equals(intent.getAction())) {
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && ACTION_OFF_DHIKR.equals(intent.getAction())) {
            AzanPreferences.setDhikrEnabled(this, false);
            AzanScheduler.scheduleDhikrAlarm(this);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null && ACTION_SHOW_DHIKR.equals(intent.getAction())) {
            ensureNotificationChannel();
            showDhikrNotification(this);
            // Re-arm the next dhikr occurrence (daily or weekly)
            AzanScheduler.scheduleDhikrAlarm(this);
            return START_NOT_STICKY;
        }

        String prayerName = intent != null ? intent.getStringExtra(EXTRA_PRAYER_NAME) : null;
        if (prayerName == null || prayerName.trim().isEmpty()) {
            prayerName = "Solat";
        }
        String zone = intent != null ? intent.getStringExtra(EXTRA_ZONE) : null;
        if (zone == null || zone.trim().isEmpty()) {
            zone = AzanPreferences.getZone(this);
        }
        boolean shortAzan = intent != null
            ? intent.getBooleanExtra(EXTRA_SHORT_AZAN, AzanPreferences.isShortAzan(this))
            : AzanPreferences.isShortAzan(this);
        boolean isTest = intent != null && intent.getBooleanExtra(EXTRA_IS_TEST, false);

        // Always satisfy startForeground contract first on Android 14–16
        Notification ongoingNotification = buildOngoingNotification(prayerName, zone, shortAzan, isTest);
        int fgType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
            ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            : 0;
        ServiceCompat.startForeground(this, NOTIFICATION_ID, ongoingNotification, fgType);

        // Respect Azan-disabled, Silent/Vibrate, and DND 100%
        String suppressionReason = getAudioSuppressionReason(this, isTest);
        if (suppressionReason != null) {
            Log.i(TAG, "Suppressing loud Azan audio: " + suppressionReason);
            if (!isTest && AzanPreferences.isEnabled(this)) {
                handleQuietPrayerAlert(prayerName, zone, suppressionReason);
            }
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        acquireWakeLock();
        startAzanPlayback(shortAzan);
        AzanWidgetProvider.updateAllWidgets(this);

        return START_NOT_STICKY;
    }

    private void handleQuietPrayerAlert(String prayerName, String zone, String reason) {
        // Gentle vibration ONLY in RINGER_MODE_VIBRATE when not in Total Silence DND
        boolean allowVibrate = false;
        if (audioManager != null && audioManager.getRingerMode() == AudioManager.RINGER_MODE_VIBRATE) {
            boolean totalSilence = false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                totalSilence = nm != null && nm.getCurrentInterruptionFilter() == NotificationManager.INTERRUPTION_FILTER_NONE;
            }
            allowVibrate = !totalSilence;
        }

        if (allowVibrate) {
            triggerGentleVibration();
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this,
            103,
            openIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        Notification quietNotification = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Masuk Waktu " + prayerName + " (" + zone + ")")
            .setContentText(reason + ".")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setSilent(!allowVibrate)
            .setContentIntent(openPi)
            .build();

        try {
            if (AzanScheduler.isNotificationAllowed(this)) {
                NotificationManagerCompat.from(this).notify(NOTIFICATION_ID_SILENT, quietNotification);
            }
        } catch (SecurityException se) {
            Log.w(TAG, "Notification permission unavailable for quiet alert", se);
        }
    }

    private void triggerGentleVibration() {
        long[] pattern = new long[] { 0, 220, 140, 220 };
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) {
                    vm.getDefaultVibrator().vibrate(VibrationEffect.createWaveform(pattern, -1));
                }
            } else {
                Vibrator vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (vibrator != null && vibrator.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
                    } else {
                        vibrateLegacy(vibrator, pattern);
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Gentle vibration skipped", e);
        }
    }

    @SuppressWarnings("deprecation")
    private void vibrateLegacy(Vibrator vibrator, long[] pattern) {
        vibrator.vibrate(pattern, -1);
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing != null) return;

            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Azan Waktu Solat (QuranPulse)",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Main balik audio azan penuh atau Azan Ringkas (Mod Pejabat) untuk waktu solat JAKIM.");
            channel.setSound(null, null); // Audio is played cleanly via MediaPlayer on USAGE_ALARM
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(channel);
        }
    }

    private Notification buildOngoingNotification(String prayerName, String zone, boolean shortAzan, boolean isTest) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this,
            101,
            openIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        Intent stopIntent = new Intent(this, AzanForegroundService.class);
        stopIntent.setAction(ACTION_STOP_AZAN);
        PendingIntent stopPi = PendingIntent.getService(
            this,
            102,
            stopIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        String modeLabel = shortAzan ? "Azan Ringkas (Mod Pejabat)" : "Azan Penuh";
        String title = isTest
            ? ("Ujian " + modeLabel + " • QuranPulse")
            : ("Masuk Waktu " + prayerName + " (" + zone + ")");
        String body = isTest
            ? "Audio azan sedang diuji. Tekan Volume Down untuk perlahankan atau Hentikan Azan."
            : "Telah masuk waktu solat fardu " + prayerName + ". Volume Down perlahankan bunyi; tekan Hentikan Azan untuk tamatkan.";

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setContentIntent(openPi)
            .addAction(0, "Hentikan Azan", stopPi)
            .build();
    }

    /**
     * Shows a calm dhikr reminder notification: Arabic phrase + casual Malay lowercase label.
     * One-tap to dismiss; an "Matikan" action turns the reminder off.
     */
    private void showDhikrNotification(Context ctx) {
        String[] phrase = pickRandomDhikr();
        String arabic = phrase[0];
        String label = phrase[1];

        Intent dismissIntent = new Intent(this, AzanForegroundService.class);
        dismissIntent.setAction(ACTION_OFF_DHIKR);
        PendingIntent offPi = PendingIntent.getService(
            this,
            105,
            dismissIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this,
            106,
            openIntent,
            AzanScheduler.pendingIntentFlags(PendingIntent.FLAG_UPDATE_CURRENT)
        );

        Notification dhikrNotification = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(arabic)
            .setContentText(label)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setSilent(true)
            .setContentIntent(openPi)
            .addAction(0, "Matikan", offPi)
            .build();

        try {
            if (AzanScheduler.isNotificationAllowed(this)) {
                NotificationManagerCompat.from(this).notify(77103, dhikrNotification);
            }
        } catch (SecurityException se) {
            Log.w(TAG, "Notification permission unavailable for dhikr reminder", se);
        }
    }

    private String[] pickRandomDhikr() {
        Random rnd = new Random();
        return DHIKR_PHRASES[rnd.nextInt(DHIKR_PHRASES.length)];
    }

    private AudioAttributes buildAlarmAudioAttributes() {
        return new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
    }

    private boolean requestAzanAudioFocus(AudioAttributes attrs) {
        if (audioManager == null) return true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs)
                .setAcceptsDelayedFocusGain(false)
                .setWillPauseWhenDucked(false)
                .setOnAudioFocusChangeListener(audioFocusChangeListener)
                .build();
            int res = audioManager.requestAudioFocus(audioFocusRequest);
            return res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
        return requestLegacyAudioFocus();
    }

    @SuppressWarnings("deprecation")
    private boolean requestLegacyAudioFocus() {
        int res = audioManager.requestAudioFocus(
            audioFocusChangeListener,
            AudioManager.STREAM_ALARM,
            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
        );
        return res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }

    private void abandonAzanAudioFocus() {
        if (audioManager == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest != null) {
                    audioManager.abandonAudioFocusRequest(audioFocusRequest);
                    audioFocusRequest = null;
                }
            } else {
                abandonLegacyAudioFocus();
            }
        } catch (Exception e) {
            Log.w(TAG, "Unable to abandon audio focus cleanly", e);
        }
    }

    @SuppressWarnings("deprecation")
    private void abandonLegacyAudioFocus() {
        audioManager.abandonAudioFocus(audioFocusChangeListener);
    }

    private void acquireWakeLock() {
        releaseWakeLock();
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "QuranPulse:AzanPlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire(5 * 60 * 1000L); // Bounded 5 min safety timeout
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
                // Already released
            }
        }
        wakeLock = null;
    }

    private void startAzanPlayback(boolean shortAzan) {
        stopMediaPlayer();
        AudioAttributes attrs = buildAlarmAudioAttributes();
        boolean granted = requestAzanAudioFocus(attrs);
        if (!granted) {
            Log.w(TAG, "AudioFocus not granted (e.g. active phone call); skipping Azan playback cleanly");
            stopPlaybackAndSelf();
            return;
        }

        int rawResId = shortAzan ? R.raw.azan_short : R.raw.azan_full;
        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(attrs);
            Uri uri = Uri.parse("android.resource://" + getPackageName() + "/" + rawResId);
            mediaPlayer.setDataSource(getApplicationContext(), uri);
            mediaPlayer.setLooping(false);
            mediaPlayer.setOnCompletionListener(mp -> stopPlaybackAndSelf());
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                Log.e(TAG, "Azan MediaPlayer error what=" + what + " extra=" + extra);
                stopPlaybackAndSelf();
                return true;
            });
            mediaPlayer.prepare();
            activePlayback = true;
            mediaPlayer.start();
        } catch (Exception e) {
            Log.e(TAG, "Failed to start Azan MediaPlayer", e);
            stopPlaybackAndSelf();
        }
    }

    private void stopMediaPlayer() {
        activePlayback = false;
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
    }

    private void stopPlaybackAndSelf() {
        stopMediaPlayer();
        abandonAzanAudioFocus();
        releaseWakeLock();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        stopMediaPlayer();
        abandonAzanAudioFocus();
        releaseWakeLock();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
