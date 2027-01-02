# Changelog

Semua perubahan ketara pada projek **QuranPulse (`QuranPulseBeta7`)** direkodkan dalam fail ini.

Format fail ini mematuhi [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), dan penomboran versi mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Setiap entri dipautkan secara jujur kepada hash commit Git sebenar dalam repositori ini.

---

## [Unreleased] - 2027-01-02

### 🔄 Kemas Kini `2027-01-02` — Pematuhan Malaysia, Audit QF v4, Port PART2 & Keselamatan (Wave A + Wave B Docs)

> [!NOTE]
> Entri sejarah terdahulu (`c401f2a`, `bd183ab`, `7816dcc`, `[Beta 7]`) dikekalkan utuh di bawah. Nota status verifikasi memisahkan **`OBSERVED`** (disahkan melalui ujian tersasar Wave A) daripada **`NOT TESTED`** (menunggu fasa pengesahan akhir).

#### Wave A — Data Pematuhan Malaysia & Quran Foundation (`my-data-core`, #17)
- **Modul baharu `src/lib/malaysia-compliance.ts`:** `ASWJ_FRAMEWORK` (Asy'ariyyah/Maturidiyyah, Syafi'i, Al-Ghazali/Al-Junaid), `SYAFII_SAJDAH_AYAHS` (**14 tepat** termasuk `22:77` & `84:21`, tidak termasuk `38:24`), `SUJUD_SYUKUR_AYAHS` (`['38:24']`), `TAFSIR_ALLOWLIST_IDS` (8 ID) & `TAFSIR_CATALOG` (24 entri), `QURAN_COM_LEGACY_DEPRECATION_DATE` (`2026-12-01`), `QF_CONTENT_API_BASE`, `QF_ATTRIBUTION_TEXT`, `QF_NO_AI_TRAINING_NOTE`, `dedupJuzs`, `normalizeReciterAudioUrl`, `sanitizeTimingSegments`, `FAJR_ANGLE_MY`/`ISHA_ANGLE_MY` (`18°`), `ASR_SHADOW_FACTOR_SYAFII` (`1`), `JAMAK_QASAR_DISTANCE_KM` (`81 km`, MKI Ke-118), `MABIMS_CRITERIA`, `ISTIWA_AZAM_DATES`, `QURANCOM_TAJWID_CLASS_MAP` (17 kelas termasuk `ikhafa`, `qalaqah`, `idgham_wo_ghunnah`), dan penafian wajib `ms-MY`.
- **Zon & API e-Solat JAKIM (`src/lib/jakim-service.ts`, `qibla-utils.ts`):** Probe langsung `2027-01-02` mengesahkan **69 zon aktif** (`SGR01–SGR09`, `SWK01–SWK12`, `PHG07`; `SGR10–SGR12`/`KTN03`/`PNG02` = `NO_RECORD!`). `JAKIM_ZONE_COORDS` diselaraskan 1-to-1 + `LEGACY_ZONE_ALIASES`, ditambah `getYearlyPrayerTimesESolat(zone)` (`period=year`, membuang `bearing` rosak), serta pembetulan `getNotableDays` (Israk dan Mikraj 27 Rejab; Nuzul Al-Quran 17 Ramadan).
- **Kualiti Al-Quran & Dasar Kandungan (`quran-service.ts`, `quran-data.ts`, `jakim-content-policy.ts`, `edge-orchestrator.ts`, `wakaf-data.ts`):** Override `sajda` Mazhab Syafi'i (tambah `84:21`, keluarkan `38:24`); tambah larangan eksplisit Syiah, Qadiani/Ahmadiah, liberalisme/pluralisme (MKI Kali Ke-74), numerologi ayat & `MALAYSIA_AI_DISCLAIMER`; betulkan typo `"now"` → `"sekarang"` dan sambung `RUMI_FILTER_NOTE`; cipta `src/lib/wakaf-data.ts` (portal rasmi HTTPS sahaja, sifar QR palsu / akaun peribadi).

#### Wave A — Keselamatan API, DB & Penyelarasan (`api-sec-fixes`, #15 & #20)
- **Respons ralat selamat:** `/api/supabase/xp` dan `/api/jakim/zones` membuang kebocoran `error.message`/`logError.message` mentah (log dalaman via `logger.error` + `sanitizeErrorMessage`).
- **`/api/ustaz-ai`:** Had bacaan stream **1 MB** bebas `Content-Length` (HTTP `413`), pemisahan env `OPENAI_MODEL`/`GROQ_MODEL` (fallback `LLM_MODEL`), fallback HTTP **`200` `local-fatwa-db`** apabila `llmConfig === null` & fatwa sepadan (`503` jika tiada padanan), `MALAYSIA_AI_DISCLAIMER` pada setiap respons, serta klausa ASWJ/Syafi'i/MKI Ke-74/Ke-24 dalam system prompt.
- **`/api/quran/tafsir` & `/api/quran/juz`:** Validasi ketat `tafsirId` via `isTafsirAllowed`, sokongan pilihan **QF Content API v4 OAuth2** (`QF_CLIENT_ID`/`QF_CLIENT_SECRET`), flag jujur `noMalayTafsirInUpstream: true`, atribusi QF, dan `dedupJuzs` (`1..30`).
- **`/api/jakim/solat` & `/api/asr`:** `KTN03`/`PNG02` → HTTP `400` (`deprecatedZone: true` + `suggestedZones`), sokongan `period=week|month|year`, tanggalkan medan `bearing` rosak, tambah `hijriDisclaimer` + `qiblaNoteMs`, serta betulkan regex `/[ءهعحغkh]/` → `/[ءهعحغخ]/`.
- **DB, Pelayan Statik & Env:** Konsolidasi hardening `0021_remediation_v21.sql` ke `supabase/schema.sql`; migrasi baharu **`supabase/migrations/0023_part2_features.sql`** (6 jadual cloud-sync dengan RLS `auth.uid() = user_id`); `resolveSafeStaticPath` dalam `mini-services/quranpulse/index.ts`; `.env.example` dibersihkan ke placeholder; `android/app/build.gradle` `versionName "0.2.0-beta.7"`.

#### Wave A — Port Domain `QURANPULSE-PART2` (`part2-domain-port`, #19)
- Modul baharu: `smart-khatam.ts`, `quran-vocab.ts`, `audio-waveform.ts`, `icon-system.ts`, `theme-a11y.ts`, `quranpulse-edge-studio.ts` (69 zon), `hijaiyah-audio.ts` (27 MP3; **`sin.mp3` tiada pada cakera → `null` untuk fallback TTS**), dan 6 emblem `public/assets/aistudio/*` (`~145.9 KB`).
- Gabungan terpilih: `tahlil-data.ts` (`rumi: ''` bagi langkah `isQuranVerse: true`), `malaysia-seasonal.ts` (`ISTIWA_AZAM_DATES_MY`), `musafir-utils.ts` (`81 km`, MKI Ke-118, 69 zon), `dua-collection-data.ts` (+9 entri ASWJ Malaysia).

#### Wave B — Penyelarasan Dokumentasi (`docs-sync`) & Integrasi UI (`ui-integration`)
- **Dokumentasi (`OBSERVED`):** Kemas kini `AGENTS.md`, `ARCHITECTURE.md`, `docs/SHARIAH-AND-CONTENT-VERIFICATION.md`, `docs/API.md`, dan `CHANGELOG.md` dengan tarikh `2027-01-02` tanpa memadam sejarah.
- **Integrasi UI (`ui-integration`, #21):** Dijalankan secara selari (lihat post board akhir untuk status muktamad).

#### Status Pengesahan (`OBSERVED` vs `NOT TESTED`)
- **`OBSERVED` (Wave A):** `my-data-core` 62/62 lulus (`#17`); `api-sec-fixes` 42/42 lulus + ESLint bersih (`#20`); `part2-domain-port` 52/52 lulus (`#19`); `tsc --noEmit` exit `0` (`#17`, `#19`).
- **`NOT TESTED` (tunggu verifikasi akhir):** `bun test` keseluruhan, `eslint` penuh, `next build`, Playwright live (`360×800`, `390×844`), panggilan OAuth2 live QF Content API v4, DB Supabase live (`0021`/`0022`/`0023`), peranti Android fizikal, dan aset `sin.mp3`.

---

### ✨ Added

#### Akaun & Penyegerakan Awan (Pilihan)
- **Auth UI e-mel/kata laluan** (`c401f2a`): tab `Tetapan → Akaun & Penyegerakan Awan` (log masuk, daftar, log keluar), profil auto-creat, cloud sync RLS Supabase untuk penanda buku, bacaan terakhir, tasbih, XP & sejarah perbualan Ustaz AI. Akaun sepenuhnya pilihan — prinsip `0 Log Masuk Wajib` kekal.
- **Log Masuk Google (OAuth)** (`bd183ab`): butang "Log masuk dengan Google" (`AccountSettingsView.tsx`) + route `src/app/auth/callback/route.ts` — PKCE `exchangeCodeForSession`, parameter `next` disanitasi (relative-only, lalai `/`), ralat → `/?auth_error=missing_code|exchange_failed|unexpected`. OAuth client GCP `quranpulse`, redirect URI = callback Supabase sahaja. **E2E disahkan live**: chooser → consent → code exchange → profil auto-creat → reload persist → log keluar → `401`.
- **Branding OAuth Google tersahih** (`7816dcc`): logo 120×120 + nama **"QuranPulse"** pada consent screen (sebelum ini papar domain Supabase). Termasuk fail verification Google Search Console `public/googlee94ac1f80ae97c52.html` — **jangan padam**.
- **Ustaz AI live Groq**: `GROQ_API_KEY` + `LLM_MODEL=openai/gpt-oss-120b` ditetapkan di Vercel — `/api/ustaz-ai` verified `provider:"groq"`, `isFallback:false`; fallback e-Fatwa tempatan (11 entri) kekal safety net.
- **AGENTS.md**: pintu masuk kanonikal untuk ejen pembangunan (fakta semasa, perintah wajib, peta fail, gotcha, senarai NOT TESTED).

### 🔒 Security
- Client secret OAuth lama (`****0MSx`) **disabled** di GCP; satu secret aktif sahaja (`****8Dfr`) dalam use oleh Supabase.
- Kunci `SUPABASE_SERVICE_ROLE_KEY` kekal unset (tiada call site `createServiceRoleClient()`).

---

## [Beta 7] - 2026-12-31

### 🔒 Security Hardening

#### Critical Fixes
- **IP Spoofing Protection**: Fixed rate limiter to use last IP in x-forwarded-for chain instead of first (prevents bypass)
- **Request Size Limits**: Added 1MB body size validation to all 9 POST endpoints (prevents memory exhaustion)
- **Input Validation**: Enhanced type-safe body parsing in XP endpoint (prevents prototype pollution)

#### High Priority
- **HSTS Header**: Added Strict-Transport-Security with preload directive
- **API CSP Headers**: Added Content-Security-Policy for all API routes (prevents framing)
- **TTS Quota Reduction**: Reduced daily quota from 100 to 50 requests (cost control)
- **Cache Consistency**: Fixed khutbah fallback to use no-store (prevents stale error caching)

#### Medium Priority
- **Timeout Optimization**: Reduced LLM timeout to 15s, TTS to 20s (better resource management)
- **Model Name Hiding**: Production responses now omit model information (reduces attack surface)
- **Error Messages**: Standardized all user-facing errors to Bahasa Melayu
- **Rate Limit Keys**: Added HTTP method to rate limit bucket (prevents GET/POST collision)

#### Infrastructure
- **Upstash Warning**: Added production startup warning if distributed rate limiting not configured
- **Zones Refresh Limiting**: Added stricter rate limit (5/min) for zones refresh parameter
- **Idempotency Foundation**: Added idempotency key support to critical POST routes

#### Documentation
- **SECURITY.md**: Created comprehensive security documentation
- **Security Test Suite**: Created scripts/security-test.ts for automated validation
- **README.md**: Updated with security features overview

### 🐛 Fixed
- Cache-Control inconsistency in fallback responses
- Rate limit bucket collision between HTTP methods
- Missing request size validation on POST endpoints

### 🔐 Security
- Implemented defense-in-depth strategy across all API routes
- Added comprehensive security headers
- Enhanced input validation and error handling
- Reduced exposure of internal system details

---

## [Unreleased]

### Added
- **Google AI Edge (Fasa 1–3, Edge-First Cloud-Fallback)** (`ea89c37`, 2026-12-30):
  - `16` modul baharu dalam `src/lib/ai-edge/` termasuk `semantic-search.ts` (`EmbeddingGemma 2` hook + carian semantik BM/Arab tempatan), `decision-guard.ts` (penapis sensitiviti fiqh ASWJ & semakan Tabayyun hadith tular sifar token), dan *local parser* untuk skema `FunctionGemma 270M`.
  - `QuickActionsBar` di `HomeTab`, `AiEdgeSettingsView` di `Tetapan` (pengesan WebGPU/WebNN/RAM, 4 model **opt-in / luaran** yang **tidak** dibundel dalam APK/JS, penanda aras perkakasan), `TadabburForesightCard` di `KhutbahView`, `ShazamQuranCard` & `MushafScannerModal` (halaman 1–604 + kad kosa kata Arab↔BM, 0 Rumi) di `QuranTab`, `EloquentDictatePanel` di `TahlilView`, fallback RAG offline `UstazAIChat` (`fatwa-db.json` + MyHadith), serta plugin Android Capacitor `LiteRtLmPlugin.java`.
- **Koleksi Doa 2-Lajur & Registri Bersatu `IBADAH_MODULES`** (2026-12-30):
  - `IBADAH_MODULES` menyatukan `11` modul Ibadah termasuk **Koleksi Doa** (`Harian | Situasi | Perasaan` + `Kegemaran`, `20` kategori / `44` doa sahih) dengan ilustrasi vektor editorial `DuaCardArtwork`.
- **Refaktor UI/UX & Kebolehcapaian Calm 1-Screen Dashboard** (2026-12-30):
  - Pemecahan modular `HomeTab` (`HomePrayerHero` dengan `aria-live="off"`, `HomeQuickCards`, `HomeDailyInspiration`), `AsyncStateView` *discriminated union*, pemboleh ubah CSS `.qp-elderly`, pintasan **`Ctrl+K`** bersepadu di `AppShell` (`/` di `QuranTab`), dan `QuranAudioBar` terapung `fixed` di atas Floating 3D WebP Dock.

### Changed
- **PWA, Keselamatan & Liputan Ujian** (2026-12-30):
  - `sw.js v1.4.0` (strategi SWR untuk `/quran/*.json`), CSP ketat dalam `next.config.ts` (termasuk `https://api.aladhan.com`), sanitasi ralat `/api/supabase/*` & `/api/ustaz-ai`, pengesahan 0 Rumi (KDN Akta 326), 0 `AD_ID`, dan 0 domain terlarang.
  - Liputan ujian unit meningkat kepada **`40` fail ujian (`252` ujian lulus)**.
- Penyelarasan dokumentasi teras (`README.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `DESIGN.md`, `ROADMAP.md`) dengan keadaan sebenar `2026-12-30` (`f069a87` + kemas kini A/B). Penyerahan KDN/JAKIM/Google Play kekal menunggu kelulusan pengguna.

### Fixed
- Pembuangan duplikat Bismillah merentas **112 surah** dan pembaikan jarak *word highlight* audio pada paparan ayat Al-Quran.

---

## [0.2.0] - 2026-12-28

### Added
- **Studio Poster Ayat & Doa Arwah** (`e083dfe`, 2026-12-28):
  - Penjana poster Canvas PNG 1080p sisi klien (`src/lib/verse-poster-canvas.ts`, `src/components/quranpulse/VersePosterModal.tsx`) dengan **watermark rasmi QURANPULSE**, 3 nisbah aspek (`9:16 Story` 1080×1920, `1:1 Feed` 1080×1080, `4:5 Portrait` 1080×1350), 6 tema visual (*Calm OLED*, *Raudhah*, *Kaabah Kiswah*, *Makkah Parchment*, *Fajr Horizon*, *Royal Sapphire*), muat naik latar tersuai, dedikasi peribadi, dan perkongsian terus ke WhatsApp/Sosial.
  - Integrasi butang jana poster terus daripada paparan ayat (`QuranVerseView.tsx`) dan skrin utama (`HomeTab.tsx`).
  - Ujian unit baharu dalam `tests/verse-poster.test.ts`.
- **Modul Tahlil & Doa Arwah Malaysia** (`e083dfe`, 2026-12-28):
  - Data dan komponen interaktif 13 langkah Tahlil (`src/lib/tahlil-data.ts`, `src/components/quranpulse/tabs/ibadah/TahlilView.tsx`) disepadukan dalam tab Ibadah (`IbadahTab.tsx`, `IbadahHeader.tsx`).
  - Menyokong mod **Ringkas** (cth. zikir 10×) dan **Lengkap** (cth. zikir 33×), senarai nama arwah tersuai (simpanan lokal), ganti nama Arab dinamik (*Lelaki* `لَهُ/وَارْحَمْهُ`, *Perempuan* `لَهَا/وَارْحَمْهَا`, *Jamak* `لَهُمْ/وَارْحَمْهُمْ`), serta muat turun terus Poster Doa Arwah.
  - Ujian unit baharu dalam `tests/tahlil-data.test.ts`.
- **Sistem Identiti Jenama v2.0 — Nadi 60** (`523d70b`, 2026-12-27):
  - Dokumen `BRAND_GUIDELINES.md` serta aset vektor rasmi `public/brand/` (`qp-mark.svg`, `qp-icon.svg`, `qp-lockup-horizontal.svg`, `qp-lockup-stacked.svg`, varian monokrom gelap/terang/emas).
  - Penjanaan semula `public/favicon.ico`, `public/favicon.svg`, `public/icons/apple-touch-icon.png`, ikon PWA `192×192` / `512×512` / `maskable`, dan aset OpenGraph.
  - Penyelarasan tipografi `Outfit` + `Reem Kufi` + `Geist` + `Amiri` serta skrin pembuka **Calm OLED SplashScreen**.
- **Naik Taraf Teras 2027 Suite, Wakaf Laluan A & Kesiapan Deploy** (`2aa57fe`, 2026-12-27):
  - Piagam ketelusan `WAQF.md` dan komponen `WakafView.tsx` yang memisahkan *Wakaf Manfaat Digital* (teras 100% percuma tanpa iklan) daripada *Infaq Operasi Laluan A* serta pautan rasmi MAIDAM & Yayasan Waqaf Malaysia (GoWakaf).
  - Penambahbaikan konfigurasi `next.config.ts`, `prisma/schema.prisma`, `android/app/src/main/AndroidManifest.xml`, `capacitor.config.json` untuk kesiapan deployment Vercel serta iOS/Android.
  - Pembersihan himpunan fail binaan legasi (`public/assets/*`) yang tidak lagi digunakan.
- **Pustaka Ikon & Media Bento PWA** (`07cc514` bersama siri bahagian 1–6 `deb795c`..`6d8e850`, 2026-12-25):
  - Penambahan lengkap set ikon awam dan aset media visual Bento untuk paparan PWA serta skrin utama.
- **Asas Beta 7 & Scaffold Android Capacitor** (`58d231a`, `31a22c8`, 2026-12-25):
  - Penyelarasan modul Iqra 1–6, penukar tema, integrasi asas Supabase, dan kemas kini laluan ASR Groq.
  - Penambahan scaffold projek Android Capacitor (`android/`).

### Fixed
- **Pematuhan Mobile-First Zero-Overlap & Kestabilan Runtime** (`1ae3499`, 2026-12-28):
  - Penstrukturan semula `AppShell.tsx`, `IqraHeader.tsx`, `IqraTab.tsx`, `AzanNotifier.tsx`, `PwaInstallBanner.tsx`, dan `ThemeSwitcherModal.tsx` bagi menghapuskan pertindihan elemen (*zero-overlap*) pada skrin mudah alih kecil.
  - Pembaikan pemuatan fon untuk keserasian Turbopack (`src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`).
  - Pengemasan pengendalian zon JAKIM dan servis Al-Quran (`src/app/api/jakim/zones/route.ts`, `src/lib/jakim-service.ts`, `src/lib/quran-service.ts`, `usePrayerTimes.ts`) serta komponen paparan (`HadithView.tsx`, `PrayerTimesView.tsx`, `SrsReviewPanel.tsx`, `UstazAIChat.tsx`, `HafazanAnalytics.tsx`, `IqraLatihanView.tsx`, `toast.tsx`).

---

## Rujukan Commit Utama

| Hash | Tarikh | Ringkasan Commit |
|---|---|---|
| `e083dfe` | 2026-12-28 | `feat(quranpulse): add Verse Poster Studio with official QURANPULSE watermark & Tahlil Doa Arwah module` |
| `1ae3499` | 2026-12-28 | `fix(mobile-first): zero-overlap shell, Turbopack font fix & Modern Web Guidance` |
| `523d70b` | 2026-12-27 | `feat(brand): implement Brand Guidelines v2.0 (Nadi 60 SVG/ICO/OG, Outfit+Reem Kufi, Calm OLED SplashScreen)` |
| `2aa57fe` | 2026-12-27 | `feat: upgrade QuranPulseBeta7 (2027 suite, Wakaf Laluan A, Vercel & iOS/Android readiness)` |
| `07cc514` | 2026-12-25 | `feat(assets): add public icons and bento media (part 7)` |
