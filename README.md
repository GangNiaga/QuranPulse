<div align="center">

# بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ

# QuranPulse Malaysia

### Aplikasi Ibadah Harian, Al-Quran Luar Talian & Pembelajaran Iqra untuk Keluarga Malaysia

*100% Patuh ASWJ Malaysia (Al-Asya'irah & Al-Maturidiyah · Fiqh Mazhab Al-Syafi'i) · Calm OLED · Mobile-First · 0 Iklan · 0 Penjejakan · 0 Log Masuk Wajib*

[![Next.js ^16.1.1](https://img.shields.io/badge/Next.js-%5E16.1.1-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5_Strict-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Bun Test](https://img.shields.io/badge/Bun_Test-314_Pass_(48_Files)-f472b6?logo=bun)](https://bun.sh/)
[![Capacitor 6 SDK 35](https://img.shields.io/badge/Capacitor-6_Android_SDK_35_%2F_iOS-119eff?logo=capacitor)](https://capacitorjs.com/)
[![Vercel sin1](https://img.shields.io/badge/Live-quranpulse.gangniaga.my-d4af37?logo=vercel)](https://quranpulse.gangniaga.my)
[![Security Beta 7](https://img.shields.io/badge/Security-Beta_7_Hardened-success?logo=securityscorecard)](./SECURITY.md)

</div>

---

> **Penafian Rasmi Bebas:** QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Semua pautan rujukan agama rasmi dipautkan terus ke portal HTTPS sahih Malaysia (`e-solat.gov.my`, `myhadith.islam.gov.my`, `muftiwp.gov.my`, `e-smaf.islam.gov.my`, dan `www.islam.gov.my/ms/e-khutbah`).

---

## Ringkasan & Status Semasa

**QuranPulse Malaysia** ialah aplikasi Al-Quran luar talian, waktu solat JAKIM, pembelajaran Iqra 1–6, dan rujukan ibadah harian *mobile-first* yang dibina khusus untuk keluarga Malaysia. Ia berpegang kepada **Ahli Sunnah Wal Jamaah (Al-Asya'irah & Al-Maturidiyah)** dan **Fiqh Mazhab Al-Syafi'i**, dengan prinsip **100% Local-First · 0 Iklan · 0 `AD_ID` · 0 Penjejakan · 0 Log Masuk Wajib** selaras perisai **PDPA 2024 (Akta A1727)** serta pemisahan **JAWHAR 2026** (lihat [WAQF.md](./WAQF.md) dan halaman `/privacy`).

- **Repositori Aktif:** [github.com/GangNiaga/QuranPulse](https://github.com/GangNiaga/QuranPulse) (`main`)
- **Produksi Live:** [quranpulse.gangniaga.my](https://quranpulse.gangniaga.my) (Vercel rantau `sin1` Singapura)
- **Liputan Ujian Unit (kemas kini `2027-01-02`):** `bun test` — **314 ujian lulus** merentas **48 fail ujian** (`tests/*.test.ts`, garis asas `#36`; sebelum ini `266/42`). *(Nota: lane `iqra-suite` & `ui-polish` sedang menambah kemas kini serentak — rujuk pengesahan akhir verifier.)*
- **Akaun & Penyegerakan Awan (pilihan):** E-mel/kata laluan **dan** Log Masuk Google (OAuth via Supabase PKCE, branding GCP "QuranPulse" tersahih) — data pilihan (profil, penanda buku, bacaan terakhir, tasbih, XP, sejarah Ustaz AI) disegerakkan ke awan dilindungi RLS; data tempatan kekal di peranti. **0 Log Masuk Wajib** — akaun sepenuhnya pilihan. Migrasi `supabase/migrations/0023_part2_features.sql` menyediakan 6 jadual tambahan dengan RLS ketat (`auth.uid() = user_id`).
- **Ustaz AI Live (Groq):** `/api/ustaz-ai` berjalan atas `openai/gpt-oss-120b` (Groq; menyokong `GROQ_MODEL`/`OPENAI_MODEL` berasingan) dengan fallback jujur e-Fatwa tempatan (**11 entri** rasmi HTTPS) apabila luar talian atau tanpa kunci API.
- **Waktu Solat & Pematuhan API (`2027-01-02`):** **69 zon aktif JAKIM e-Solat** (`SGR01–SGR09`, `SWK01–SWK12`, `PHG07`; kod usang `SGR10–SGR12`, `KTN03`, `PNG02` ditolak dengan jujur) + sokongan OAuth2 **Quran Foundation Content API v4** (`apis.quran.foundation/content/api/v4`) berikutan penamatan `api.quran.com/api/v4/*` (`2026-12-01`).
- **Binaan Mudah Alih:** Capacitor 6 (`appName: "QuranPulse Malaysia"`, Android `targetSdkVersion >= 35`, `versionName "0.2.0-beta.7"`, enjin Azan natif Foreground Service, plugin natif `LiteRtLmPlugin.java`, 0 `AD_ID`)
- **Al-Quran Luar Talian:** 114 Surah (6,236 ayat Rasm Uthmani + terjemahan BM, 604 halaman Mushaf, **duplikat Bismillah dibersihkan merentas 112 surah**, jarak *word highlight* audio dibaiki, **sifar tulisan Rumi** patuh KDN Akta 326 & Muzakarah MKI)
- **Google AI Edge (Fasa 1–3, Edge-First Cloud-Fallback):** **18 fail** di `src/lib/ai-edge/` untuk *local parsing*, carian semantik BM/Arab, `decision-guard` ASWJ/Tabayyun sifar token, fallback RAG offline `UstazAIChat`, imbasan Mushaf & kad kosa kata Arab↔BM, `ShazamQuranCard`, `TadabburForesightCard`, dan `EloquentDictatePanel`. Model `.litertlm`/`.tflite` pada peranti adalah **opt-in / luaran** dan **TIDAK dibundel** dalam APK atau JS.
- **PWA & Keselamatan:** `sw.js v1.4.0` (SWR untuk `/quran/*.json`; `public/manifest.json` & `public/manifest.webmanifest` sepadan SHA-256), CSP ketat di `next.config.ts` (termasuk `https://api.aladhan.com`), ralat `/api/supabase/xp`, `/api/jakim/zones` & `/api/ustaz-ai` disanitasi (`sanitizeErrorMessage`), **0 Rumi (KDN Akta 326)**, **0 `AD_ID`**, **0 domain terlarang**, dan **0 fallback akaun bank peribadi** dalam `WakafView.tsx`. Penyerahan rasmi KDN/JAKIM/Google Play menunggu kelulusan pengguna.

---

## 5 Tab Utama Bahasa Melayu (Mobile-First)

Antaramuka teras dikawal oleh `src/components/quranpulse/AppShell.tsx` dengan **5 tab penuh Bahasa Melayu** pada **Floating 3D WebP Dock** (`>= 44px` sasaran sentuhan, zero-overlap `360×800` & `390×844`), **Dwi-Tema Raudhah V2027 (Light) + Calm OLED (Dark) + Auto-Solat MYT**, serta pintasan **`Ctrl+K`** bersepadu di `AppShell` (`/` di `QuranTab`):

### 1. Utama (`HomeTab.tsx`)
- Seni bina modular: `HomePrayerHero` (countdown dengan `aria-live="off"`), `HomeQuickCards`, `HomeDailyInspiration`, bersama `QuickActionsBar` (`FunctionGemma 270M` schema + *local parser*)
- Waktu solat seterusnya bersama jadual padat **6 waktu solat + Waktu Dhuha** (tanda anggaran jujur apabila upstream tidak membekalkan medan Dhuha; sifar waktu lalai rekaan apabila gagal memuat)
- **Aksi Pantas** terus ke sub-paparan (`Waktu Solat`, `Kiblat`, `Tasbih`, `Tahlil`), kad **Sambung Bacaan**, **Ayat Harian**, dan 1 kad konteks bermusim zon masa `Asia/Kuala_Lumpur`
- Sokongan **Mod Warga Emas** (pemboleh ubah CSS `.qp-elderly`) berteks besar dan paparan ringkas

### 2. Quran (`QuranTab.tsx`)
- Kad **Sambung Bacaan** + 3 mod bacaan (**Surah · Mushaf 604 halaman · Juz 30**) beroperasi **100% luar talian** dari pelancaran pertama (`public/quran/` + IndexedDB + SWR `sw.js v1.4.0`)
- **`QuranAudioBar`** terapung (`fixed`) di atas dock, pengurus muat turun audio per surah & per juzuk (`OfflineAudioManager.tsx`), dan jarak *word highlight* audio yang dibaiki
- **Duplikat Bismillah dibersihkan merentas 112 surah** & **sifar tulisan Rumi** pada ayat Al-Quran (patuh KDN Akta 326 & Muzakarah MKI)
- Ciri **Google AI Edge**: **`ShazamQuranCard`**, **`MushafScannerModal`** (halaman 1–604 + kad kosa kata Arab↔BM, 0 Rumi), carian semantik tempatan BM/Arab (`semantic-search.ts` + `/` pintasan)
- Butang kontekstual **"Tanya tentang ayat ini"** (`UstazAIChat` dengan guardrail ASWJ Malaysia, `decision-guard.ts` sifar token, fallback RAG offline `fatwa-db.json` + MyHadith, & rujukan HTTPS `.gov.my`) dan **Studio Poster Ayat 1080p** (HTML5 Canvas lokal, watermark `QURAN PULSE`)

### 3. Ibadah (`IbadahTab.tsx` — Registri Bersatu `IBADAH_MODULES`, 11 Modul)
- **Solat:** Jadual waktu solat JAKIM (zon dinamik + sedia perpecahan 9 zon Selangor & 12 zon Sarawak 2027), kompas Kiblat, **Panduan Musafir (Mazhab Syafi'i)** dengan senarai semak syarat sah, Panduan Solat & Doa Qunut Syafi'i, serta penjejak solat
- **Koleksi Doa (Grid 2-Lajur):** Penapis `Harian | Situasi | Perasaan` + `Kegemaran` (**20 kategori / 44 doa sahih**) dengan ilustrasi vektor editorial `DuaCardArtwork`
- **Zikir & Doa:** Tasbih digital, Wirid & Doa Selepas Solat Syafi'i, dan **Tahlil 13 Langkah & Rumah Arwah Keluarga** (peringatan lokal Hari ke-7/40/100 & haul, ganti nama Arab dinamik, Wake Lock, **`EloquentDictatePanel`**, serta kongsi Poster Doa Arwah 1080p 1-klik ke WhatsApp)
- **Ilmu:** **MyHadith & Tabayyun** (termasuk semakan hadith tular `decision-guard.ts` sifar token, sifar label "palsu" automatik bagi mesej tiada dalam rekod tempatan), `KhutbahView` dengan **`TadabburForesightCard`** & pautan HTTPS ke `e-Khutbah` JAKIM, Kalendar Islam Malaysia (`Asia/Kuala_Lumpur`, tanpa `islamic-umalqura`), serta Wakaf & Sokong Pembangun patuh JAWHAR 2026

### 4. Belajar (`IqraTab.tsx`)
- Kad **"Teruskan"**, laluan padat 6 buku Iqra interaktif (tanpa lencana JAKIM tanpa izin), latihan Makhraj & Tajwid, dan **Mod Kelas Mengaji** (rekod halaman Iqra / tasmik murid & profil Kanak-kanak/Dewasa 100% lokal dengan eksport laporan ringkas WhatsApp)

### 5. Tetapan (`TetapanTab.tsx`)
- Pemilih Zon Dinamik JAKIM (GPS hanya mencadangkan, pengguna mengesahkan), **Kesihatan Azan** (`AzanHealthCard.tsx` + ujian bunyi & Azan Ringkas), **`AiEdgeSettingsView`** (pengesan WebGPU/WebNN/RAM, 4 model opt-in *tidak* dibundel dalam APK/JS, penanda aras perkakasan), **Pelaras Saiz Fon Arab dengan pratonton langsung**, **Mod Warga Emas** (`.qp-elderly`), Bahasa, Tema (`Raudhah V2027` / `Calm OLED` / `Auto-Solat MYT`), Eksport/Import JSON lokal, **Tentang & Pematuhan** (penafian bebas JAKIM, pautan HTTPS rasmi, ruang nombor perakuan LPPPQ KDN Akta 326), Polisi Privasi (`/privacy`), dan **Aliran Kali Pertama 3-Langkah** boleh langkau

---

## 🔒 Security Features (Beta 7 Hardened)

QuranPulse Beta 7 introduces a multi-layer security architecture to protect the sanctity of digital Islamic content and user privacy.

| Feature | Implementation | Notes |
|---|---|---|
| **Rate Limiting** | Upstash Redis + In-Memory Fallback | Prevents API abuse and brute-force attacks. |
| **IP Spoofing Protection** | Header trust validation & Geo-fencing | Restricts non-authentic origin requests. |
| **Request Size Limits** | 1MB hard cap on POST JSON payloads (stream byte check in `/api/ustaz-ai`; `3 MiB` multipart / `4.2 MB` base64 in `/api/asr`) | Protects against oversized payload attacks regardless of `Content-Length`. |
| **Input Validation** | Zod strict schema enforcement | Zero-trust parsing for all external inputs. |
| **Security Headers** | HSTS, CSP (Strict), X-Frame-Options | Prevents XSS, Clickjacking, and MitM. |
| **Cache Policies** | `Cache-Control` immutable + SWR v1.4.0 | Secure content delivery with valid integrity. |
| **Error Handling** | Sanitized Production Errors | Prevents sensitive stack-trace leakage. |
| **Auth & Authz** | Optional Supabase session cookie + RLS (`src/proxy.ts` refresh) | Secure access to protected `/api/supabase/*` routes. |
| **Timeout Protection** | `maxDuration = 30` + `AbortSignal.timeout()` | Prevents server-side hang and resource exhaustion. |
| **Content Policy** | JAKIM 2024 Compliance Gate | Automated audit for KDN Akta 326 (0 Rumi). |

## 🛡️ Security Documentation

For detailed security audits and testing procedures, refer to:
- [SECURITY.md](./SECURITY.md) — Comprehensive security guide and vulnerability reporting.
- `scripts/security-test.ts` — Automated security test suite (Run with `bun scripts/security-test.ts`).

---

## Peta Dokumentasi

| Dokumen | Skop & Tujuan |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Seni bina sistem: Next.js `^16.1.1` App Router, `src/proxy.ts`, Zustand, Studio Poster Canvas, Capacitor & deployment |
| [WAQF.md](./WAQF.md) | Piagam Wakaf Manfaat Digital, pemisahan JAWHAR 2026 (upah kejuruteraan halal vs wakaf tunai MAIN), & audit IP |
| [PRIVACY.md](./PRIVACY.md) | Dasar privasi *local-first* & perisai PDPA 2024 (lihat juga halaman langsung `/privacy`) |
| [ISLAMIC_CONTENT_GUIDELINES.md](./ISLAMIC_CONTENT_GUIDELINES.md) | Garis Panduan Kandungan Berunsur Islam (JAKIM 2024) & pegangan ASWJ Malaysia |
| [SECURITY.md](./SECURITY.md) | Kawalan keselamatan & rate limiting teragih Upstash/in-memory |
| [DESIGN.md](./DESIGN.md) & [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md) | Sistem reka bentuk Calm OLED, 5 tema token CSS, & spesifikasi watermark poster |
| [docs/API.md](./docs/API.md) & [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Rujukan laluan API, deployment Vercel (`sin1`), dan binaan Capacitor Android SDK 35 |

---

## Timbunan Teknologi (Tech Stack)

| Lapisan | Teknologi | Versi / Catatan |
|---|---|---|
| **Framework** | Next.js (App Router + Turbopack + `src/proxy.ts`) | `^16.1.1` |
| **UI Library** | React | `^19.0.0` |
| **Bahasa** | TypeScript (`strict`, `ignoreBuildErrors: false`) | `^5` |
| **Gayaan** | Tailwind CSS + `tw-animate-css` | `^4` |
| **Komponen & Ikon** | Radix UI + shadcn/ui + Lucide React | SVG sahaja |
| **Pengurusan Negeri** | Zustand (`persist` + `localStorage` + `IndexedDB`) | `^5.0.6` |
| **Ujian** | Bun Test (`bun test`) | `314 pass` (`48` fail, garis asas `2027-01-02`) |
| **Binaan Mudah Alih** | Capacitor (Android `targetSdk >= 35` & iOS) | `^6.2.1` |
| **Rate Limit** | Upstash Redis REST (dengan sandaran in-memory) | Zero dep baharu |
| **Hosting Produksi** | Vercel (rantau `sin1`) | `quranpulse.gangniaga.my` |

---

## Mula Pantas (Getting Started)

### Prasyarat
- **Bun 1.x** (disyorkan untuk ujian & skrip) atau **Node.js 20+**
- **JDK 21 + Android SDK (API 35+)** *(opsyenal — hanya untuk membina APK Android)*

### Pemasangan & Pembangunan

```bash
git clone https://github.com/GangNiaga/QuranPulse.git
cd QuranPulse
bun install
cp .env.example .env.local
bun run dev
```

### Skrip Utama (`package.json`)

```bash
bun test                # Jalankan 314 ujian unit merentas 48 fail ujian (garis asas 2027-01-02; melebihi sasaran awal 125+)
npx tsc --noEmit        # Semakan jenis TypeScript strict
bun run lint            # Semakan ESLint 9
bun run build           # Binaan produksi web Next.js
bun run start:standalone # Jalankan pelayan Node standalone (.next/standalone/server.js)
bun run build:mobile    # Eksport statik selamat (out/) + npx cap sync untuk Android/iOS
```

### Pembolehubah Persekitaran (Templat Sahaja — Jangan Simpan Rahsia Dalam Repo)

```env
NEXT_PUBLIC_APP_URL=https://quranpulse.gangniaga.my
NEXT_PUBLIC_API_BASE_URL=https://quranpulse.gangniaga.my

# Rate limiting teragih (opsyenal — guna in-memory jika kosong)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# LLM & Suara (server-side sahaja; pilih satu atau kedua-dua)
GROQ_API_KEY=
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
LLM_MODEL=openai/gpt-oss-120b
GROQ_MODEL=
OPENAI_MODEL=

# Quran Foundation Content API v4 (OAuth2 client_credentials — opsyenal; pengganti api.quran.com v4)
QF_CLIENT_ID=
QF_CLIENT_SECRET=
QF_OAUTH_TOKEN_URL=

# Supabase (akaun pilihan + cloud sync; jangan set SERVICE_ROLE di produksi tanpa call site)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

---

## Lesen & Penghargaan

- **Lesen:** MIT License untuk kod sumber asli (lihat [LICENSE](./LICENSE)), dengan pengecualian jelas bagi teks Al-Quran (Akta 326 KDN) dan bahan pihak ketiga dalam [WAQF.md](./WAQF.md).
- **Penghargaan:** Portal rasmi JAKIM (`e-solat.gov.my`, `myhadith.islam.gov.my`, `e-smaf.islam.gov.my`, `islam.gov.my`), Pejabat Mufti Wilayah Persekutuan (`muftiwp.gov.my`), `waktusolat.app`, `alquran.cloud`, `cdn.islamic.network`, dan komuniti sumber terbuka Malaysia.

---

## 🕌 Nadi 60 — Dedikasi Rasmi

Didedikasikan kepada **Almarhum Ab Shukor bin Nawi (30 Ogos 1941 – 23 Disember 2026)**, pengasas idea Nadi 60. Dibangunkan oleh **Megat Shazree Zainal bin Shukor**.

---

<div align="center">

*بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ*

**QuranPulse Malaysia** — *Tiada iklan. Tiada akaun. Tiada penjejakan.*

</div>
