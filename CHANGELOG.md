# Changelog

Semua perubahan ketara pada projek **QuranPulse (`QuranPulseBeta7`)** direkodkan dalam fail ini.

Format fail ini mematuhi [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), dan penomboran versi mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Setiap entri dipautkan secara jujur kepada hash commit Git sebenar dalam repositori ini.

---

## [Unreleased]

### Changed
- Kemas kini dokumentasi produk dan strategi kanonikal (`PRD.md`, `docs/COMPETITIVE-ANALYSIS.md`, `docs/RESEARCH-GUIDE.md`) supaya selaras sepenuhnya dengan realiti kod sumber semasa (*OBSERVED*) serta perbandingan objektif terhadap 6 pesaing teras (Quran.com, Tarteel AI, Muslim Pro, TheNoor, QalbyApp, Quranly).
- Penciptaan dokumen hala tuju berfasa (`ROADMAP.md`) bagi menutup 5 jurang utama (audio mushaf offline penuh per qari, tajwid AI tanpa kunci API luar, pakej natif App Store/Google Play via Capacitor, penyelarasan awan Supabase pilihan pengguna, dan majlis khatam/tahlil keluarga berkumpulan).
- Penciptaan sejarah keluaran rasmi (`CHANGELOG.md`) berasaskan sejarah commit sebenar.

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
  - Penambahbaikan konfigurasi `next.config.ts`, `prisma/schema.prisma`, `android/app/src/main/AndroidManifest.xml`, `capacitor.config.json`, dan gerbang OpenClaw untuk kesiapan deployment Vercel serta iOS/Android.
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
  - Penukaran `src/hooks/useOpenClaw.ts` kepada *lazy hook* supaya tidak menyekat atau mencetuskan ralat tidak perlu semasa muatan awal apabila gerbang OpenClaw tidak berjalan.
  - Pengemasan pengendalian zon JAKIM dan servis Al-Quran (`src/app/api/jakim/zones/route.ts`, `src/lib/jakim-service.ts`, `src/lib/quran-service.ts`, `usePrayerTimes.ts`) serta komponen paparan (`HadithView.tsx`, `PrayerTimesView.tsx`, `SrsReviewPanel.tsx`, `UstazAIChat.tsx`, `HafazanAnalytics.tsx`, `IqraLatihanView.tsx`, `toast.tsx`).

---

## Rujukan Commit Utama

| Hash | Tarikh | Ringkasan Commit |
|---|---|---|
| `e083dfe` | 2026-12-28 | `feat(quranpulse): add Verse Poster Studio with official QURANPULSE watermark & Tahlil Doa Arwah module` |
| `1ae3499` | 2026-12-28 | `fix(mobile-first): zero-overlap shell, Turbopack font fix, OpenClaw lazy hook & Modern Web Guidance` |
| `523d70b` | 2026-12-27 | `feat(brand): implement Brand Guidelines v2.0 (Nadi 60 SVG/ICO/OG, Outfit+Reem Kufi, Calm OLED SplashScreen)` |
| `2aa57fe` | 2026-12-27 | `feat: upgrade QuranPulseBeta7 (2027 suite, Wakaf Laluan A, Vercel & iOS/Android readiness)` |
| `07cc514` | 2026-12-25 | `feat(assets): add public icons and bento media (part 7)` |
