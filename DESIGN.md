# QuranPulse Design System (`Calm OLED · 2027`)

> **Rujukan Visual & Kejuruteraan UI** untuk `QuranPulse` (`https://quranpulse-wine.vercel.app`)
> Diselaraskan terus dengan [src/app/globals.css](./src/app/globals.css), [src/app/layout.tsx](./src/app/layout.tsx), [src/components/quranpulse/AppShell.tsx](./src/components/quranpulse/AppShell.tsx), [src/components/quranpulse/ThemeSwitcherModal.tsx](./src/components/quranpulse/ThemeSwitcherModal.tsx), dan [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md).

---

## 1. Falsafah Estetika Teras

- **Tema Lalai:** **Calm OLED Obsidian (`oled`)** — latar `#000000` (jimat bateri OLED & tenang dibaca pada waktu malam) dengan permukaan `#0A0A0A` dan aksen emas berdisiplin `#D4AF37`.
- **Protokol Anti-AI Slop:**
  - Tiada kecerunan murahan atau *neon glow* berlebihan pada teks bacaan.
  - Tiada emoji untuk ikon navigasi/kawalan teras — gunakan ikon vektor **Lucide React** (`stroke-width: 1.5–1.75`) dan markah SVG rasmi (`BrandMark`).
  - Sempadan tajam `1px` (`rgba(255, 255, 255, 0.08–0.10)`) dengan susun atur **Bento-Box** padat dan mudah diimbas.
- **Hierarki Warna 90-8-2:**
  - **90%** neutral gelap/permukaan (`#000000`, `#0A0A0A`, `#F4F4F5`, `#A1A1AA`).
  - **8%** sempadan halus dan latar sekunder (`#141417`, `rgba(255,255,255,0.08)`, `#D4AF37/15`).
  - **2%** emas solid `#D4AF37` hanya untuk CTA utama, penanda tab aktif, dan elemen fokus.
- **Inklusif & Aksesibel:** Sasaran sentuh minimum **`44×44 px`**, sokongan `prefers-reduced-motion` (seperti dalam `SplashScreen.tsx`), dan pilihan saiz teks Arab boleh laras (`A-` / `A+`).

---

## 2. Sistem 5 Tema (`globals.css` & `ThemeSwitcherModal.tsx`)

Semua tema diaktifkan secara dinamik melalui atribut `data-theme="<id>"` pada `<html>`/`<body>` dan disimpan dalam `localStorage` (`quranpulse_theme`):

| ID Tema | Nama Paparan | `--qp-bg-deep` | `--qp-bg-medium` | `--qp-accent` | `--qp-gold` | Skim |
|---|---|---|---|---|---|---|
| `oled` *(Default)* | **Pure OLED Obsidian** | `#000000` | `#0a0a0a` | `#d4af37` | `#d4af37` | Dark |
| `navy` | **Midnight Navy** | `#060913` | `#111628` | `#3b82f6` | `#fbbf24` | Dark |
| `raudhah` | **Raudhah Emerald** | `#021812` | `#052e23` | `#10b981` | `#fbbf24` | Dark |
| `parchment` | **Makkah Parchment** | `#fbf7ee` | `#f2e9d8` | `#b45309` | `#92400e` | Light |
| `sapphire` | **Royal Sapphire** | `#050b1e` | `#0c1738` | `#6366f1` | `#fbbf24` | Dark |

### Warna Semantik Merentas Tema
- **Sah / Berjaya / Bacaan Tepat:** `#10B981` (Emerald 500)
- **Peringatan / Tajwid / Fallback:** `#F59E0B` (Amber 500)
- **Ralat / Bacaan Kurang Tepat:** `#F43F5E` (Rose 500)
- **Maklumat / Pautan Rujukan:** `#38BDF8` (Sky 400 — kegunaan terhad)

---

## 3. Sistem Tipografi (`next/font/google` di `layout.tsx`)

Kelima-lima fon dimuatkan secara *self-hosted* oleh Next.js Turbopack tanpa *layout shift*:

| Peranan | Fon | Pembolehubah CSS | Kegunaan & Spesifikasi |
|---|---|---|---|
| **Wordmark Jenama** | `Outfit` | `--font-outfit` (`.font-logo`) | `QURAN PULSE` (`700–800`, `-0.02em`), Splash Screen & Header |
| **Aksen Arab Jenama** | `Reem Kufi` | `--font-reem-kufi` (`.font-kufi`) | `نبض القرآن` (`600`), Splash Screen & Watermark Poster |
| **UI & Teks Badan** | `Geist` | `--font-geist-sans` | Tajuk, kad Bento, terjemahan BM/EN, kawalan navigasi |
| **Angka & Kod** | `Geist Mono` | `--font-geist-mono` | Countdown azan, tasbih, nombor akaun DuitNow, domain watermark |
| **Mushaf & Doa Arab** | `Amiri` | `--font-amiri` (`.font-arabic`) | Ayat Al-Quran, Tahlil & Doa Arwah (`dir="rtl"`, `line-height: 2.0–2.4`) |

---

## 4. Seni Bina Shell Mobile-First (Zero-Overlap)

Direka dalam [AppShell.tsx](./src/components/quranpulse/AppShell.tsx) untuk saiz telefon (`360×800`, `390×844`) hingga tablet/desktop (`max-w-lg sm:max-w-xl md:max-w-2xl`):

1. **Sticky Top Bar (Zero-Overlap):**
   - `position: sticky; top: 0; z-index: 40` dengan `paddingTop: max(8px, env(safe-area-inset-top, 0px))`.
   - Kiri: `BrandMark` (`24px`) + wordmark `QURAN PULSE` + lencana `Fokus` (bila aktif).
   - Kanan: `AzanNotifier` (*inline trigger*), butang **Mod Fokus** (`Maximize2`/`Minimize2`), dan **Penukar Tema** (`Palette`).
   - Memastikan kepala subtab (`QuranHeader`, `IbadahHeader`, `IqraHeader`) tidak pernah bertindih dengan butang utiliti atas.
2. **Satu Bar Navigasi Bawah Berzon Selamat:**
   - `position: fixed; bottom: 0; z-index: 40` dengan `paddingBottom: max(6px, env(safe-area-inset-bottom, 0px))` dan `backdrop-filter: blur(24px) saturate(1.4)`.
   - 5 tab teras: `Home`, `Quran`, `Ustaz AI` (pusat ternaik `-mt-3.5`), `Ibadah`, `Iqra`.
   - Penanda aktif `layoutId="activeTabIndicator"` (garis emas `#D4AF37`).
3. **Viewport-Locked & Mod Fokus:**
   - Tab `ustaz-ai` dikunci kepada `h-[100dvh] overflow-hidden` supaya kawasan input sembang sentiasa melekat kemas di atas papan kekunci mudah alih.
   - **Mod Fokus** menyembunyikan partikel terapung, bar navigasi bawah, dan butang tema untuk bacaan khusyuk tanpa gangguan.

---

## 5. Piawaian Komponen & Interaksi

- **Kad Bento:** `rounded-2xl`, `border border-white/10` (atau `border-[#d4af37]/30` untuk kad sorotan), latar `#0a0a0c` / `var(--qp-card-bg)`, *padding* `16px`.
- **Modal & Bottom Sheet:** `rounded-t-3xl sm:rounded-3xl`, `max-h-[92dvh]`, *backdrop* `bg-black/80 backdrop-blur-sm`, butang aksi bawah melekat dengan `env(safe-area-inset-bottom)`.
- **Animasi (`framer-motion`):**
  - Peralihan tab: spring pantas (`stiffness: 360, damping: 32, mass: 0.7`, `x: ±8px`).
  - Maklum balas sentuhan: `whileTap={{ scale: 0.92 }}` + haptik ringan (`navigator.vibrate(3–4)` bila disokong).
  - Wajib hormati `useReducedMotion()` pada animasi berterusan seperti `SplashScreen.tsx`.
- **Utiliti CSS Khusus (`globals.css`):** `.qp-geometric-bg`, `.qp-scroll`, `.qp-gold-glow`, `.qp-accent-glow`, `.qp-card-shimmer`.

---

## 6. Spesifikasi Reka Bentuk Studio Poster Ayat & Doa Arwah

Ditakrifkan secara deterministik dalam [src/lib/verse-poster-canvas.ts](./src/lib/verse-poster-canvas.ts) dan [VersePosterModal.tsx](./src/components/quranpulse/VersePosterModal.tsx):

### A. 3 Nisbah Kanvas & Zon Selamat Media Sosial
| ID | Label | Dimensi (px) | `topSafePx` | `bottomSafePx` | Sasaran Platform |
|---|---|---|---|---|---|
| `story` | `9:16 Story` | `1080 × 1920` | `230` | `290` | WhatsApp Status · IG Story · TikTok |
| `square` | `1:1 Feed` | `1080 × 1080` | `92` | `148` | WhatsApp Chat · IG · Facebook |
| `portrait` | `4:5 Portrait` | `1080 × 1350` | `112` | `172` | IG Feed · Threads · X |

### B. 6 Tema Poster + Foto Peribadi
1. **Calm OLED (`obsidian-gold`):** `#000000 → #14110B`, aksen `#D4AF37`, teks `#FAF6EB`.
2. **Raudhah (`raudhah-emerald`):** `#021711 → #094435`, aksen `#EAB308`.
3. **Kiswah (`kaabah-kiswah`):** `#050505 → #1C160A`, aksen `#F5D061`.
4. **Mushaf (`makkah-parchment` · Light):** `#FBF7EE → #EAE0CA`, aksen `#9A6700`, teks `#18181B`.
5. **Fajar (`fajr-horizon`):** `#081024 → #3B2848`, aksen `#F5C451`.
6. **Nilam (`royal-sapphire`):** `#050B1E → #162756`, aksen `#E5C454`.
- **Foto Sendiri (`customBackgroundUrl`):** Gambar dizum secara *cover-crop* dan dilapisi *dark gradient scrim* automatik (`rgba(0,0,0,0.56)` → `0.46` → `0.68`) serta teks putih/emas berkebolehbacaan tinggi.

### C. Anatomi Susun Atur Kanvas & Watermark Rasmi
- **Bingkai Seni Bina Berganda:** Sudut bulat `34px` (`inset 44px`) + bingkai dalaman `26px` (`inset 56px`).
- **Corak Geometri Rub el Hizb:** Bintang 8 penjuru halus pada latar tema.
- **Lencana Eyebrow + Teks Arab RTL + Pemisah Nadi 60 + Terjemahan + Rujukan & Dedikasi (`<= 72` aksara).**
- **Bar Pil Watermark Rasmi (Wajib & Kekal):** Pil `540×82px` di bahagian bawah memaparkan markah `qp-mark.svg`, **`QURAN PULSE · نبض القرآن`**, dan domain `quranpulse-wine.vercel.app`. Rujuk piawaian penuh dalam [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md#10-piawaian-rasmi-watermark-poster-quranpulse-studio-poster-ayat--doa-arwah).

---

## 7. Pautan Berkaitan
- Identiti visual, logo vektor, ikon PWA & garis panduan watermark: [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md)
- Seni bina komponen, state & API: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Piagam manfaat digital & ketelusan UI wakaf: [WAQF.md](./WAQF.md)
