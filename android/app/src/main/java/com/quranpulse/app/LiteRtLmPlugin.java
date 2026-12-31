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
import java.net.InetAddress;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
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
    private static final long MAX_MODEL_BYTES = 2L * 1024L * 1024L * 1024L; // 2 GiB hard cap
    private static final int MAX_REDIRECTS = 3;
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
    private static final String ERR_MODEL_TOO_LARGE = "MODEL_TOO_LARGE";
    private static final String ERR_CHECKSUM_MISMATCH = "CHECKSUM_MISMATCH";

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
        String rawExpectedSha256 = call.getString("expectedSha256");

        if (urlStr == null || !urlStr.startsWith("https://")) {
            call.reject("Model URL must use https://.", ERR_INVALID_URL);
            return;
        }
        if (!isSafeFilename(filename)) {
            call.reject("Invalid model filename.", ERR_INVALID_FILENAME);
            return;
        }

        final String expectedSha256;
        if (rawExpectedSha256 != null && !rawExpectedSha256.trim().isEmpty()) {
            expectedSha256 = rawExpectedSha256.trim().toLowerCase(Locale.US);
            if (!expectedSha256.matches("^[0-9a-f]{64}$")) {
                call.reject("Invalid expectedSha256 format (must be 64 hex characters).", ERR_CHECKSUM_MISMATCH);
                return;
            }
        } else {
            expectedSha256 = null;
        }

        final URL initialUrl;
        try {
            initialUrl = new URL(urlStr);
            validateUrlSyntaxAndHostLiteral(initialUrl);
        } catch (IllegalArgumentException e) {
            call.reject(e.getMessage(), ERR_INVALID_URL);
            return;
        } catch (Exception e) {
            call.reject("Malformed model URL: " + e.getMessage(), ERR_INVALID_URL);
            return;
        }

        final File modelDir = getModelDir(getContext());
        final File target = new File(modelDir, filename);

        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream out = null;
            File tempFile = null;
            try {
                URL currentUrl = initialUrl;
                int redirectCount = 0;

                while (true) {
                    validateHttpsPublicUrl(currentUrl);

                    conn = (HttpURLConnection) currentUrl.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(60000);
                    conn.setInstanceFollowRedirects(false);
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (isRedirectStatus(code)) {
                        if (redirectCount >= MAX_REDIRECTS) {
                            call.reject(
                                "Too many redirects while downloading model (max " + MAX_REDIRECTS + ").",
                                ERR_INVALID_URL
                            );
                            return;
                        }
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        if (location == null || location.trim().isEmpty()) {
                            call.reject("Redirect response missing Location header.", ERR_INVALID_URL);
                            return;
                        }
                        currentUrl = new URL(currentUrl, location.trim());
                        redirectCount++;
                        continue;
                    }

                    if (code != HttpURLConnection.HTTP_OK) {
                        call.reject("Download failed with HTTP " + code, ERR_DOWNLOAD_FAILED);
                        return;
                    }
                    break;
                }

                String contentLengthHeader = conn.getHeaderField("Content-Length");
                if (contentLengthHeader != null && !contentLengthHeader.trim().isEmpty()) {
                    final long declaredLength;
                    try {
                        declaredLength = Long.parseLong(contentLengthHeader.trim());
                    } catch (NumberFormatException nfe) {
                        call.reject("Invalid Content-Length header in model response.", ERR_DOWNLOAD_FAILED);
                        return;
                    }
                    if (declaredLength < 0L) {
                        call.reject("Negative Content-Length header in model response.", ERR_DOWNLOAD_FAILED);
                        return;
                    }
                    if (declaredLength > MAX_MODEL_BYTES) {
                        call.reject(
                            "Model Content-Length (" + declaredLength + " bytes) exceeds 2 GiB limit.",
                            ERR_MODEL_TOO_LARGE
                        );
                        return;
                    }
                }

                tempFile = File.createTempFile("litert_", ".part", modelDir);
                MessageDigest sha256 = MessageDigest.getInstance("SHA-256");

                in = new BufferedInputStream(conn.getInputStream());
                out = new FileOutputStream(tempFile);
                byte[] buffer = new byte[8192];
                long totalBytes = 0L;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    totalBytes += read;
                    if (totalBytes > MAX_MODEL_BYTES) {
                        call.reject(
                            "Model stream exceeded maximum allowed size of 2 GiB.",
                            ERR_MODEL_TOO_LARGE
                        );
                        return;
                    }
                    sha256.update(buffer, 0, read);
                    out.write(buffer, 0, read);
                }
                out.flush();
                out.close();
                out = null;

                String actualSha256 = toHexLower(sha256.digest());
                if (expectedSha256 != null) {
                    boolean matches = MessageDigest.isEqual(
                        actualSha256.getBytes(StandardCharsets.UTF_8),
                        expectedSha256.getBytes(StandardCharsets.UTF_8)
                    );
                    if (!matches) {
                        //noinspection ResultOfMethodCallIgnored
                        tempFile.delete();
                        call.reject(
                            "Model SHA-256 checksum mismatch (expected " + expectedSha256 + ", got " + actualSha256 + ").",
                            ERR_CHECKSUM_MISMATCH
                        );
                        return;
                    }
                }

                if (target.exists() && !target.delete()) {
                    call.reject("Failed to replace existing model file.", ERR_DOWNLOAD_FAILED);
                    return;
                }
                if (!tempFile.renameTo(target)) {
                    call.reject("Failed to finalize downloaded model file.", ERR_DOWNLOAD_FAILED);
                    return;
                }

                JSObject ret = new JSObject();
                ret.put("filename", filename);
                ret.put("bytes", totalBytes);
                ret.put("path", target.getAbsolutePath());
                ret.put("sha256", actualSha256);
                call.resolve(ret);
            } catch (IllegalArgumentException | SecurityException e) {
                call.reject("Blocked unsafe model URL: " + e.getMessage(), ERR_INVALID_URL);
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
                if (tempFile != null && tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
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

    private boolean isRedirectStatus(int code) {
        return code == HttpURLConnection.HTTP_MOVED_PERM
            || code == HttpURLConnection.HTTP_MOVED_TEMP
            || code == HttpURLConnection.HTTP_SEE_OTHER
            || code == 307
            || code == 308;
    }

    private void validateUrlSyntaxAndHostLiteral(URL candidate) {
        if (candidate == null || !"https".equalsIgnoreCase(candidate.getProtocol())) {
            throw new IllegalArgumentException("Model URL must use https://.");
        }
        if (candidate.getUserInfo() != null && !candidate.getUserInfo().isEmpty()) {
            throw new IllegalArgumentException("Model URL must not include user credentials.");
        }
        String rawHost = candidate.getHost();
        if (rawHost == null || rawHost.trim().isEmpty()) {
            throw new IllegalArgumentException("Model URL is missing a valid host.");
        }
        String host = normalizeHost(rawHost);
        if (host.isEmpty() || isDisallowedHostString(host)) {
            throw new IllegalArgumentException("Model URL host is not allowed: " + rawHost);
        }
    }

    private void validateHttpsPublicUrl(URL candidate) throws Exception {
        validateUrlSyntaxAndHostLiteral(candidate);
        String rawHost = candidate.getHost();
        InetAddress[] addresses = InetAddress.getAllByName(rawHost);
        if (addresses == null || addresses.length == 0) {
            throw new SecurityException("Unable to resolve model host: " + rawHost);
        }
        for (InetAddress addr : addresses) {
            if (isDisallowedAddress(addr)) {
                throw new SecurityException("Model URL resolves to a non-public address.");
            }
        }
    }

    private String normalizeHost(String rawHost) {
        String h = rawHost.trim().toLowerCase(Locale.US);
        if (h.startsWith("[") && h.endsWith("]") && h.length() > 2) {
            h = h.substring(1, h.length() - 1);
        }
        while (h.endsWith(".")) {
            h = h.substring(0, h.length() - 1);
        }
        return h;
    }

    private boolean isDisallowedHostString(String host) {
        if ("localhost".equals(host) || host.endsWith(".localhost") || host.endsWith(".local")) {
            return true;
        }
        if ("::1".equals(host) || "0:0:0:0:0:0:0:1".equals(host) || "::".equals(host) || "0.0.0.0".equals(host)) {
            return true;
        }
        if (host.startsWith("127.")
            || host.startsWith("10.")
            || host.startsWith("192.168.")
            || host.startsWith("169.254.")
            || host.startsWith("0.")) {
            return true;
        }
        if (host.startsWith("172.")) {
            String[] parts = host.split("\\.");
            if (parts.length == 4) {
                try {
                    int second = Integer.parseInt(parts[1]);
                    if (second >= 16 && second <= 31) {
                        return true;
                    }
                } catch (NumberFormatException ignored) {
                    // Fall through to InetAddress check.
                }
            }
        }
        if (host.contains(":")) {
            if (host.startsWith("fe80:")
                || host.startsWith("fc")
                || host.startsWith("fd")
                || host.startsWith("::ffff:127.")
                || host.startsWith("::ffff:10.")
                || host.startsWith("::ffff:192.168.")
                || host.startsWith("::ffff:169.254.")) {
                return true;
            }
        }
        return false;
    }

    private boolean isDisallowedAddress(InetAddress addr) {
        if (addr == null
            || addr.isLoopbackAddress()
            || addr.isSiteLocalAddress()
            || addr.isLinkLocalAddress()
            || addr.isAnyLocalAddress()
            || addr.isMulticastAddress()) {
            return true;
        }
        byte[] raw = addr.getAddress();
        if (raw == null) {
            return true;
        }
        if (raw.length == 4) {
            int b0 = raw[0] & 0xFF;
            int b1 = raw[1] & 0xFF;
            if (b0 == 0 || b0 == 10 || b0 == 127) {
                return true;
            }
            if (b0 == 169 && b1 == 254) {
                return true;
            }
            if (b0 == 172 && b1 >= 16 && b1 <= 31) {
                return true;
            }
            if (b0 == 192 && b1 == 168) {
                return true;
            }
            if (b0 == 100 && b1 >= 64 && b1 <= 127) {
                return true;
            }
        } else if (raw.length == 16) {
            // IPv6 Unique Local Address fc00::/7
            if ((raw[0] & 0xFE) == 0xFC) {
                return true;
            }
        }
        return false;
    }

    private String toHexLower(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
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

