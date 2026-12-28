# Cadangan Brand Guidelines Lengkap — **QuranPulse** (`v2.0 · 2027`)

> **Teras Jiwa Jenama:** *"Dari Nadi 60 ke Nadi Al-Quran"* — tenang, beramanah, bebas gangguan, moden berlandaskan tradisi keilmuan Islam Malaysia.
> **Skop Dokumen:** Cadangan sistem identiti bersatu untuk `G:\PROJECT-8\QuranPulseBeta7` (`https://quranpulse-wine.vercel.app`), disusun berdasarkan audit sebenar aset PC (`33,019` fail diimbas, `213` imej unik) dan semakan kod semasa (`layout.tsx`, `globals.css`, `SplashScreen.tsx`).

---

## 1. Diagnosis Percanggahan Identiti Semasa (`OBSERVED`)

| Elemen | Keadaan Semasa Dalam `QuranPulseBeta7` | Masalah |
|---|---|---|
| **Tema Warna** | `layout.tsx` & `globals.css` guna **Calm OLED (`#000000` + emas `#D4AF37`)**, tetapi `SplashScreen.tsx` guna **cyan/teal (`from-cyan-400 to-teal-500`, `rgba(8,145,178,0.4)`)**. | Kesan visual terputus antara skrin pembuka (*cyan*) dengan antaramuka utama (*pure black + gold*). |
| **Fon Wordmark** | **4 fon bercampur merentas versi:** `Geist` (`layout.tsx`), `Poppins 900` (`SplashScreen.tsx`), `Plus Jakarta Sans` (prototaip `D:`), `Amiri` / `Scheherazade New` (`AuthPage`). | Tiada satu fon rasmi untuk wordmark **QuranPulse**; `SplashScreen` memuat turun fon tambahan *Poppins* semata-mata untuk satu tajuk. |
| **Fail Ikon & Favicon** | `favicon.ico`, `icon-192x192.png`, `icon-512.png`, `icon-512x512.png`, `icon-maskable-512x512.png`, dan `logo-primary.png` semuanya **1 fail identikal** (`214,159 B`, `sha256: e6de179e2f8f`). | Bukan `.ico` berbilang saiz sebenar; `192px` terlebih besar; tiada *safe zone* 80% untuk ikon *maskable* Android (risiko terpotong bulat/squircle). |
| **Logo Vektor** | Tiada fail master `.svg` bersatu dalam `QuranPulseBeta7` (`QuranPulseLogo.tsx` ada di `D:`, `icon.svg` `#2D5F4B` ada di `C:`). | Sukar berskala tajam dari `16px` favicon hingga sepanduk `1920px` & skrin iPhone Retina. |

---

## 2. Falsafah & Personaliti Jenama

- **Arketip:** *Sahabat Ilmu & Penjaga Ketenangan* (bukan aplikasi korporat bising, bukan laman dakwah penuh sepanduk).
- **4 Nilai Teras:**
  1. **Khusyuk & Tenang (*Calm*):** Ruang kosong bernafas, *pure black* `#000000` untuk bacaan malam tanpa silau.
  2. **Beramanah (*Authentic*):** Jelas sumber (JAKIM, Al-Quran, fatwa tempatan), sifar janji palsu atau *dark pattern*.
  3. **Hidup & Berterusan (*Pulse*):** Melambangkan nadi istiqamah harian serta sedekah jariah berpanjangan.
  4. **Inklusif & Moden (*Accessible*):** Mudah digunakan warga emas (`>= 44px` tap target, kontras tinggi) dan generasi muda (OLED minimalis).
- **Nada Bahasa (BM Rasmi Mesra):** Sopan, ringkas, jujur, tidak menghakimi (*"Teruskan dari Ayat 12"* bukan *"Anda tertinggal 3 hari!"*).

---

## 3. Sistem Logo & Markah Rasmi (`SVG-First`)

### A. Konsep Markah Disyorkan: **"Mushaf + Nadi 60"**
Gabungkan dua kekuatan daripada penemuan PC anda:
- **Simbol Buku Terbuka / Kubah Halus** (warisan `QuranPulseLogo.tsx` di `D:` & `icon.svg` di `C:`) — mewakili **Al-Quran & ilmu**.
- **Satu Garisan Nadi EKG Emas Minimalis (`stroke-width: 4.5–5`)** — mewakili **Pulse / Nadi 60** yang menjadi roh projek.
- **Titik Bintang / Nuqtah di Tengah Atas** — isyarat visual halus kepada titik huruf *Qaf* / *Nun* & cahaya petunjuk.

### B. 5 Varian Wajib Logo
| Varian | Nama Fail Disyorkan | Kegunaan |
|---|---|---|
| **1. Markah Utama (Full Color)** | `public/brand/qp-mark.svg` | *Splash screen*, halaman *About / Wakaf*, OpenGraph, profil sosial. |
| **2. Markah Ringkas (*Favicon / App Icon*)** | `public/brand/qp-icon.svg` (`32/64px`) | Tab pelayar (`16–32px`), header padat, *mini-player*. *(Kurangkan perincian halus supaya kekal jelas pada `16px`!)* |
| **3. Monokrom (Putih / Emas / Hitam)** | `public/brand/qp-mark-mono-light.svg`, `-dark.svg`, `-gold.svg` | *Watermark*, cetak resit, pakaian/merchandise, latar foto gelap/terang. |
| **4. *Lockup* Mendatar (Markah + Wordmark)** | `public/brand/qp-lockup-horizontal.svg` | Navbar desktop, header dokumen PDF, `WAQF.md`, kad pautan OpenGraph (`1200×630`). |
| **5. *Lockup* Menegak (Markah + Wordmark + Tagline)** | `public/brand/qp-lockup-stacked.svg` | *Splash screen*, poster dakwah, halaman log masuk, *onboarding*. |

### C. Zon Selamat (*Clear Space*) & Saiz Minimum
- **Clear Space:** Minimum **`1×` lebar garisan lengkung kubah** (`~20%` lebar ikon) di keliling logo — tiada teks/sempadan lain dibenarkan masuk.
- **Saiz Minimum:**
  - *Markah Ringkas*: `16×16 px` (favicon digital) / `8 mm` (cetak).
  - *Lockup Mendatar*: `120 px` lebar minimum.
- **Larangan Keras:** Jangan regang nisbah aspek, jangan tambah *drop shadow* neon cyan/ungu, jangan letak emas terang atas latar putih tanpa kontras gelap (`#0F766E` / `#92400E` untuk mod terang!).

### D. Spesifikasi Draf SVG Markah Utama (`120×120`, Siap Uji)
```xml
<svg viewBox="0 0 120 120" width="120" height="120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QuranPulse">
  <defs>
    <linearGradient id="qpGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3E5AB"/>
      <stop offset="55%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#A6821E"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="112" height="112" rx="28" fill="#000000" stroke="url(#qpGold)" stroke-width="2.5"/>
  <!-- Dua helaian mushaf terbuka minimalis -->
  <path d="M27 42 Q43 34 60 44 L60 85 Q43 76 27 82 Z" fill="none" stroke="#F4F4F5" stroke-opacity="0.22" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M93 42 Q77 34 60 44 L60 85 Q77 76 93 82 Z" fill="none" stroke="#F4F4F5" stroke-opacity="0.22" stroke-width="2.5" stroke-linejoin="round"/>
  <!-- Gelombang Nadi 60 -->
  <path d="M22 61 H41 L48 43 L57 79 L66 47 L72 61 H98" fill="none" stroke="url(#qpGold)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Nuqtah / Bintang petunjuk -->
  <circle cx="60" cy="25" r="3.5" fill="#F3E5AB"/>
</svg>
```

---

## 4. Fon Logo & Sistem Tipografi (Selesaikan 4-Fon Bercampur)

### A. Cadangan Pasangan Fon Rasmi (`next/font/google` — Percuma, Self-Hosted Otomatik)
| Peranan | Fon Disyorkan | Berat & *Tracking* | Sebab Pemilihan |
|---|---|---|---|
| **Wordmark Logo (`QuranPulse`)** | **`Outfit`** *(alternatif klasik: **`Cinzel`**)* | `700` Bold, `-0.02em` | Geometrik bulat moden yang serasi dengan lengkung mushaf & gelombang nadi; **`Quran`** putih `#F4F4F5` + **`Pulse`** emas `#D4AF37`. *(Buang `Poppins 900` di `SplashScreen.tsx`!)* |
| **Aksen Wordmark Arab (`نبض القرآن`)** | **`Reem Kufi`** *(atau **`Amiri`** untuk klasik)* | `600–700` | Moden, bersih, seimbang apabila diletakkan di bawah wordmark Latin. |
| **UI & Teks Badan** | **`Geist`** *(sudah aktif di `layout.tsx`)* | `400`, `500`, `600`, `700` | Sangat tajam untuk skrin OLED gelap, kecil & padat tanpa letih mata. |
| **Angka, Countdown Azan & Akaun** | **`Geist Mono`** *(sudah aktif di `layout.tsx`)* | `500–700`, `tabular-nums` | Angka waktu solat, tasbih, & nombor DuitNow tidak "melompat" apabila berubah. |
| **Teks Mushaf Al-Quran (Arab)** | **`Amiri`** *(sudah aktif)* / **`Amiri Quran`** (Uthmani) | `400` / `700`, `line-height: 2.1–2.4` | Piawai bacaan mushaf jelas, diakritik/harakat tidak bertindih. |

### B. Skala Tipografi UI
- **Display / Splash Title:** `32–36px` (`Outfit 700`, `line-height: 1.1`)
- **Heading Halaman (`h1`):** `22–24px` (`Geist 700`, `-0.02em`)
- **Heading Kad (`h2`/`h3`):** `14–16px` (`Geist 600`)
- **Teks Badan:** `13–14px` (`Geist 400`, `line-height: 1.55`)
- **Label / Lencana:** `10–11px` (`Geist 600`, `uppercase`, `letter-spacing: 0.06em`)
- **Ayat Al-Quran:** `24–34px` *(pengguna boleh laras A- / A+)*, `dir="rtl"`, `line-height: 2.2`

---

## 5. Palet Warna & Peta 5 Tema (Diselaraskan Dengan `globals.css`)

### A. Palet Teras Jenama (**Calm OLED — Default 2027**)
| Token | Kod Hex | Kegunaan | Kontras atas `#000000` |
|---|---|---|---|
| `--qp-bg-deep` | `#000000` | Latar kanvas utama (jimat bateri OLED) | — |
| `--qp-bg-medium` | `#0A0A0C` | Permukaan kad Bento-box | — |
| `--qp-bg-light` | `#141417` | Keadaan *hover*, butang sekunder, *input* | — |
| `--qp-border` | `rgba(255,255,255,0.10)` | Sempadan tajam `1px` | — |
| `--qp-gold` (Aksen Utama) | `#D4AF37` | Nadi, butang utama, penanda aktif, nama surah | **~9.7 : 1** ✅ AAA |
| `--qp-gold-soft` | `#F3E5AB` | Teks Arab sorotan, *glow* lembut, doa | **~16.2 : 1** ✅ AAA |
| `--qp-text` | `#F4F4F5` | Teks utama | **~19.1 : 1** ✅ AAA |
| `--qp-text-secondary` | `#A1A1AA` | Penerangan sekunder | **~8.1 : 1** ✅ AAA |
| `--qp-text-muted` | `#71717A` | Meta/nota kecil *(elak guna untuk teks penting)* | **~4.3 : 1** ⚠️ AA besar sahaja |

### B. Warna Semantik (Konsisten Merentas Semua 5 Tema)
- **Berjaya / Sah / Bacaan Tepat:** `#10B981` (Emerald 500)
- **Peringatan / Tajwid Ghunnah-Mad / Fallback:** `#F59E0B` (Amber 500)
- **Ralat / Bacaan Kurang Tepat:** `#F43F5E` (Rose 500)
- **Maklumat / Rujukan Luar:** `#38BDF8` (Sky 400 — terhad, **bukan** menggantikan emas pada Splash!)

### C. Peranan 5 Tema Sedia Ada (`globals.css`)
1. **`oled` (Default):** `#000000` + `#D4AF37` — identitas rasmi produk & bacaan malam.
2. **`raudhah` (Emerald):** `#021812` + `#10B981` + `#FBBF24` — penghormatan warna tradisional Raudhah & `icon.svg` lama.
3. **`parchment` (Light Mode):** `#FBF7EE` + `#B45309` + `#0F172A` — bacaan siang mesra mata (*high-contrast paper*).
4. **`navy` (Midnight):** `#060913` + `#3B82F6` + `#FBBF24` — pilihan malam alternatif.
5. **`sapphire`:** Tema pilihan premium tambahan.
*(Nota: `manifest.json` & `viewport.themeColor` kekal `#000000` agar selaras dengan default `oled`.)*

---

## 6. Spesifikasi Ikonografi, PWA & Aset Store (Selesaikan Duplikat `214 KB`)

### A. Ikon UI Dalaman
- **Pustaka Tunggal:** **`Lucide Icons`** sahaja (`stroke-width: 1.75`, `rounded` caps/joins).
- **Larangan Emoji di UI Profesional:** Elakkan emoji dalam navigasi, tajuk kad, & butang aksi (`WakafView`, `HomeTab`, dll.) — kekalkan SVG vektor tulen.
- **Saiz Standard:** `14px` (badge/inline), `16–18px` (butang/input), `20–22px` (navigasi bawah), `28–32px` (ikon kad utama).

### B. Matriks Fail Ikon Aplikasi Wajib (Dijana Daripada 1 Master SVG)
| Fail | Saiz Tepat | Syarat Khas |
|---|---|---|
| `public/favicon.svg` | `viewBox="0 0 32 32"` | Markah ringkas (tanpa perincian halus). |
| `public/favicon.ico` | Multi-res **`16×16, 32×32, 48×48`** | **Betulkan bug semasa** (jangan guna PNG 214 KB yang dinamakan `.ico`!). |
| `public/icons/icon-192x192.png` | `192×192` | `purpose: "any"`, sasaran saiz `< 15 KB`. |
| `public/icons/icon-512x512.png` | `512×512` | `purpose: "any"`, sasaran saiz `< 40 KB`. |
| `public/icons/icon-maskable-512x512.png` | `512×512` | **Latar `#000000` penuh + logo di dalam bulatan *safe zone* tengah 80% (~`340px`)** supaya tidak terpotong di Android. |
| `public/icons/apple-touch-icon.png` | `180×180` | **Tiada ketelusan (*opaque* `#000000`)** — iOS memaparkan bucu hitam/pelik jika transparan. |
| `public/og-image.png` | `1200×630` | Lockup mendatar + tagline BM + latar `#000000` & grid emas halus 4% untuk pratonton WhatsApp/FB/X. |
| `android/res/mipmap-*` | `48–192px` + adaptive foreground/background | Bila dibungkus APK Capacitor 6. |

---

## 7. Spesifikasi **Splash Screen v2** (Calm OLED, 100% Selaras)

**Pembaikan wajib pada [SplashScreen.tsx](file:///G:/PROJECT-8/QuranPulseBeta7/src/components/quranpulse/SplashScreen.tsx):**
1. **Warna:** Tukar semua **cyan/teal (`cyan-400`, `teal-500`, `rgba(8,145,178,*)`)** kepada **emas `#D4AF37` / `#F3E5AB` atas `#000000`** (`radial-gradient(circle at 50% 45%, #11100C 0%, #000000 72%)`).
2. **Logo:** Guna **`qp-mark.svg`** (`112×112`, tanpa `scale-150`!).
3. **Wordmark:** Tukar `Poppins 900` → **`Outfit 700`** — `QURAN` (`#F4F4F5`) + `PULSE` (`#D4AF37`) + subteks halus *`Nadi Al-Quran & Ibadah Harian`* (`#A1A1AA`, `12px`).
4. **Animasi Berperaturan (`prefers-reduced-motion`):**
   - **Durasi maksimum `1.4s–1.8s`** *(pendek & pantas supaya pengguna tidak menunggu semasa waktu solat!)*.
   - 1 denyutan lembut `qpGold` (*breathing ring* 1.0 → 1.15 → 1.0) — buang `rotateY: 90` 3D berlebihan & 3 orbit cyan besar.
   - Hormati `prefers-reduced-motion: reduce` (papar statik + *fade out* `0.3s`).
5. **Offline-Safe:** 100% CSS + inline SVG (tiada kebergantungan `hero-bg.mp4` 5.53 MiB).

---

## 8. Prinsip UI/UX (`Anti-AI Slop` & Mesra Semua Usia)

1. **Struktur Bento-Box Tajam:** Sudut kad `rounded-2xl` (`16px`), sempadan `1px` halus `rgba(255,255,255,0.08–0.10)`, *gap* `12–16px`, *padding* kad `16–20px`.
2. **Sasaran Sentuh (*Touch Targets*):** Minimum **`44×44 px`** (terutama butang `Prev/Next Ayat`, `Tasbih`, `Salin DuitNow`, tab bawah `Home/Quran/Ustaz AI/Ibadah/Iqra`).
3. **Hierarki Emas Berdisiplin (Peraturan 90-8-2):**
   - **90%** neutral gelap/permukaan (`#000000`, `#0A0A0C`, `#F4F4F5`, `#A1A1AA`).
   - **8%** sempadan & aksen halus (`rgba(255,255,255,0.08)`, `#D4AF37/15`).
   - **2%** emas solid `#D4AF37` **hanya** untuk CTA utama, *active state*, dan angka fokus penting.
4. **Mod Fokus Bacaan (*Distraction-Free*):** Sembunyikan navigasi & kad sampingan; aktifkan `useWakeLock(true)` + kawalan *lock-screen* `useMediaSession`.
5. **Mesra Warga Emas & Aksesibiliti (WCAG):**
   - Sediakan kawalan saiz teks Arab (`A-` / `A+`) & terjemahan jelas.
   - Label `aria-label` BM jelas pada semua butang ikon sahaja.
   - Elakkan meletakkan teks kelabu `#71717A` atas latar `#0A0A0C` untuk info kritikal (naikkan ke `#A1A1AA`).
6. **Ketelusan Wakaf & Privasi Dalam UI:**
   - Asingkan secara visual antara teras **Percuma Tanpa Iklan (Wakaf Manfaat Digital)** dengan kad **Infaq Operasi & Upah Kejuruteraan Halal** (`QR TNG`, `DuitNow`, `BombaStix`), lengkap lencana **`Lokal Sahaja`** untuk nota doa `localStorage`.
7. **Sokongan Safe Area Rentas Peranti:** Wajib `env(safe-area-inset-top)` (Dynamic Island / notch) dan `env(safe-area-inset-bottom)` (*home indicator*).

---

## 9. Pelan Pelaksanaan Pantas (Status Semasa: Dilaksanakan v2.0)

> **Status Semasa (`OBSERVED`):** Aset vektor master di `public/brand/` (`qp-mark.svg`, `qp-icon.svg`, `qp-lockup-horizontal.svg`, `qp-lockup-stacked.svg`, monokrom), pasangan fon `Outfit` + `Reem Kufi` di `src/app/layout.tsx`, komponen `BrandMark.tsx`, serta `SplashScreen.tsx` versi Calm OLED (`#000000` + `#D4AF37`, `useReducedMotion`) telah dilaksanakan dalam commit `523d70b` dan diselaraskan dengan Studio Poster Ayat dalam commit `e083dfe`.

1. **Sahkan 2 keputusan:**
   - Pilih **Konsep Markah** (`Konsep 2: OLED Nadi 60` disyorkan — atau gabung dengan helaian mushaf *teal* Konsep 1).
   - Pilih **Fon Wordmark** (`Outfit` disyorkan — atau `Cinzel` untuk rasa klasik).
2. **Jana semua aset fizikal dari 1 master SVG** (guna `sharp` yang sudah dipasang di `package.json`!):
   - `public/brand/qp-mark.svg`, `qp-icon.svg`, `qp-lockup-horizontal.svg`, `qp-lockup-stacked.svg`, monokrom.
   - `public/favicon.svg`, multi-size `public/favicon.ico`, `icon-192x192.png`, `icon-512x512.png`, `icon-maskable-512x512.png` (safe-zone 80%), `apple-touch-icon.png` (`180×180` opaque), & `public/og-image.png` (`1200×630`).
3. **Selaraskan kod UI:**
   - Kemas kini `src/app/layout.tsx` (tambah `Outfit` + `Reem_Kufi`, tukar `apple` icon ke `/icons/apple-touch-icon.png`, tambah `openGraph.images`).
   - Selaraskan `src/components/quranpulse/SplashScreen.tsx` (buang `Poppins 900` & cyan/teal → `#000000` + `#D4AF37` + `qp-mark.svg` + `prefers-reduced-motion`).
   - Simpan dokumen ini sebagai `G:\PROJECT-8\QuranPulseBeta7\BRAND_GUIDELINES.md`.
4. **Sahkan:** `bun test`, `tsc --noEmit`, `eslint . --quiet`, `next build`, dan pratonton visual Playwright (gelap + *parchment* + `390×844` mudah alih).

---

## 10. Piawaian Rasmi Watermark Poster QuranPulse (*Studio Poster Ayat & Doa Arwah*)

Setiap poster imej yang dijana melalui **Studio Poster Ayat** (`QuranTab`) dan **Studio Poster Doa Arwah** (`IbadahTab` → `TahlilView`) melalui enjin HTML5 Canvas 100% *client-side* (`src/lib/verse-poster-canvas.ts` + `src/components/quranpulse/VersePosterModal.tsx`) **wajib** membawa sistem watermark rasmi QuranPulse.

### A. Tujuan & Prinsip Etika Watermark
1. **Atribusi & Kebolehkesanan Sumber:** Memastikan setiap ayat Al-Quran atau doa arwah yang dikongsi ke WhatsApp, Instagram, TikTok, Facebook, atau Threads memaparkan rujukan surah/ayat yang jelas serta sumber aplikasi asal (`QuranPulse`).
2. **Hormat Teks Wahyu:** Watermark tidak boleh sekali-kali menindih, mengaburkan, atau memotong huruf/harakat ayat Al-Quran; ia diletakkan secara berdisiplin di zon bawah selamat (*safe zone*) dan sebagai emblem latar belakang berkelegapan sangat rendah.
3. **Sifar Pengumpulan Data:** Penjanaan PNG dan penanaman watermark berlaku 100% dalam pelayar pengguna tanpa memuat naik foto peribadi atau teks dedikasi ke mana-mana pelayan.

### B. Anatomi 2-Lapisan Watermark Rasmi (`src/lib/verse-poster-canvas.ts`)

| Lapisan | Lokasi & Dimensi | Spesifikasi Visual | Fallback Selamat |
|---|---|---|---|
| **1. Emblem Latar Halus** | Tengah kanvas (`52%` lebar kanvas) | `/brand/qp-mark.svg`, `opacity: 0.055` (tema terbina) / `0.06` (foto sendiri) | Lukisan vektor geometri 8-penjuru Rub el Hizb + garisan Nadi 60 (`drawFallbackBrandMark`) |
| **2. Bar Pil Watermark Bawah *(Wajib & Kekal)*** | Tengah bawah (`540 × 82 px`, jejari bucu `41 px`)<br>• `story`: `min(height - 155, contentBottom + 108)`<br>• `square` / `portrait`: `height - 86` | Latar gelap `rgba(0,0,0,0.52)` (atau `rgba(255,252,245,0.82)` untuk tema terang `Mushaf`), sempadan `1.5 px` warna aksen (`opacity: 0.45`) | Sentiasa dirender pada langkah ke-8 kanvas; tiada togol untuk menyembunyikannya |

**Kandungan Tepat di Dalam Bar Pil Watermark (`540 × 82 px`):**
1. **Markah Ikon:** `/brand/qp-mark.svg` bersaiz **`48 × 48 px`** (`inset` kiri `26 px`).
2. **Wordmark Latin:** **`QURAN`** (`#F4F4F5` pada gelap / `#18181B` pada terang) + **`PULSE`** (warna aksen tema, lalai `#D4AF37`) — fon **`Outfit 800`**, `24 px`.
3. **Aksen Wordmark Arab:** **`·  نبض القرآن`** — fon **`Reem Kufi 600`**, `20 px`, warna `mutedColor`.
4. **Baris Domain Rasmi:** **`quranpulse-wine.vercel.app`** (`DEFAULT_WATERMARK_DOMAIN`) — fon **`Geist Mono 500`**, `17 px`, warna `mutedColor`.

### C. Zon Selamat Mengikut 3 Nisbah Kanvas & 6 Tema
- **`9:16 Story` (`1080 × 1920 px`):** `topSafePx: 230`, `bottomSafePx: 290` (elak pertindihan UI kapsyen/butang WhatsApp Status, IG Story, dan TikTok).
- **`1:1 Feed` (`1080 × 1080 px`):** `topSafePx: 92`, `bottomSafePx: 148`.
- **`4:5 Portrait` (`1080 × 1350 px`):** `topSafePx: 112`, `bottomSafePx: 172`.
- **6 Tema Rasmi Poster:** `Calm OLED` (`obsidian-gold`), `Raudhah` (`raudhah-emerald`), `Kiswah` (`kaabah-kiswah`), `Mushaf` (`makkah-parchment`, mod terang), `Fajar` (`fajr-horizon`), dan `Nilam` (`royal-sapphire`).
- **Foto Sendiri:** Apabila pengguna memuat naik latar sendiri, enjin mengenakan *dark gradient scrim* automatik (`rgba(0,0,0,0.56)` → `0.46` → `0.68`) dan mengekalkan bar pil watermark gelap dengan aksen emas `#D4AF37` supaya kontras sentiasa mematuhi kebolehbacaan tinggi.

### D. Piawaian Kapsyen & Larangan Keras
- **Kapsyen Teks Kongsi (`buildPosterShareCaption`):** Setiap perkongsian Web Share API, WhatsApp (`wa.me`), atau Salin Teks mengakhiri mesej dengan baris kredit rasmi:
  `Dikongsi melalui QuranPulse (quranpulse-wine.vercel.app)`
- **Dedikasi Pilihan:** Terhad kepada maksimum **`72 aksara`** supaya kekal kemas di dalam kad tanpa menyentuh bar pil watermark.
- **Larangan Keras:**
  - Jangan buang, kaburkan, atau tutup bar pil watermark rasmi dalam keluaran aplikasi QuranPulse.
  - Jangan ganti fon wordmark bar pil dengan fon bukan rasmi selain pasangan `Outfit` + `Reem Kufi` + `Geist Mono`.
  - Jangan gunakan warna *cyan/teal* neon pada watermark tema lalai Calm OLED; kekalkan emas `#D4AF37` (atau warna aksen rasmi bagi 5 tema poster lain).
