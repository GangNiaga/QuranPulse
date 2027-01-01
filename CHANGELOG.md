# Changelog

Semua perubahan ketara pada projek **QuranPulse (`QuranPulseBeta7`)** direkodkan dalam fail ini.

Format fail ini mematuhi [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), dan penomboran versi mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Setiap entri dipautkan secara jujur kepada hash commit Git sebenar dalam repositori ini.

---

## [Unreleased] - 2027-01-02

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
