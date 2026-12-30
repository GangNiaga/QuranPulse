# QuranPulse Beta 7 — Product Requirements Document (PRD)

> بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
>
> **Status Dokumen:** Semakan Kanonikal Semasa (Diselaraskan dengan Codebase Sebenar `QuranPulseBeta7`)
> **Tarikh Kemas Kini:** 30 Disember 2026
> **Versi Aplikasi (`package.json`):** `0.2.0` (Next.js `16.1.1`, React `19.0.0`, Tailwind CSS `4`, Capacitor `6.2.1`)
> **Prinsip Utama:** 100% Teras Percuma Tanpa Iklan · *Privacy-First* Simpanan Lokal · *Edge-First Cloud-Fallback* · Kepatuhan Konteks Malaysia (JAKIM) · Wakaf Manfaat Digital Telus

---

## 1. Visi Produk & Cadangan Nilai

**QuranPulse** dibina sebagai pendamping Al-Quran, Iqra, dan ibadah harian yang tenang (*Calm OLED*), beramanah, dan dioptimumkan khusus untuk umat Islam di Malaysia serta Nusantara — menggabungkan bacaan Al-Quran, pembelajaran Iqra 1–6, modul Tahlil & Doa Arwah, Studio Poster dakwah, waktu solat JAKIM, serta pembantu Ustaz AI berpandukan rujukan e-Fatwa dalam satu PWA *mobile-first* tanpa iklan.

> *"Dari Nadi 60 ke Nadi Al-Quran — setiap Muslim di Malaysia berhak mendapat teman Al-Quran & ibadah yang percuma, menghormati privasi, dan memahami bahasa, zon waktu solat, serta budaya ibadah setempat."*

### Empat Tonggak Produk (`OBSERVED` dalam `BRAND_GUIDELINES.md` & `WAQF.md`)
1. **Teras 100% Percuma Tanpa Iklan:** Tiada *paywall* untuk bacaan Al-Quran, Iqra, waktu solat, kiblat, tahlil, atau studio poster; tiada iklan mengganggu kekhusyukan.
2. **Privacy-First (Simpanan Lokal Dahulu):** Progres Iqra, penanda buku, senarai nama arwah tahlil, niat dedikasi wakaf, dan tetapan tema disimpan secara lokal (`localStorage` / Zustand) tanpa kewajipan log masuk dan tanpa penjejak komersial.
3. **Konteks Malaysia & Nusantara Tulen:** 52 zon JAKIM e-Solat, terjemahan Melayu (Abdullah Basmeih), Iqra 1–6, Tahlil & Doa Arwah berstruktur (Ringkas/Lengkap), serta rujukan e-Fatwa tempatan.
4. **Ketelusan Ilmiah & Wakaf Manfaat Digital:** Pemisahan jelas antara manfaat teras percuma (*Wakaf Manfaat Digital*) dan infaq operasi sukarela (Laluan A), serta bendera jujur (`isFallback`, penafian JAKIM) apabila data atau enjin luaran tidak tersedia.

---

## 2. Khalayak Sasaran

| Segmen | Julat Umur | Keperluan Utama | Modul Teras QuranPulse |
|---|---|---|---|
| **Pelajar & Kanak-Kanak (KAFA/Sekolah)** | 7–18 | Belajar huruf hijaiyah, Iqra 1–6, asas tajwid & makhraj, latihan menyeronokkan | Iqra Digital 1–6, Makhraj Diagram, Latihan Interaktif, Gamifikasi XP |
| **Dewasa Bekerjaya (Bandar/Subbandar)** | 19–45 | Waktu solat tepat mengikut zon JAKIM, bacaan pantas tanpa iklan, kongsi ayat ke WhatsApp | Al-Quran Reader, Waktu Solat 52 Zon + Kiblat, Studio Poster 1080p |
| **Ibu Bapa & Keluarga** | 30–55 | Bacaan tahlil & doa arwah di rumah, bimbing anak mengaji, dedikasi amal jariah | Modul Tahlil & Doa Arwah, Iqra 1–6, Wakaf & Dedikasi |
| **Warga Emas** | 55+ | Fon boleh dibesarkan, kontras tinggi (*Calm OLED* / tema mesra mata), navigasi tanpa pertindihan (`>= 44px` tap target) | AppShell Mobile-First, Tahlil Ringkas/Lengkap (Arab + Rumi), Audio Qari |
| **Mualaf & Pemula** | 18–60 | Asas huruf bersambung, Rumi pada doa/tahlil, soal-jawab asas hukum bersumber | Iqra 1–6, Tahlil + Rumi, Ustaz AI berpandukan e-Fatwa RAG |

---

## 3. Penyataan Masalah & Penyelesaian Semasa

| Masalah Pengguna Malaysia | Realiti Pasaran Semasa | Pendekatan QuranPulse (`OBSERVED`) |
|---|---|---|
| Iklan pop-up & *paywall* agresif mengganggu ibadah | Aplikasi popular memaparkan iklan pada tier percuma atau mengunci ciri teras di sebalik langganan bulanan | Teras 100% percuma tanpa iklan; model sokongan sukarela Laluan A yang telus |
| Kebimbangan privasi lokasi & data pengguna | Sejarah kontroversi perkongsian data pihak ketiga dalam aplikasi gaya hidup Muslim global | *Privacy-First*: simpanan lokal dahulu, tiada paksaan akaun untuk fungsi harian |
| Aplikasi antarabangsa tidak memahami budaya ibadah Malaysia | Tiada Iqra 1–6, tiada Tahlil & Doa Arwah berstruktur, zon solat JAKIM tidak lengkap | 52 zon JAKIM, Iqra 1–6, Tahlil 13 langkah + nama arwah & ganti nama Arab dinamik |
| Kongsi ayat/doa arwah ke WhatsApp kelihatan tidak kemas | Pengguna terpaksa salin teks mentah atau guna aplikasi reka bentuk luar | Studio Poster Canvas PNG 1080p (Story 9:16, Feed 1:1, Portrait 4:5) berwatermark rasmi **QURANPULSE** |
| Chatbot AI umum memberi jawapan hukum tanpa konteks tempatan | Model generik tidak memetik fatwa Malaysia dan berisiko menyamar sebagai autoriti rasmi | Ustaz AI dengan RAG tempatan (`fatwa-db.json`), 3 tahap kedalaman jawapan, sitasi berstruktur & penafian JAKIM |

---

## 4. Spesifikasi Ciri Teras (`OBSERVED` vs Had Semasa)

> [!NOTE]
> Setiap status di bawah disemak terus terhadap fail sumber dalam `G:\PROJECT-8\QuranPulseBeta7\src\` pada 30 Disember 2026.

### 4.0 Ekosistem Google AI Edge (Fasa 1–3: *Edge-First Cloud-Fallback*)
- **Prinsip:** Semua modul AI Edge mengutamakan pemprosesan tempatan (*on-device*) di pelayar (OPFS / Cache API) atau Android (`filesDir/ai-edge-models` melalui `LiteRtLmPlugin.java`), dan hanya jatuh balik ke awan apabila peranti/kunci tidak tersedia dengan penanda jujur.
- **Status Weights On-Device (Jujur Opt-In):** Fail model `.litertlm` / `.tflite` **tidak** dibundel secara paksa dalam APK/PWA; muat turun adalah **100% opt-in** melalui `NEXT_PUBLIC_EDGE_MODEL_BASE_URL` dan boleh dipadam oleh pengguna pada bila-bila masa.
- **Ciri Fasa 1–3 (`src/lib/ai-edge/*`):** Quick Actions pantas, Semantic Search Al-Quran/Doa lokal, Decision Guard, Tadabbur Foresight, kamus peribadi Eloquent, serta pratonton imej Mushaf tempatan (tidak pernah dimuat naik ke pelayan luar).

### 4.1 Pembaca Al-Quran & Hafazan (`src/components/quranpulse/tabs/QuranTab.tsx`, `src/lib/quran-service.ts`, `src/lib/srs-engine.ts`)
- **Terlaksana (`OBSERVED`):**
  - 114 surah lengkap dengan teks Arab Uthmani, terjemahan Bahasa Melayu (Abdullah Basmeih) dan Bahasa Inggeris.
  - Paparan Surah, Juz (30 Juz), carian ayat, penanda buku lokal, penjejak Khatam, pelarasan saiz fon, dan mod bacaan mesra OLED.
  - Main balik audio penstriman qari (CDN `cdn.islamic.network`), kawalan kelajuan (`0.5x–2.0x`), dan mod ulangan.
  - Panel ulang kaji hafazan berasaskan enjin SRS (`srs-engine.ts`), analitik hafazan (`HafazanAnalytics.tsx`), perancang perjalanan (`JourneyPlanner.tsx`), serta carian suara (`QuranVoiceSearch.tsx`).
  - Integrasi terus butang **Poster Ayat** dari paparan ayat (`QuranVerseView.tsx`) ke `VersePosterModal.tsx`.
  - Modul semakan bacaan (`TajweedAnalyzerUI.tsx`, `RealTimeMistakeDetector.tsx`) melalui endpoint `/api/asr`.
- **Had Semasa (`OBSERVED` — Dirancang dalam `ROADMAP.md`):**
  - Audio qari bergantung kepada penstriman dalam talian; belum ada **Download Manager audio mushaf offline penuh per qari**.
  - Semakan bacaan `/api/asr` bergantung kepada kunci API luar (Groq Whisper) serta perbandingan teks Arab ternormal (Levenshtein), bukan enjin fonemik tajwid *on-device* masa-nyata tanpa API luar.
  - Teks mushaf masih bersumberkan API pihak ketiga (`api.alquran.cloud`), belum menggunakan paparan mushaf halaman-demi-halaman berlesen rasmi Akta 326 JAKIM.

### 4.2 Iqra Digital 1–6 Malaysia (`src/components/quranpulse/tabs/IqraTab.tsx`, `src/components/quranpulse/tabs/iqra/`)
- **Terlaksana (`OBSERVED`):**
  - Struktur 6 buku Iqra lengkap (Iqra 1 hingga Iqra 6) dengan navigator buku & halaman (`IqraBookNavigator.tsx`) dan penjejak kemajuan lokal (`useIqraProgress.ts`, `IqraProgressTracker.tsx`).
  - Komponen pedagogi khas: huruf bersambung (`IqraConnectedForms.tsx`), rajah Makhraj (`IqraMakhrajDiagram.tsx`), latihan khusus **Ikhfa/Iqlab** (`IqraIkhfaIqlabPractice.tsx`) & **Lam Jalalah** (`IqraLamJalalahPractice.tsx`).
  - Mod pembelajaran berbilang: Belajar (`IqraBelajarView.tsx`), Latihan/Kuiz (`IqraLatihanView.tsx`), dan Genius (`IqraGeniusView.tsx`), disokong sistem XP.
- **Had Semasa & Nota Pematuhan IP (`WAQF.md`):**
  - Fail PDF dalam `public/books/` memerlukan pengesahan lesen penerbit sebelum edaran awam/komersial terbuka.
  - Latihan menulis huruf dengan *stylus/canvas* dan penilaian fonetik *on-device* masih dalam perancangan.

### 4.3 Ibadah (11 Modul), JAKIM e-Solat 52 Zon, Koleksi Doa & Kiblat (`src/components/quranpulse/tabs/IbadahTab.tsx`, `src/lib/jakim-service.ts`)
- **Terlaksana (`OBSERVED`):**
  - **11 Modul Ibadah** bersepadu dalam tab Ibadah termasuk Waktu Solat, Kiblat, Koleksi Doa, Tasbih, Kalendar Hijriah, Hadis Harian, e-Khutbah, Penjejak Ibadah, Tahlil & Doa Arwah, Semakan Halal, dan Wakaf Manfaat Digital.
  - **Koleksi Doa 2-Column Grid:** Susun atur grid 2 lajur *mobile-first* dengan penapis kategori `Harian | Situasi | Perasaan` + `Kegemaran` (disimpan secara lokal).
  - **Waktu Solat JAKIM 52 Zon** merangkumi seluruh negeri di Malaysia melalui `api.waktusolat.app` v2 dengan penanda jujur `isFallback` & `source`, undur masa (*countdown*) solat seterusnya, dan `AzanNotifier.tsx`.
  - **Kompas Kiblat** (`QiblaView.tsx`, `useQibla.ts`, `qibla-utils.ts`) dengan pengiraan trigonometri sfera (diuji dalam `tests/qibla.test.ts`).
  - **Tasbih Digital** (`TasbihView.tsx`, `useTasbih.ts`), **Kalendar Hijriah** (`KalendarView.tsx`), **Hadis Harian** (`HadithView.tsx`), **e-Khutbah** (`KhutbahView.tsx`), **Penjejak Ibadah** (`TrackerView.tsx`, `IbadahTracker.tsx`), serta API semakan Halal (`/api/jakim/halal`).
- **Had Semasa:**
  - Notifikasi azan latar belakang secara konsisten ketika aplikasi ditutup dan widget skrin utama memerlukan pakej natif Android/iOS melalui Capacitor (limitasi pelayar PWA).

### 4.4 Modul Tahlil & Doa Arwah (`src/lib/tahlil-data.ts`, `src/components/quranpulse/tabs/ibadah/TahlilView.tsx`)
- **Terlaksana (`OBSERVED` — Commit `e083dfe`, diuji dalam `tests/tahlil-data.test.ts`):**
  - 13 langkah susunan Tahlil Malaysia dengan 2 mod pilihan: **Ringkas** (cth. zikir tahlil 10×) dan **Lengkap** (cth. zikir tahlil 33× + Hasbunallah & Hauqalah).
  - Pengurusan **senarai nama arwah** tersuai (disimpan secara lokal di peranti pengguna).
  - **Ganti nama Arab dinamik** automatik dalam Doa Arwah (Arab, Rumi & Terjemahan BM):
    - Lelaki: `لَهُ / وَارْحَمْهُ` (Allahyarham)
    - Perempuan: `لَهَا / وَارْحَمْهَا` (Allahyarhamah)
    - Jamak: `لَهُمْ / وَارْحَمْهُمْ` (Ibu bapa, keluarga & muslimin)
  - Pembilang ulangan interaktif per langkah serta butang satu klik untuk menjana **Poster Doa Arwah** terus ke Studio Poster (`buildArwahPosterPayload`).
- **Had Semasa:**
  - Bacaan masih bersifat individu/setempat pada satu peranti; **majlis tahlil & khatam keluarga berkumpulan** secara langsung dirancang pada fasa seterusnya (`ROADMAP.md`).

### 4.5 Studio Poster Ayat & Doa Arwah (`src/components/quranpulse/VersePosterModal.tsx`, `src/lib/verse-poster-canvas.ts`)
- **Terlaksana (`OBSERVED` — Commit `e083dfe`, diuji dalam `tests/verse-poster.test.ts`):**
  - Enjin lukisan HTML5 Canvas sisi klien menjana fail **PNG 1080p** tanpa menghantar teks/foto pengguna ke pelayan luar (*Privacy-First*).
  - **3 nisbah aspek sedia media sosial:**
    - `9:16 Story` (`1080×1920`) — WhatsApp Status, IG Story, TikTok (dengan *safe-zone* atas/bawah).
    - `1:1 Feed` (`1080×1080`) — WhatsApp Chat, Instagram, Facebook.
    - `4:5 Portrait` (`1080×1350`) — IG Feed, Threads, X.
  - **6 tema visual berbilang estetika:** *Calm OLED*, *Raudhah*, *Kaabah Kiswah*, *Makkah Parchment*, *Fajr Horizon*, dan *Royal Sapphire*, selain sokongan muat naik gambar latar peribadi.
  - Pilihan paparan terjemahan BM/EN, skala fon (`sm`/`md`/`lg`), baris dedikasi peribadi, dan **watermark rasmi QURANPULSE** untuk konsistensi jenama serta perkongsian terus ke WhatsApp/Sosial (Web Share API + muat turun PNG).

### 4.6 Ustaz AI Berpandukan e-Fatwa RAG (`src/app/api/ustaz-ai/route.ts`, `src/lib/fatwa-db.json`)
- **Terlaksana (`OBSERVED`):**
  - RAG ringan terhadap pangkalan rujukan tempatan (`src/lib/fatwa-db.json`, 12 entri JAKIM/Pejabat Mufti/artikel ilmiah) yang hanya memulangkan sitasi apabila benar-benar sepadan dengan soalan pengguna.
  - **3 tahap kedalaman jawapan:** `ringkas`, `konteks`, dan `mendalam`.
  - Penafian wajib bahawa jawapan AI bukan fatwa rasmi JAKIM/Mufti, beserta lencana sitasi berstruktur.
  - Kawalan *rate limiting* (`/api/ustaz-ai`, 15 permintaan/minit).
  - Pengendalian jujur apabila kunci API pelayan (`OPENAI_API_KEY` / `GROQ_API_KEY`) belum dikonfigurasi — memulangkan rujukan tempatan sepadan tanpa rekaan jawapan palsu.
- **Had Semasa:**
  - Korpus e-Fatwa tempatan masih bersaiz permulaan (12 entri); memerlukan peluasan terkurasi dan indeks semantik sebelum boleh meliputi ratusan isu fiqh harian.

### 4.7 Wakaf Manfaat Digital & Dedikasi Telus (`src/components/quranpulse/tabs/ibadah/WakafView.tsx`, `WAQF.md`)
- **Terlaksana (`OBSERVED` — Commit `2aa57fe`, diuji dalam `tests/wakaf-fatwa.test.ts`):**
  - Paparan ikrar **Wakaf Manfaat Digital** beserta 6+ rujukan Al-Quran, Hadis Sahih, Athar Ulama & takrif Mazhab Syafi'i.
  - Pemisahan telus antara manfaat digital percuma dengan saluran **Infaq Operasi sukarela (Laluan A)** — tidak mengelirukan pengguna dengan label *"Wakaf Tunai"* tidak berdaftar, sambil menyertakan pautan rasmi **MAIDAM** dan **Yayasan Waqaf Malaysia (GoWakaf)**.
  - Rekod niat & dedikasi peribadi (*Diri Sendiri, Arwah Bapa, Arwah Ibu, Keluarga & Muslimin*) disimpan secara lokal di peranti (`qp-wakaf-intentions`).

### 4.8 Identiti Jenama v2.0, Dual-Theme (Calm OLED & Raudhah) & Calm 1-Screen (`BRAND_GUIDELINES.md`, Commits `523d70b` & `1ae3499`)
- **Terlaksana (`OBSERVED`):**
  - **Dual-Theme Rasmi:** Sokongan tema **Calm OLED** (`oled` — `#000000` / `#D4AF37`) dan **Raudhah** (`raudhah` — hijau zamrud tenang & kontras seimbang) dengan reka bentuk **Calm 1-Screen** untuk bacaan tanpa gangguan.
  - Sistem identiti bersatu **Brand Guidelines v2.0 (Nadi 60)**: markah vektor SVG (`public/brand/`), favicon `.ico`/`.svg`, ikon PWA 192/512/maskable, `apple-touch-icon.png`, dan skrin pembuka **Calm OLED SplashScreen**.
  - Tipografi rasmi: `Outfit` + `Reem Kufi` (wordmark), `Geist` + `Geist Mono` (UI & angka *tabular*), `Amiri` (teks Arab).
  - Rangka kerja antaramuka *zero-overlap* (`AppShell.tsx`) dan pembaikan keserasian fon Turbopack untuk skrin mudah alih kecil (`360×800`, `390×844`).

---

## 5. Penempatan Kompetitif Ringkas (Rujuk `docs/COMPETITIVE-ANALYSIS.md`)

QuranPulse tidak bersaing untuk menjadi "klon" mana-mana satu pesaing global; ia mengisi jurang khusus **pendamping Al-Quran + Iqra + Tahlil + Ibadah Malaysia yang 100% percuma tanpa iklan dan menghormati privasi**.

| Pesaing | Kekuatan Teras Mereka | Kelemahan / Kekangan Mereka | Kedudukan & Beza QuranPulse (`OBSERVED`) |
|---|---|---|---|
| **Quran.com** | Standard emas teks, multi-terjemahan, pelbagai kitab tafsir, non-profit, ad-free, sumber terbuka Next.js | Tiada Iqra 1–6, tiada waktu solat JAKIM/Kiblat, tiada Tahlil/Doa Arwah, tiada Studio Poster, tiada Ustaz AI | QuranPulse melengkapkan pengalaman harian Malaysia (Iqra, JAKIM 52 zon, Tahlil, Poster 1080p, Ustaz AI), namun perlu merapatkan jurang kedalaman tafsir & mod offline |
| **Tarteel AI** | Peneraju dunia AI *memorization*, pengesanan kesilapan suara masa-nyata & carian suara matang | Langganan berbayar (~$9.99–$12.99/bln); tiada Iqra, waktu solat, Tahlil atau fokus Malaysia | QuranPulse percuma tanpa langganan dan merangkumi ekosistem ibadah Malaysia; namun enjin AI bacaan QP masih bergantung API luar & teks ternormal (jurang utama fasa seterusnya) |
| **Muslim Pro** | Super-app global sangat lengkap (azan natif, pencari masjid/halal, Qalbox, widget, pangkalan pengguna besar) | Iklan agresif pada tier percuma, sejarah kebimbangan privasi data lokasi, antara muka semakin sarat | QuranPulse menawarkan ketenangan *Calm OLED*, sifar iklan, dan *Privacy-First* lokal; tetapi belum mempunyai pakej natif App Store/Play Store penuh & notifikasi azan latar belakang |
| **TheNoor** | Super-app gaya hidup Muslim serantau Malaysia/SEA dengan UI moden, tema Paper, Khatam planner & ekosistem gaya hidup | Ciri lanjutan diikat pada tier Pro/komersial; fokus luas ke gaya hidup berbanding pedagogi Iqra & Tahlil khusus | QuranPulse mengekalkan teras 100% percuma tanpa iklan, mempunyai Iqra 1–6 + Tahlil Doa Arwah + Studio Poster 1080p + Wakaf telus |
| **QalbyApp** | Fokus tabiat rohani harian, E-Journal refleksi, keluarga, dan pendirian kuat *Privacy-First* (proses lokal) | Tidak memfokuskan Iqra 1–6 Malaysia, Ustaz AI e-Fatwa, atau Studio Poster Doa Arwah | Berkongsi falsafah *Privacy-First* lokal; QuranPulse menonjol pada pedagogi Iqra 1–6, Tahlil, Poster 1080p & integrasi JAKIM 52 zon |
| **Quranly** | Pembentukan tabiat (*habit-building*) bacaan harian, konsistensi & gamifikasi berfokus | Skop sempit kepada tabiat bacaan; tiada Iqra, waktu solat JAKIM, Tahlil atau pembantu AI | QuranPulse turut mempunyai XP, streak & cabaran harian di samping ekosistem lengkap Malaysia; boleh memperkemas gelung tabiat & cabaran keluarga |

> Lihat analisis perbandingan ciri penuh dan jujur dalam [docs/COMPETITIVE-ANALYSIS.md](docs/COMPETITIVE-ANALYSIS.md).

---

## 6. Keperluan Bukan Fungsian (NFR) & Kualiti

### 6.1 Prestasi & PWA
- **Sasaran UX Mudah Alih:** 0 *layout overlap* dan 0 *horizontal overflow* pada viewport `360×800` dan `390×844`.
- **Service Worker (`public/sw.js` v1.2.0):** Precache aset asas dan *Network-First* untuk API bacaan awam (`/api/quran/`, `/api/jakim/`, `/iqra_json/`). Tidak sekali-kali men-cache endpoint auth, AI, ASR, TTS, atau respons `isFallback: true`.
- **Ketelusan Data Fallback:** Sebarang fallback luaran mesti ditandakan secara eksplisit (`isFallback: true`) agar pengguna tahu status data semasa.

### 6.2 Privasi & Keselamatan
- **Tiada Rahsia Di Sisi Klien:** Kunci LLM/ASR/TTS dan Supabase *service key* hanya dibaca pada laluan pelayan (`src/app/api/*`).
- **Kawalan Kadar & Validasi:** Had permintaan (`rate-limit.ts`), had saiz audio ASR (maks 3.5 MiB multipart agar selamat di bawah had Vercel 4.5 MB), dan pengesahan input ketat pada semua API.
- **Penyelarasan Awan Secara Pilihan (*Opt-In*):** Storan lokal kekal sebagai lalai; integrasi Supabase Auth/Sync tidak boleh menghalang pengguna tanpa akaun daripada menggunakan ciri teras.

### 6.3 Kebolehcapaian (*Accessibility*)
- Kontras teks mematuhi WCAG AA/AAA pada tema default **Calm OLED** (`#F4F4F5` & `#D4AF37` atas `#000000`).
- Sasaran sentuhan minimum `44×44px` untuk keselesaan warga emas dan pengguna telefon satu tangan.
- Sokongan `dir="rtl"` yang bersih untuk teks Al-Quran, Iqra, dan Doa Arwah.

---

## 7. Pengesahan & Liputan Ujian Semasa (`OBSERVED`)

Repositori mengandungi **40 fail ujian unit (`252` ujian)** melalui `bun test` (rujuk [docs/TESTING-AND-QA.md](docs/TESTING-AND-QA.md) untuk perincian penuh & 4-gate `agy-verify.cmd`):
- `tests/tahlil-data.test.ts` — logik 13 langkah Tahlil, mod Ringkas/Lengkap, ganti nama Arab dinamik & payload poster.
- `tests/verse-poster.test.ts` — konfigurasi nisbah aspek 1080p, tema & struktur poster.
- `tests/wakaf-fatwa.test.ts` — ketelusan wakaf & pemadanan `fatwa-db.json`.
- `tests/qibla.test.ts` — ketepatan pengiraan arah kiblat.
- `tests/srs-engine.test.ts` — algoritma ulang kaji berjarak SM-2.
- `tests/recitation.test.ts`, `tests/asr-multipart.test.ts`, `tests/media-recorder-utils.test.ts` — pemprosesan audio & normalisasi bacaan.
- `tests/rate-limit.test.ts` — had kadar permintaan API.

---

## 8. Jurang Utama & Arah Hala Tuju (Ringkasan `ROADMAP.md`)

Lima jurang terbesar berbanding pesaing matang yang menjadi keutamaan pembangunan seterusnya:
1. **Audio Mushaf Offline Penuh Per Qari** (Download Manager, pengurusan storan per surah/juz, main balik 100% luar talian).
2. **Pengecaman Bacaan Tajwid Masa-Nyata Tanpa Kunci API Luar** (model *on-device* / WASM / fonemik tanpa kebergantungan kos API pihak ketiga).
3. **Pakej Natif App Store & Google Play via Capacitor** (notifikasi azan latar belakang sebenar, widget skrin utama, storan fail natif).
4. **Penyelarasan Akaun Awan (Supabase) Pilihan Pengguna (*Opt-In*)** (sandaran & sinkronisasi merentas peranti untuk penanda buku, progres Iqra, hafazan SRS, senarai arwah).
5. **Majlis Khatam & Tahlil Keluarga Berkumpulan** (bilik keluarga jemputan pantas, agihan juzuk khatam & bacaan tahlil bersama).

> Rujuk pelan berfasa terperinci dalam [ROADMAP.md](ROADMAP.md) dan sejarah keluaran berasaskan commit sebenar dalam [CHANGELOG.md](CHANGELOG.md).
