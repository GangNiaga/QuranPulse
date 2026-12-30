# Panduan Persediaan Google AI Edge (LiteRT-LM) untuk Android

Dokumen ini menerangkan cara mengaktifkan sokongan **Google AI Edge LiteRT-LM** pada binaan Android **QuranPulse** (Capacitor 6).

> **Nota Binaan:** Fail plugin native menggunakan **`LiteRtLmPlugin.java`** (bukan `.kt`) kerana konfigurasi Gradle semasa (`android/build.gradle` & `android/app/build.gradle`) tidak mengaktifkan plugin Kotlin. Dengan pendekatan Java + semakan refleksi runtime, APK semasa boleh dikompilasi dengan bersih tanpa memerlukan artifak Maven LiteRT-LM dimuat turun terlebih dahulu.

## 1. Keperluan Peranti (NPU / GPU)

- **Android API:** Minimum disyorkan Android 12+ (API 31+).
- **RAM:** Sekurang-kurangnya **6 GB RAM** (8 GB+ disyorkan untuk model LLM tempatan).
- **Ruang Storan Dalaman:** Minimum 3–5 GB ruang kosong di direktori `filesDir/ai-edge-models` untuk fail model `.litertlm` / `.tflite`.
- **Akselerasi:** Peranti dengan GPU Vulkan/OpenCL atau NPU yang disokong memberi prestasi terbaik; jika tiada, runtime boleh jatuh balik ke CPU.

## 2. Dependency Maven & Flag Gradle (Opt-In)

Konfigurasi `android/app/build.gradle` menyokong flag Gradle pilihan **`-PenableLiteRtLm=true`** untuk mengaktifkan artifak runtime sebenar secara opt-in tanpa memecahkan binaan APK lalai:

```bash
# Binaan lalai (tanpa memuat turun AAR LiteRT-LM)
.\gradlew.bat assembleDebug

# Binaan opt-in dengan Google AI Edge LiteRT-LM diaktifkan
.\gradlew.bat assembleDebug -PenableLiteRtLm=true
```

## 3. Nota ProGuard / R8

Jika `minifyEnabled true` diaktifkan untuk binaan *release*, tambah peraturan berikut dalam `android/app/proguard-rules.pro` supaya kelas JNI dan refleksi LiteRT-LM tidak dibuang:

```proguard
-keep class com.google.ai.edge.litertlm.** { *; }
-keep class com.quranpulse.app.LiteRtLmPlugin { *; }
```

## 4. Langkah `cap sync` & Binaan Gradle

```bash
# 1. Segerakkan aset web dan plugin Capacitor
npx cap sync android

# 2. Bina APK debug (Windows PowerShell / CMD)
cd android
.\gradlew.bat assembleDebug
```

## 5. Pengesahan Integrasi

1. Panggil `getLiteRtLmBridge().getCapabilities()` dari aplikasi.
2. Pada pelayar web / SSR, ia mengembalikan `{ available: false, reason: 'web-platform' }`.
3. Pada Android tanpa AAR LiteRT-LM, `runtimeAvailable` ialah `false` dan kaedah inferens (`generateText`, `embedText`, `transcribeAudio`, `analyzeImage`) menolak secara jujur dengan kod ralat `RUNTIME_UNAVAILABLE`.
4. **Pengurusan Model (`LiteRtLmPlugin.java`):** Gunakan kaedah natif yang disediakan dengan sanitasi *path-traversal* (menolak `..`, `/`, dan `\`) di dalam `filesDir/ai-edge-models`:
   - `downloadModel()` — muat turun fail `.litertlm` / `.tflite` secara opt-in daripada `NEXT_PUBLIC_EDGE_MODEL_BASE_URL`.
   - `listModels()` — senaraikan nama fail model dan saiz bait sebenar yang tersimpan di peranti.
   - `deleteModel()` — padam fail model pilihan pengguna untuk membebaskan ruang storan.
