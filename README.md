<div align="center">

# بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ

# QuranPulse v7.0 (2027 Suite)

### App Mengaji & Ibadah AI Pertama Malaysia

*Malaysia's First AI-Powered Quran, Iqra & Ibadah Digital App — Calm OLED, Mobile-First, Free & Ad-Free*

[![Next.js 16.2.11](https://img.shields.io/badge/Next.js-16.2.11-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5_Strict-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Bun Test](https://img.shields.io/badge/Bun_Test-48_Pass_(9_Files)-f472b6?logo=bun)](https://bun.sh/)
[![Capacitor 6](https://img.shields.io/badge/Capacitor-6_Android_%2F_iOS-119eff?logo=capacitor)](https://capacitorjs.com/)
[![Vercel sin1](https://img.shields.io/badge/Live-quranpulse--wine.vercel.app-d4af37?logo=vercel)](https://quranpulse-wine.vercel.app)

</div>

---

## Ringkasan & Status Semasa

**QuranPulse** ialah aplikasi Al-Quran, Iqra & Ibadah digital *mobile-first* yang dibangunkan khusus untuk umat Islam di Malaysia — percuma tanpa iklan sebagai **Wakaf Manfaat Digital** (lihat [WAQF.md](./WAQF.md)). Aplikasi ini menggabungkan estetika **Calm OLED (`#000000` + `#D4AF37`)** bersama 5 tema pilihan, rujukan waktu solat JAKIM, pembelajaran Iqra 1–6, modul **Tahlil & Doa Arwah**, **Studio Poster Ayat** berwatermark rasmi `QURAN PULSE`, dan **Ustaz AI** (Classic / Fatwa-RAG + OpenClaw *lazy*).

- **Repositori Aktif:** [github.com/GangNiaga/QuranPulse](https://github.com/GangNiaga/QuranPulse) (`main`, commit terkini `e083dfe`)
- **Produksi Live:** [quranpulse-wine.vercel.app](https://quranpulse-wine.vercel.app) (Vercel rantau `sin1` Singapura, *auto-deploy* daripada `main`)
- **Liputan Ujian Unit:** `bun test` — **48 lulus** merentas **9 fail ujian** (`tests/*.test.ts`)

---

## Peta Dokumentasi Lengkap

| Dokumen | Skop & Tujuan |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Seni bina sistem penuh: Next.js 16.2.11 App Router, `src/proxy.ts`, Zustand, Studio Poster Canvas, Tahlil, Supabase, & deployment |
| [PRD.md](./PRD.md) | Keperluan produk, persona pengguna, dan spesifikasi ciri utama QuranPulse |
| [DESIGN.md](./DESIGN.md) | Sistem reka bentuk Calm OLED, 5 tema token CSS, tipografi, Zero-Overlap *mobile shell*, dan spesifikasi Studio Poster |
| [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md) | Panduan identiti jenama v2.0 (Nadi 60 SVG, `Outfit` + `Reem Kufi`, Splash Screen, & piawaian rasmi Watermark Poster) |
| [WAQF.md](./WAQF.md) | Piagam Wakaf Manfaat Digital, dedikasi, pemisahan infaq operasi (DuitNow/TNG), audit IP, & rujukan syariah |
| [ISLAMIC_CONTENT_GUIDELINES.md](./ISLAMIC_CONTENT_GUIDELINES.md) | Garis Panduan Kandungan Berunsur Islam (rujukan rasmi JAKIM 2024: 6 Dasar Umum & 12 Kawalan Wajib Media Baharu) |
| [docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md](./docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md) | Rekreasi Markdown struktur penuh Garis Panduan JAKIM 2024 (Tujuan, Pemakaian, 31 Tafsiran, Bahagian I & II) |
| [ROADMAP.md](./ROADMAP.md) | Pelan hala tuju keluaran dan perancangan ciri fasa seterusnya |
| [CHANGELOG.md](./CHANGELOG.md) | Rekod kronologi perubahan dan keluaran rasmi repositori |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Garis panduan sumbangan kod, piawaian UI/BM, dan semakan PR |
| [SECURITY.md](./SECURITY.md) | Polisi keselamatan, pelaporan kerentanan, header HTTP, dan kawalan `src/proxy.ts` |
| [PRIVACY.md](./PRIVACY.md) | Dasar privasi *local-first* (storan `localStorage` untuk doa arwah/progres & pemprosesan poster 100% pada peranti) |
| [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) | Kod tatakelakuan komuniti penyumbang |
| [IQRA_RESEARCH.md](./IQRA_RESEARCH.md) | Kajian pedagogi Iqra 1–6, tajwid, makhraj, dan pembelajaran huruf Hijaiyah |
| [docs/API.md](./docs/API.md) | Rujukan penuh laluan API (`/api/quran/*`, `/api/jakim/*`, `/api/ustaz-ai`, `/api/supabase/*`, `/api/openclaw/*`, `/api/asr`, `/api/tts`) |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Panduan deployment Vercel (`sin1`), self-host standalone, dan binaan Capacitor Android/iOS |
| [docs/COMPETITIVE-ANALYSIS.md](./docs/COMPETITIVE-ANALYSIS.md) | Analisis landskap dan penanda aras aplikasi Al-Quran & Ibadah |
| [docs/RESEARCH-GUIDE.md](./docs/RESEARCH-GUIDE.md) | Panduan penyelidikan produk, UX, dan pengesahan pengguna |
| [docs/SHARIAH-AND-CONTENT-VERIFICATION.md](./docs/SHARIAH-AND-CONTENT-VERIFICATION.md) | Protokol pengesahan kandungan syariah, teks Al-Quran, e-Fatwa, Tahlil, dan penafian AI |
| [docs/MYHADITH-FORENSICS-AND-MALAYSIA-STRATEGY.md](./docs/MYHADITH-FORENSICS-AND-MALAYSIA-STRATEGY.md) | Laporan forensik `myhadith.islam.gov.my` & strategi keperluan harian rakyat Malaysia |
| [docs/TESTING-AND-QA.md](./docs/TESTING-AND-QA.md) | Strategi ujian unit (`bun test`), semakan jenis/lint/build, dan QA mudah alih (`360×800` / `390×844`) |

---

## 5 Tab Utama Mobile-First

Antaramuka teras dikawal oleh `src/components/quranpulse/AppShell.tsx` dengan **Zero-Overlap sticky top bar** (`BrandMark`, `AzanNotifier`, `Mod Fokus`, `ThemeSwitcherModal` 5 tema) serta **satu bar navigasi bawah berzon selamat (`env(safe-area-inset-bottom)`)**:

### 1. 🏠 Home (`HomeTab.tsx`)
- Ucapan mengikut waktu, kad **Streak & XP**, dan sasaran harian
- **Countdown waktu solat** secara langsung mengikut zon JAKIM pilihan
- **Ayat Harian** (*Daily Verse*) dengan audio & paparan kata demi kata
- **Hikmah Harian**, pintasan pantas (*Quick Actions*), dan kad **Sambung Bacaan**

### 2. 📖 Quran (`QuranTab.tsx`)
- **6 Mod Bacaan:** **Surah**, **Mushaf** (604 halaman), **Juz** (30 Juz), **Tanda** (*Bookmarks*), **Hafazan** (analitik & `JourneyPlanner` + SRS SM-2), dan **Baca** (*Recite* — ASR & `RealTimeMistakeDetector`)
- **114 Surah** teks Arab Uthmani (`alquran.cloud`), terjemahan Bahasa Melayu (Abdullah Basmeih) & Bahasa Inggeris (Sahih International), Tafsir, carian teks & carian suara (`QuranVoiceSearch`)
- **Audio Qari CDN** (`cdn.islamic.network` — Mishary Alafasy, Al-Sudais, Al-Husary, Al-Hudhaify), mod ulang (`none`, `single`, `surah`, `continuous`, `ab-repeat`), kelajuan bacaan, & penanda 14 ayat Sajdah
- **Studio Poster Ayat** (`VersePosterModal.tsx` + `src/lib/verse-poster-canvas.ts`) — jana & kongsi kad ayat berwatermark rasmi `QURAN PULSE` terus dari mana-mana ayat

### 3. 🤖 Ustaz AI (`UstazAITab.tsx` → `UstazAIChat.tsx`)
- **Mod Classic / Fatwa-RAG (`/api/ustaz-ai`):** Carian rujukan `src/lib/fatwa-db.json` (12 entri e-Fatwa Malaysia) digabungkan dengan model LLM OpenAI-compatible / Groq, 3 tahap kedalaman jawapan (`ringkas`, `konteks`, `mendalam`), dan **penafian JAKIM wajib** sentiasa kelihatan
- **Integrasi OpenClaw *Lazy* (`useOpenClaw(chatMode === 'openclaw')`):** Tidak melakukan *polling* rangkaian semasa mod Classic; laluan `/api/openclaw/*` dinyahaktifkan secara selamat (HTTP `404`) di produksi oleh `src/proxy.ts` jika `OPENCLAW_GATEWAY_URL` tidak ditetapkan
- Sokongan input/output suara (`/api/asr`, `/api/tts`) dan sejarah perbualan tempatan (`localStorage`)

### 4. 🕌 Ibadah (`IbadahTab.tsx` — 9 Subtab)
1. **Solat (`PrayerTimesView`):** Waktu solat JAKIM (52 zon seluruh 14 negeri Malaysia), kiraan detik azan, dan notifikasi
2. **Tahlil & Doa Arwah (`TahlilView` + `src/lib/tahlil-data.ts`):** Susunan tahlil Malaysia mod **Ringkas** & **Lengkap**, pilihan kata ganti Arab (`Lelaki`, `Perempuan`, `Jamak`), senarai nama arwah peribadi **disimpan 100% di `localStorage` peranti sahaja**, sokongan *Wake Lock* (skrin kekal menyala), pintasan Surah Yasin, dan **Kongsi Poster Doa Arwah** berwatermark rasmi QuranPulse
3. **Kiblat (`QiblaView`):** Kompas arah kiblat berasaskan pengiraan sfera dan orientasi peranti
4. **Jejak (`TrackerView`):** Penjejak solat 5 waktu & amalan puasa harian
5. **Tasbih (`TasbihView`):** 4 kategori zikir (Azkar Pagi, Azkar Petang, Selepas Solat, Umum), getaran haptik, bunyi, sasaran tersuai, & log sesi
6. **Kalendar (`KalendarView`):** Takwim Hijri dengan hari kebesaran Islam Malaysia
7. **Hadis (`HadithView`):** Koleksi 35 hadis sahih pilihan dalam Bahasa Melayu
8. **Khutbah (`KhutbahView`):** Rujukan e-Khutbah Jumaat / Aidilfitri / Ramadan (JAKIM)
9. **Wakaf & Dedikasi (`WakafView`):** Piagam Wakaf Manfaat Digital, dedikasi, & maklumat infaq operasi telus (rujuk [WAQF.md](./WAQF.md))

### 5. 🎓 Iqra (`IqraTab.tsx`)
- **6 Buku Iqra Digital** (Iqra 1–6) dengan kawalan mod Kanak-kanak / Dewasa dan penjejak progres per halaman
- **Subtab & Alat Interaktif:** **Belajar**, **Latihan** (Flashcard, Kuiz, Padanan, Qalqalah, Ikhfa/Iqlab, Lam Jalalah, Bacaan Pantas), **Tajwid** (rujukan hukum & penguasaan), **Hafazan** (surah lazim Juz 30), **Huruf Bersambung** (`IqraConnectedForms`), **Animasi Strok** (`IqraStrokeAnimation`), **Diagram Makhraj** (`IqraMakhrajDiagram`), dan **Tutor AI** (`IqraAITutorModal`)

---

## Studio Poster Ayat & Doa Arwah

Dibina sepenuhnya di sisi klien menggunakan **HTML5 Canvas** ([src/lib/verse-poster-canvas.ts](./src/lib/verse-poster-canvas.ts) + [src/components/quranpulse/VersePosterModal.tsx](./src/components/quranpulse/VersePosterModal.tsx)) — **sifar muat naik foto atau dedikasi ke pelayan**:

- **3 Nisbah Resolusi Tinggi (PNG):**
  - `9:16 Story` — `1080×1920` (WhatsApp Status, IG Story, TikTok)
  - `1:1 Feed` — `1080×1080` (WhatsApp Chat, Instagram, Facebook)
  - `4:5 Portrait` — `1080×1350` (Instagram Feed, Threads, X)
- **6 Tema Terbina + Foto Sendiri:** `Calm OLED`, `Raudhah`, `Kiswah`, `Mushaf` (mod terang), `Fajar`, dan `Nilam`, serta muat naik foto peribadi dengan *dark gradient scrim* automatik bagi memastikan teks Arab & terjemahan kekal jelas
- **Gabung 1–3 Ayat Berturutan:** Sokongan pemilihan julat 1 hingga 3 ayat, 3 saiz fon (`S`/`M`/`L`), togol terjemahan BM/EN, dan baris dedikasi pilihan (maksimum 72 aksara)
- **Watermark Rasmi Tertanam Kekal:** Emblem latar `qp-mark.svg` berkadar lutsinar halus + bar pil bawah rasmi **`QURAN PULSE · نبض القرآن`** bersama domain `quranpulse-wine.vercel.app` (rujuk [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md))
- **Perkongsian Pintar:** Web Share API (`navigator.share` dengan fail PNG), *fallback* muat turun PNG + salin kapsyen untuk desktop, serta perkongsian teks terus ke WhatsApp (`wa.me`)

---

## Timbunan Teknologi (Tech Stack)

| Lapisan | Teknologi | Versi / Catatan |
|---|---|---|
| **Framework** | Next.js (App Router + Turbopack + `src/proxy.ts`) | `16.2.11` |
| **UI Library** | React | `19.x` |
| **Bahasa** | TypeScript (`strict`, `ignoreBuildErrors: false`) | `5.x` |
| **Gayaan** | Tailwind CSS + `tw-animate-css` | `4.x` |
| **Komponen & Ikon** | Radix UI + shadcn/ui + Lucide React | `0.525+` |
| **Animasi** | Framer Motion | `12.x` |
| **Pengurusan Negeri** | Zustand (`persist` + `localStorage`) | `5.x` |
| **Ujian** | Bun Test (`bun test`) | `48 pass` (9 fail) |
| **Binaan Mudah Alih** | Capacitor (Android & iOS) | `6.2.x` |
| **Pangkalan Data & Auth** | Supabase (PostgreSQL + RLS) & Prisma (opsyenal) | `@supabase/ssr` / Prisma `6.x` |
| **AI & Suara** | OpenAI-compatible / Groq LLM + Fatwa-RAG + OpenClaw (opsyenal) | Server-side API routes |
| **Hosting Produksi** | Vercel (rantau `sin1`, *auto-deploy*) | `quranpulse-wine.vercel.app` |

---

## Mula Pantas (Getting Started)

### Prasyarat
- **Bun 1.x** (disyorkan untuk ujian & skrip) atau **Node.js 20+**
- Akaun Supabase *(opsyenal — aplikasi berfungsi sepenuhnya dalam mod local-first tanpa Supabase)*

### Pemasangan & Pembangunan

```bash
# Klon repositori rasmi
git clone https://github.com/GangNiaga/QuranPulse.git
cd QuranPulse

# Pasang pakej
bun install

# Salin templat pembolehubah persekitaran
cp .env.example .env.local

# Jalankan pelayan pembangunan (port 3001 mengikut package.json)
bun run dev
```

### Skrip Utama (`package.json`)

```bash
bun test              # Jalankan 48 ujian unit merentas 9 fail ujian
bun run lint          # Semakan ESLint 9
bun run build         # Binaan produksi Next.js 16 (Turbopack)
bun run build:mobile  # Binaan eksport statik (out/) + npx cap sync untuk Android/iOS
```

### Pembolehubah Persekitaran (Templat Sahaja)

```env
# URL Aplikasi (untuk metadataBase & OpenGraph)
NEXT_PUBLIC_APP_URL=https://quranpulse-wine.vercel.app

# Supabase (opsyenal untuk penyegerakan awan)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# LLM & Suara (server-side sahaja; pilih satu atau kedua-dua)
GROQ_API_KEY=your-groq-api-key
OPENAI_API_KEY=your-openai-compatible-api-key
OPENAI_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini

# OpenClaw Gateway (opsyenal; dinyahaktifkan di produksi jika kosong)
OPENCLAW_GATEWAY_URL=http://localhost:18789
OPENCLAW_AUTH_TOKEN=your-shared-secret
```

---

## Struktur Projek Ringkas

```text
QuranPulseBeta7/
├── src/
│   ├── proxy.ts                      # Next.js 16 proxy (kawalan /api/openclaw/* & Supabase session)
│   ├── app/
│   │   ├── api/                      # Route handlers: quran/*, jakim/*, ustaz-ai, asr, tts, supabase/*, openclaw/*
│   │   ├── globals.css               # 5 tema Calm OLED/Navy/Raudhah/Parchment/Sapphire & utiliti CSS
│   │   ├── layout.tsx                # 5 fon Google (Geist, Geist Mono, Amiri, Outfit, Reem Kufi) + metadata PWA
│   │   └── page.tsx                  # SplashScreen → AppShell
│   ├── components/quranpulse/
│   │   ├── AppShell.tsx              # 5-tab mobile-first shell (Zero-Overlap sticky top bar + bottom nav)
│   │   ├── BrandMark.tsx             # Komponen markah SVG rasmi Nadi 60
│   │   ├── SplashScreen.tsx          # Splash Calm OLED (#000000 + #D4AF37, prefers-reduced-motion)
│   │   ├── ThemeSwitcherModal.tsx    # Penukar 5 tema
│   │   ├── VersePosterModal.tsx      # Studio Poster Ayat & Doa Arwah (HTML5 Canvas)
│   │   └── tabs/                     # HomeTab, QuranTab, UstazAITab, IbadahTab (9 subtab), IqraTab
│   ├── hooks/                        # useOpenClaw (lazy), useWakeLock, audio hooks
│   ├── lib/                          # quran-service, jakim-service, fatwa-db, tahlil-data, verse-poster-canvas, srs-engine, rate-limit, supabase/*
│   └── stores/quranpulse-store.ts    # Zustand store (persisted localStorage)
├── tests/                            # 9 fail ujian unit Bun (48 ujian lulus)
├── public/
│   ├── brand/                        # Aset vektor rasmi (qp-mark.svg, qp-icon.svg, lockup, monokrom)
│   ├── icons/                        # Ikon PWA (192, 512, maskable, apple-touch-icon)
│   └── manifest.json                 # PWA manifest & shortcuts (?tab=quran/iqra/ibadah/ustaz)
├── docs/                             # Dokumentasi lanjutan (API, Deployment, Shariah, QA, Research)
├── supabase/schema.sql               # Skema 9 jadual PostgreSQL + RLS
├── next.config.ts                    # Konfigurasi output adaptif (Vercel / Capacitor / Standalone) & security headers
└── vercel.json                       # Konfigurasi Vercel Next.js (region sin1)
```

---

## Ringkasan Tema & Identiti

Tema lalai QuranPulse ialah **Calm OLED (`oled`)** — hitam tulen `#000000` dengan aksen emas `#D4AF37`, disokong 4 tema tambahan (`navy`, `raudhah`, `parchment` mod terang, `sapphire`). Untuk token warna penuh, tipografi, ikonografi, dan spesifikasi watermark poster, rujuk [DESIGN.md](./DESIGN.md) dan [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md).

---

## Lesen & Penghargaan

- **Lesen:** MIT License (lihat [LICENSE](./LICENSE)) dengan nota pemisahan hak cipta aset pihak ketiga dalam [WAQF.md](./WAQF.md).
- **Penghargaan:** JAKIM (e-Solat, e-Khutbah, rujukan Halal), `alquran.cloud` & `cdn.islamic.network`, `waktusolat.app`, `aladhan.com`, Tafsir Abdullah Basmeih, dan komuniti sumber terbuka Malaysia.

---

<div align="center">

*بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ*

**QuranPulse** — *Dari Nadi 60 ke Nadi Al-Quran.*

</div>
