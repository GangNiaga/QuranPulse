package com.quranpulse.app;

import android.media.AudioManager;
import android.os.Bundle;
import android.view.KeyEvent;

import com.getcapacitor.BridgeActivity;
import com.quranpulse.app.azan.AzanForegroundService;
import com.quranpulse.app.azan.AzanPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AzanPlugin.class);
        registerPlugin(LiteRtLmPlugin.class);
        super.onCreate(savedInstanceState);
        setVolumeControlStream(AudioManager.STREAM_ALARM);
    }

    @Override
    public void onResume() {
        super.onResume();
        setVolumeControlStream(
            AzanForegroundService.isPlaying()
                ? AudioManager.STREAM_ALARM
                : AudioManager.USE_DEFAULT_STREAM_TYPE
        );
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // When Azan is playing, Volume Down only lowers STREAM_ALARM volume — never kills the service
        if (keyCode == KeyEvent.KEYCODE_VOLUME_DOWN && AzanForegroundService.isPlaying()) {
            setVolumeControlStream(AudioManager.STREAM_ALARM);
            AzanForegroundService.lowerAlarmVolumeStep(this);
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
