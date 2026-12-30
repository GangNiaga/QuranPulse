package com.quranpulse.app;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
import android.os.StatFs;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/**
 * Self-contained Capacitor 6 plugin for Google AI Edge LiteRT-LM on Android.
 *
 * <p>Uses runtime reflection to detect {@code com.google.ai.edge.litertlm} so this
 * module compiles cleanly against Capacitor + Android SDK without requiring the
 * opt-in Maven AAR to be cached in Gradle. Inference methods honestly reject with
 * {@code RUNTIME_UNAVAILABLE} or {@code MODEL_NOT_INSTALLED} when the runtime or
 * model file is absent — zero fake AI answers.
 */
@CapacitorPlugin(name = "LiteRtLm")
public class LiteRtLmPlugin extends Plugin {

    private static final String MODEL_DIR_NAME = "ai-edge-models";
    private static final String[] RUNTIME_CLASSES = new String[] {
        "com.google.ai.edge.litertlm.Engine",
        "com.google.ai.edge.litertlm.EngineConfig",
        "com.google.ai.edge.litertlm.LiteRtLm"
    };

    private static final String ERR_RUNTIME_UNAVAILABLE = "RUNTIME_UNAVAILABLE";
    private static final String ERR_MODEL_NOT_INSTALLED = "MODEL_NOT_INSTALLED";
    private static final String ERR_INVALID_FILENAME = "INVALID_FILENAME";
    private static final String ERR_INVALID_URL = "INVALID_URL";
    private static final String ERR_DOWNLOAD_FAILED = "DOWNLOAD_FAILED";

    @PluginMethod
    public void getCapabilities(PluginCall call) {
        Context ctx = getContext();
        File modelDir = getModelDir(ctx);

        long totalRamBytes = 0L;
        long availableRamBytes = 0L;
        ActivityManager am = (ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE);
        if (am != null) {
            ActivityManager.MemoryInfo memInfo = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(memInfo);
            totalRamBytes = memInfo.totalMem;
            availableRamBytes = memInfo.availMem;
        }

        long freeStorageBytes = 0L;
        try {
            StatFs statFs = new StatFs(ctx.getFilesDir().getAbsolutePath());
            freeStorageBytes = statFs.getAvailableBytes();
        } catch (Exception ignored) {
            freeStorageBytes = 0L;
        }

        boolean runtimeAvailable = isRuntimeAvailable();

        JSObject ret = new JSObject();
        ret.put("available", runtimeAvailable);
        ret.put("runtimeAvailable", runtimeAvailable);
        ret.put("deviceModel", Build.MODEL != null ? Build.MODEL : "unknown");
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        ret.put("totalRamBytes", totalRamBytes);
        ret.put("availableRamBytes", availableRamBytes);
        ret.put("freeStorageBytes", freeStorageBytes);
        ret.put("modelDir", modelDir.getAbsolutePath());
        call.resolve(ret);
    }

    @PluginMethod
    public void listModels(PluginCall call) {
        File modelDir = getModelDir(getContext());
        JSArray models = new JSArray();

        if (modelDir.exists() && modelDir.isDirectory()) {
            File[] files = modelDir.listFiles();
            if (files != null) {
                for (File f : files) {
                    if (f.isFile() && isSupportedModelFile(f.getName())) {
                        JSObject item = new JSObject();
                        item.put("filename", f.getName());
                        item.put("sizeBytes", f.length());
                        item.put("path", f.getAbsolutePath());
                        models.put(item);
                    }
                }
            }
        }

        JSObject ret = new JSObject();
        ret.put("modelDir", modelDir.getAbsolutePath());
        ret.put("models", models);
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteModel(PluginCall call) {
        String filename = call.getString("filename");
        if (!isSafeFilename(filename)) {
            call.reject("Invalid model filename.", ERR_INVALID_FILENAME);
            return;
        }

        File target = new File(getModelDir(getContext()), filename);
        if (!target.exists() || !target.isFile()) {
            call.reject("Model file not found: " + filename, ERR_MODEL_NOT_INSTALLED);
            return;
        }

        boolean deleted = target.delete();
        JSObject ret = new JSObject();
        ret.put("deleted", deleted);
        ret.put("filename", filename);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadModel(PluginCall call) {
        String urlStr = call.getString("url");
        String filename = call.getString("filename");

        if (urlStr == null || !urlStr.startsWith("https://")) {
            call.reject("Model URL must use https://.", ERR_INVALID_URL);
            return;
        }
        if (!isSafeFilename(filename)) {
            call.reject("Invalid model filename.", ERR_INVALID_FILENAME);
            return;
        }

        final URL url;
        try {
            url = new URL(urlStr);
            if (!"https".equalsIgnoreCase(url.getProtocol())) {
                call.reject("Model URL must use https://.", ERR_INVALID_URL);
                return;
            }
        } catch (Exception e) {
            call.reject("Malformed model URL: " + e.getMessage(), ERR_INVALID_URL);
            return;
        }

        File target = new File(getModelDir(getContext()), filename);

        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream out = null;
            boolean success = false;
            try {
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(60000);
                conn.setInstanceFollowRedirects(true);
                conn.connect();

                int code = conn.getResponseCode();
                if (code != HttpURLConnection.HTTP_OK) {
                    call.reject("Download failed with HTTP " + code, ERR_DOWNLOAD_FAILED);
                    return;
                }

                in = new BufferedInputStream(conn.getInputStream());
                out = new FileOutputStream(target);
                byte[] buffer = new byte[8192];
                long totalBytes = 0L;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    out.write(buffer, 0, read);
                    totalBytes += read;
                }
                out.flush();
                success = true;

                JSObject ret = new JSObject();
                ret.put("filename", filename);
                ret.put("bytes", totalBytes);
                ret.put("path", target.getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Model download failed: " + e.getMessage(), ERR_DOWNLOAD_FAILED);
            } finally {
                if (out != null) {
                    try { out.close(); } catch (Exception ignored) {}
                }
                if (in != null) {
                    try { in.close(); } catch (Exception ignored) {}
                }
                if (conn != null) {
                    conn.disconnect();
                }
                if (!success && target.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    target.delete();
                }
            }
        }).start();
    }

    @PluginMethod
    public void generateText(PluginCall call) {
        handleInferenceGuard(call, "generateText");
    }

    @PluginMethod
    public void embedText(PluginCall call) {
        handleInferenceGuard(call, "embedText");
    }

    @PluginMethod
    public void transcribeAudio(PluginCall call) {
        handleInferenceGuard(call, "transcribeAudio");
    }

    @PluginMethod
    public void analyzeImage(PluginCall call) {
        handleInferenceGuard(call, "analyzeImage");
    }

    private void handleInferenceGuard(PluginCall call, String operation) {
        if (!isRuntimeAvailable()) {
            call.reject(
                "LiteRT-LM native runtime (com.google.ai.edge.litertlm) is not installed in this build.",
                ERR_RUNTIME_UNAVAILABLE
            );
            return;
        }

        String modelFilename = call.getString("model");
        if (modelFilename != null && !modelFilename.isEmpty()) {
            if (!isSafeFilename(modelFilename)) {
                call.reject("Invalid model filename.", ERR_INVALID_FILENAME);
                return;
            }
            File modelFile = new File(getModelDir(getContext()), modelFilename);
            if (!modelFile.exists() || !modelFile.isFile()) {
                call.reject("Model not installed: " + modelFilename, ERR_MODEL_NOT_INSTALLED);
                return;
            }
        } else {
            File modelDir = getModelDir(getContext());
            if (!hasAnyModelFile(modelDir)) {
                call.reject("No LiteRT-LM model installed in " + modelDir.getAbsolutePath(), ERR_MODEL_NOT_INSTALLED);
                return;
            }
        }

        call.reject(
            "LiteRT-LM runtime detected, but native invocation for '" + operation
                + "' requires binding the opt-in litertlm-android AAR.",
            ERR_RUNTIME_UNAVAILABLE
        );
    }

    private File getModelDir(Context ctx) {
        File dir = new File(ctx.getFilesDir(), MODEL_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    private boolean isRuntimeAvailable() {
        for (String className : RUNTIME_CLASSES) {
            try {
                Class.forName(className, false, getClass().getClassLoader());
                return true;
            } catch (ClassNotFoundException ignored) {
                // Keep checking candidate classes.
            }
        }
        return false;
    }

    private boolean isSupportedModelFile(String name) {
        String lower = name.toLowerCase(Locale.US);
        return lower.endsWith(".litertlm") || lower.endsWith(".tflite");
    }

    private boolean hasAnyModelFile(File dir) {
        if (!dir.exists() || !dir.isDirectory()) {
            return false;
        }
        File[] files = dir.listFiles();
        if (files == null) {
            return false;
        }
        for (File f : files) {
            if (f.isFile() && isSupportedModelFile(f.getName())) {
                return true;
            }
        }
        return false;
    }

    private boolean isSafeFilename(String filename) {
        if (filename == null || filename.isEmpty()) {
            return false;
        }
        if (filename.contains("..") || filename.contains("/") || filename.contains("\\") || filename.indexOf('\0') >= 0) {
            return false;
        }
        return isSupportedModelFile(filename);
    }
}
