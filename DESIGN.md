# QuranPulse Malaysia Design System (`Raudhah V2027` + `Calm OLED`)

> Spesifikasi 9-Seksyen `open-design` untuk `QuranPulse Malaysia` (`https://quranpulse.gangniaga.my`).
> Diselaraskan dengan [src/app/globals.css](./src/app/globals.css), [ThemeSwitcherModal.tsx](./src/components/quranpulse/ThemeSwitcherModal.tsx), [AppShell.tsx](./src/components/quranpulse/AppShell.tsx), dan [HomeTab.tsx](./src/components/quranpulse/tabs/HomeTab.tsx).

---

## 1. Visual Theme & Atmosphere
- **Pasangan Dwi-Tema Rasmi:**
  - **Raudhah V2027 (`raudhah` · Light):** Ivory Parchment hangat (`#FAFAF5`), Warm Cream (`#F5F0E8`), Deep Raudhah Teal (`#1B6B5A`), Islamic Gold (`#C4972A` / teks kontras tinggi `#9A7417`), Charcoal Ink (`#2D2A26`).
  - **Calm OLED Obsidian (`oled` · Dark):** Pure Black (`#000000`), Matte Surface (`#0A0A0A`), Gold Accent (`#D4AF37`), High-Contrast Text (`#F4F4F5`).
  - **Auto (Ikut Waktu Solat · `auto-solat`):** Siang (`Syuruk/Subuh–Maghrib` MYT) bertukar automatik ke **Raudhah V2027**; Malam (`Maghrib–Subuh` MYT) bertukar ke **Calm OLED**.
- **Atmosfera:** Permukaan kaca adaptif `.glass-v7` dan corak titik geometri halus `.bg-pattern-dots-raudhah` tanpa gangguan visual pada ayat Al-Quran.

## 2. Color Palette & Semantic Roles
| Tema | `--qp-bg-deep` | `--qp-bg-medium` | `--qp-bg-light` | `--qp-accent` | `--qp-accent-light` | `--qp-gold` | `--qp-gold-bright` | `--qp-text` | `--qp-text-secondary` | `--qp-text-muted` | `color-scheme` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `oled` *(Dark Default)* | `#000000` | `#0a0a0a` | `#141414` | `#d4af37` | `#f3e5ab` | `#d4af37` | `#f3e5ab` | `#f4f4f5` | `#d4d4d8` | `#a1a1aa` | `dark` |
| `raudhah` *(V2027 Light)* | `#FAFAF5` | `#F5F0E8` | `#EBE4D5` | `#1B6B5A` | `#268E76` | `#9A7417` | `#C4972A` | `#2D2A26` | `#4A453F` | `#767067` | `light` |
| `parchment` *(Light)* | `#fbf7ee` | `#f2e9d8` | `#e5d6be` | `#b45309` | `#d97706` | `#92400e` | `#b45309` | `#1c1917` | `#44403c` | `#57534e` | `light` |
| `navy` *(Dark)* | `#060913` | `#111628` | `#1b223c` | `#3b82f6` | `#60a5fa` | `#fbbf24` | `#fbbf24` | `#ffffff` | `#e2e8f0` | `#94a3b8` | `dark` |
| `sapphire` *(Dark)* | `#050b1e` | `#0c1738` | `#162552` | `#6366f1` | `#818cf8` | `#fbbf24` | `#fbbf24` | `#ffffff` | `#e2e8f0` | `#94a3b8` | `dark` |

- **Peraturan Kontras Keras:** Dilarang meletakkan teks gelap di atas scrim gelap atau warna statik `bg-[#0a0a0a]` / `text-zinc-100` pada komponen kongsi; wajib gunakan CSS variables `var(--qp-*)`.

## 3. Typography Rules
- **UI & Badan:** `Geist` (`--font-geist-sans`), saiz minimum teks teras `>= 12px` (label tab bawah `>= 11px`).
- **Angka & Undur Masa:** `Geist Mono` (`--font-geist-mono`) + `.qp-tabular` (`font-variant-numeric: tabular-nums`) pada semua countdown solat, jadual waktu, dan statistik Khatam.
- **Al-Quran & Doa Arab:** `Amiri` (`--font-amiri`, `.font-arabic`, `dir="rtl"`, `line-height: 2.0–2.4`). **KDN Akta 326:** 0 transliterasi Rumi pada ayat Al-Quran.
- **Jenama:** `Outfit` (`.font-logo`) & `Reem Kufi` (`.font-kufi`).

## 4. Layout Grid, Spacing & Elevation
- **Shell Mobile-First:** `max-w-lg sm:max-w-xl md:max-w-2xl`, diuji pada `360×800` dan `390×844` dengan **0 horizontal overflow** dan **0 pertindihan dock bawah** (`paddingBottom: calc(6.25rem + env(safe-area-inset-bottom))`). Pintasan **`Ctrl+K`** disatukan di `AppShell` (`/` di `QuranTab`).
- **Skala Spacing:** Asas `4px` (`gap-1.5` = 6px, `gap-2` = 8px, `gap-3` = 12px, `p-4` = 16px).
- **Hierarki Laman Utama (`HomeTab.tsx` — Modular):**
  1. `HomePrayerHero` (`rounded-[1.75rem]` `.glass-v7`): Gelang SVG countdown bulat (`aria-live="off"`) + kod zon JAKIM + jadual padat 6 waktu solat + Waktu Dhuha.
  2. `QuickActionsBar` (`FunctionGemma 270M` schema + *local parser*): 1 jalur skrol mendatar (`Waktu Solat · Kiblat · Tasbih · Tahlil · Ustaz AI · Qadha`).
  3. `HomeQuickCards` & `HomeDailyInspiration` (**Bento 2-Lajur**, `grid-cols-1 sm:grid-cols-2`, `min-h-[148px]`): **Sambung Bacaan + Khatam** & **Ayat Harian**.
  4. 1 Kad Bermusim MYT + Footer Pematuhan Bebas.
- **Koleksi Doa (Grid 2-Lajur dalam `IBADAH_MODULES`):** Penapis `Harian | Situasi | Perasaan` + `Kegemaran` (`20` kategori / `44` doa sahih) dengan ilustrasi vektor editorial lembut `DuaCardArtwork`.
- **Audio Terapung:** `QuranAudioBar` terapung `fixed` di atas Floating 3D WebP Dock supaya kawalan audio tidak menindih navigasi; duplikat Bismillah dibersihkan merentas 112 surah & jarak *word highlight* audio dibaiki.

## 5. Component Patterns & Navigation
- **Sticky Top Bar (`52px`):** 1 baris padat (`BrandMark`, `AzanNotifier`, `Mod Fokus`, `Penukar Tema`) dengan `env(safe-area-inset-top)`.
- **Floating Raudhah Dock (5 Tab):** Kapsul terapung `rounded-[2rem] glass-v7` dengan 5 ikon 3D WebP (`128×128`, jumlah `17.22 KB`: `nav-utama.webp`, `nav-quran.webp`, `nav-ibadah.webp`, `nav-belajar.webp`, `nav-tetapan.webp`), sasaran sentuh `>= 44×44px` (`min-h-[54px]`), dan pil aktif `layoutId="activeTabIndicator"`.
- **Modal & Sheet:** Wajib `role="dialog"`, `aria-modal="true"`, sokongan kekunci `Escape`, dan `overscroll-behavior: contain`.

## 6. Motion & Micro-Interaction Discipline (`emil-design-eng`)
- **Lengkung Kanonikal:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (`160–200ms`), `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
- **Maklum Balas Sentuh:** `.qp-press:active { transform: scale(0.97); }` + `touch-action: manipulation` + `-webkit-tap-highlight-color: transparent`.
- **Anti Sticky-Hover:** Kesan hover kad (`.qp-card-hover`) dihadkan kepada `@media (hover: hover) and (pointer: fine)`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` melumpuhkan animasi berterusan.

## 7. Loading, Empty & Error Honesty States
- **`AsyncStateView` (Discriminated Union):** Semua keadaan `loading`, `empty`, `error`, dan `ready` diurus melalui komponen bersepadu dengan skeleton `.qp-skeleton` (`--qp-skeleton-base` & `--qp-skeleton-hi`) supaya kelihatan jelas dalam kedua-dua mod Raudhah terang & OLED gelap.
- **Ralat Jujur:** Kegagalan memuat e-Solat atau cache luput hari MYT wajib memaparkan amaran jelas + butang `Cuba Semula`; dilarang sama sekali memaparkan waktu solat rekaan.

## 8. Accessibility, Elderly Mode & Poster Studio
- **Sasaran Sentuh:** Semua kawalan interaktif `>= 44px`.
- **Mod Warga Emas (`.qp-elderly`):** Pemboleh ubah CSS berskala kontras tinggi untuk Waktu Solat, Sambung Bacaan, Kiblat, Tasbih & Tetapan.
- **Studio Poster 1080p:** 3 nisbah (`9:16`, `1:1`, `4:5`), 6 tema + foto peribadi, dan watermark kekal `QURAN PULSE · نبض القرآن · quranpulse.gangniaga.my`.

## 9. Anti-Patterns (Dilarang)
- Dilarang menambah transliterasi Rumi pada ayat Al-Quran atau lencana `"JAKIM"`/`"Fatwa JAKIM"` tanpa izin.
- Dilarang menambah emoji hiasan dalam UI kawalan profesional atau imej ikon melebihi `15 KB` setiap satu.
- Dilarang membaca `localStorage`/Zustand terpersis tanpa `mounted` guard pada render pertama (mencegah ralat hidrasi React `#418`).

