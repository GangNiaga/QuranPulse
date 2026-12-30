# QuranPulse — Product & Engineering Roadmap

> **Tarikh Kemas Kini:** 30 Disember 2026
> **Garis Dasar Semasa (`OBSERVED`):** Commit `d68d976` + kemas kini A/B (Next.js 16 · React 19 · Capacitor 6 Android SDK 35 · `40` fail ujian / `252` ujian lulus)
> **Dokumen Berkaitan:** [PRD.md](PRD.md) · [docs/COMPETITIVE-ANALYSIS.md](docs/COMPETITIVE-ANALYSIS.md) · [CHANGELOG.md](CHANGELOG.md) · [WAQF.md](WAQF.md)

---

## Prinsip Hala Tuju

1. **Teras Kekal 100% Percuma & Tanpa Iklan:** Setiap peningkatan fasa baharu tidak boleh memperkenalkan iklan atau meletakkan fungsi asas Al-Quran, Iqra, Solat JAKIM, atau Tahlil di belakang *paywall*.
2. **Privacy-First Tanpa Kompromi:** Storan lokal sentiasa menjadi mod lalai. Semua ciri awan (seperti sync Supabase) mestilah **pilihan pengguna (*opt-in*)** dengan kawalan eksport dan padam data.
3. **Tutup 5 Jurang Sebenar Berbanding Pesaing:** Keutamaan kejuruteraan disusun mengikut impak harian pengguna Malaysia berdasarkan audit jujur dalam [docs/COMPETITIVE-ANALYSIS.md](docs/COMPETITIVE-ANALYSIS.md).

---

## Garis Dasar Terlaksana (`OBSERVED` — Selesai Sehingga 30 Disember 2026)

| Kawasan | Status | Ringkasan Terbukti Dalam Codebase |
|---|---|---|
| **Identiti & Shell Mobile-First** | ✅ Selesai | Dwi-Tema **Raudhah V2027 (Light) + Calm OLED (Dark) + Auto-Solat MYT**, Floating 3D WebP Dock, `HomeTab` modular (`HomePrayerHero` `aria-live="off"`, `HomeQuickCards`, `HomeDailyInspiration`), `AsyncStateView`, `.qp-elderly`, `Ctrl+K` di `AppShell` (`/` di `QuranTab`) |
| **Al-Quran & Audio Offline** | ✅ Selesai | 114 surah (Uthmani + BM Basmeih, 604 halaman Mushaf, 0 Rumi), duplikat Bismillah dibersihkan (112 surah), `QuranAudioBar` terapung `fixed`, jarak *word highlight* dibaiki, SWR `sw.js v1.4.0` untuk `/quran/*.json`, `OfflineAudioManager` |
| **Koleksi Doa & `IBADAH_MODULES`** | ✅ Selesai | Registri bersatu `11` modul termasuk **Koleksi Doa Grid 2-Lajur** (`Harian \| Situasi \| Perasaan` + `Kegemaran`, `20` kategori / `44` doa sahih) dengan vektor editorial `DuaCardArtwork` |
| **Google AI Edge (Fasa 1–3)** | ✅ Kod Teras Siap | `16` modul di `src/lib/ai-edge/`, `QuickActionsBar`, `semantic-search.ts`, `decision-guard.ts`, `AiEdgeSettingsView` (WebGPU/WebNN/RAM, 4 model **opt-in / luaran**, tidak dibundel dalam APK/JS), `UstazAIChat` fallback RAG offline, `TadabburForesightCard`, `ShazamQuranCard`, `MushafScannerModal`, `EloquentDictatePanel`, & `LiteRtLmPlugin.java` |
| **Keselamatan & Pematuhan** | ✅ Selesai | CSP ketat (`https://api.aladhan.com`), sanitasi ralat `/api/supabase/*` & `/api/ustaz-ai`, 0 Rumi (KDN Akta 326), 0 `AD_ID`, 0 domain terlarang, `40` fail ujian (`252` lulus). **Penyerahan KDN/JAKIM/Google Play menunggu kelulusan pengguna.** |
| **Iqra Digital 1–6 Malaysia** | ✅ Asas Siap | 6 buku Iqra, rajah Makhraj, huruf bersambung, latihan Ikhfa/Iqlab & Lam Jalalah, progres tempatan, gamifikasi XP |
| **JAKIM e-Solat & Kiblat** | ✅ Selesai | Zon rasmi Malaysia (`jakim-service.ts`) dengan penanda jujur `isFallback`, kompas kiblat sfera, Tasbih, Hijriah, Hadis, e-Khutbah |
| **Modul Tahlil & Studio Poster** | ✅ Selesai | 13 langkah Tahlil Malaysia, ganti nama Arab dinamik (`لَهُ / لَهَا / لَهُمْ`), Canvas PNG 1080p sisi klien dengan watermark rasmi **QURANPULSE** |
| **Wakaf & Dedikasi Telus** | ✅ Selesai | Piagam `WAQF.md` + `WakafView.tsx` (Wakaf Manfaat Digital vs Infaq Operasi Laluan A, pautan rasmi MAIDAM/YWM) |

---

## Fasa 1 — Audio Mushaf Offline Penuh Per Qari & Teks Luar Talian (Keutamaan: P0)

**Jurang Ditutup:** Jurang `G1` berbanding **Quran.com**, **Muslim Pro**, dan **TheNoor**.
**Keadaan Semasa (`OBSERVED`):** `public/sw.js` hanya melakukan precache aset asas & cache semasa main; audio qari masih bergantung pada penstriman CDN.

### Skop Kerja
- **Pengurus Muat Turun Audio (*Audio Download Manager*):**
  - Pilih qari dan muat turun mengikut **Surah**, **Juzuk (1–30)**, atau **Mushaf Penuh** dengan penunjuk progres, jeda/sambung (*pause/resume*), dan padam pilihan untuk jimat storan.
  - Simpan fail audio secara kekal menggunakan **Cache Storage / IndexedDB** (PWA) dan **Capacitor Filesystem** (binaan natif).
- **Pek Teks 114 Surah Offline Penuh:**
  - Bundel atau muat turun sekali teks Arab Uthmani + terjemahan BM (Basmeih) + EN ke IndexedDB supaya bacaan, carian surah, dan penanda buku berfungsi 100% dalam *Airplane Mode*.
- **Telemetri Storan Mesra Pengguna:**
  - Paparan ruang digunakan (MB), anggaran saiz per qari, dan butang "Kosongkan Cache Audio" tanpa menyentuh penanda buku atau progres Iqra.

### Kriteria Penerimaan (*Acceptance Criteria*)
- [ ] Pengguna boleh memuat turun sekurang-kurangnya 1 juzuk penuh dan memainkannya tanpa sambungan internet (*Airplane Mode*).
- [ ] Kesemua 114 surah teks Arab + BM boleh dibuka serta dicari sepenuhnya tanpa internet.
- [ ] Ujian automatik mengesahkan kuota storan, pemadaman bersih, dan tiada ralat rangkaian tidak ditangani ketika offline.

---

## Fasa 2 — Pakej Natif App Store & Google Play via Capacitor (Keutamaan: P0)

**Jurang Ditutup:** Jurang `G3` berbanding **Muslim Pro**, **TheNoor**, **QalbyApp**, dan **Tarteel AI**.
**Keadaan Semasa (`OBSERVED`):** `@capacitor/core`, `@capacitor/android`, `@capacitor/ios` (`6.2.1`) serta scaffold `android/` dan skrip `build:mobile` sudah wujud, namun aplikasi belum dibungkus untuk penerbitan kedai aplikasi dan notifikasi azan latar belakang natif belum dibina.

### Skop Kerja
- **Notifikasi Azan Latar Belakang Natif:**
  - Jadualkan notifikasi tempatan (`@capacitor/local-notifications`) berdasarkan jadual bulanan 52 zon JAKIM supaya azan berbunyi tepat walaupun aplikasi ditutup atau peranti dalam mod *Doze* Android.
  - Pilihan nada azan / bunyi lembut / senyap mengikut waktu solat.
- **Kesiapan Binaan Android (AAB/APK) & iOS (IPA):**
  - Konfigurasi ikon adaptif, *splash screen* Calm OLED (`#000000`), keizinan minimum (*least-privilege permissions*: lokasi hanya bila diminta untuk zon/kiblat, mikrofon hanya bila merakam bacaan).
  - Pembaikan *deep-linking* dan perkongsian terus fail PNG 1080p Studio Poster ke WhatsApp melalui *native share sheet*.
- **Widget Skrin Utama (Fasa 2B):**
  - Widget waktu solat seterusnya (zon JAKIM) & ayat/zikir ringkas untuk Android dan iOS.
- **Audit Pematuhan Kedai Aplikasi & Harta Intelek:**
  - Selesaikan semakan lesen penerbit bagi fail PDF dalam `public/books/` (seperti direkodkan dalam `WAQF.md`) atau gantikan sepenuhnya dengan kandungan interaktif berlesen sah sebelum penerbitan awam ke Google Play & App Store.

### Kriteria Penerimaan (*Acceptance Criteria*)
- [ ] Binaan Android (`.aab`) dan iOS (`.ipa`) lulus semakan dalaman tanpa ralat konfigurasi atau kebenaran berlebihan.
- [ ] Notifikasi waktu solat JAKIM berjaya berbunyi pada peranti fizikal Android & iOS ketika skrin dikunci dan aplikasi ditutup.
- [ ] Polisi privasi & pengisytiharan keselamatan data (*Data Safety / App Privacy*) selaras 100% dengan pendirian *Privacy-First*.

---

## Fasa 3 — Penyelarasan Akaun Awan (Supabase) Pilihan Pengguna (*Opt-In*) (Keutamaan: P1)

**Jurang Ditutup:** Jurang `G4` berbanding **Tarteel AI**, **Quranly**, dan **TheNoor** (sambil mengekalkan standard privasi setanding **QalbyApp**).
**Keadaan Semasa (`OBSERVED`):** Laluan `/api/supabase/*` dan `src/lib/supabase/useSupabaseSync.ts` wujud secara asas, tetapi aliran *opt-in* menyeluruh merentas semua modul belum lengkap.

### Skop Kerja
- **Mod Lokal Dahulu + Suis *Opt-In* Jelas:**
  - Pengguna kekal boleh menggunakan 100% aplikasi tanpa mendaftar akaun.
  - Pengguna yang mahu bertukar telefon atau menyegerak antara telefon & komputer boleh mengaktifkan **Sandaran & Penyelarasan Awan (Supabase)** secara sukarela.
- **Skop Data Disegerakkan (Dengan RLS Ketat):**
  - Penanda buku ayat & kemajuan Khatam.
  - Progres Iqra 1–6 & rekod ulang kaji hafazan SRS (`srs-engine`).
  - Senarai nama arwah Tahlil & catatan niat dedikasi peribadi.
  - Tetapan zon JAKIM, tema & saiz fon.
- **Resolusi Konflik & Kedaulatan Data Pengguna:**
  - Strategi gabungan deterministik (*timestamp-based merge*) supaya progres offline tidak hilang apabila kembali dalam talian.
  - Butang **Eksport Data (JSON)** dan **Padam Akaun & Data Awan Sepenuhnya** dalam satu klik.

### Kriteria Penerimaan (*Acceptance Criteria*)
- [ ] Semua jadual pengguna dikuatkuasakan dengan *Row Level Security (RLS)* Supabase dan diuji akses rentas-pengguna (*negative auth tests*).
- [ ] Tukar peranti memulihkan penanda buku, progres Iqra, SRS, dan senarai arwah dengan tepat.
- [ ] Memadam akaun membuang rekod awan sambil mengekalkan mod lokal berfungsi tanpa ralat.

---

## Fasa 4 — Pengecaman Bacaan Tajwid Masa-Nyata Tanpa Kunci API Luar (Keutamaan: P1)

**Jurang Ditutup:** Jurang `G2` berbanding **Tarteel AI** dan **QariAI**.
**Keadaan Semasa (`OBSERVED`):** `/api/asr` bergantung kepada `GROQ_API_KEY` (Groq Whisper) dan perbandingan jarak rentetan huruf Arab ternormal (Levenshtein), bukan penilaian fonemik *on-device* masa-nyata.

### Skop Kerja
- **Enjin ASR Al-Quran *On-Device* / Bebas Kunci API Pengguna:**
  - Penyelidikan & integrasi model ringan terkuantisasi (Whisper-tiny/small Al-Quran atau Wav2Vec2 Arab melalui ONNX Runtime Web / WebGPU pada PWA dan enjin natif pada Capacitor) yang berjalan terus di peranti pengguna.
  - Mod hibrid jujur: *On-Device* sebagai lalai bebas kos/privasi (audio tidak meninggalkan peranti), dengan pilihan pelayan hanya jika pengguna mengizinkan.
- **Pengesanan Kesilapan Hafazan & Asas Tajwid Masa-Nyata:**
  - *Hide-Verse Mode* (ayat terdedah perkataan demi perkataan semasa dibaca).
  - Pengesanan perkataan tertinggal (*skip*), tertukar baris/kalimah, dan anggaran tempoh **Mad** serta **Ghunnah** (peringkat akustik/fonemik berperingkat).
  - Log sejarah kesilapan (*Mistake History*) untuk diintegrasikan secara automatik ke penjadualan SRS SM-2.

### Kriteria Penerimaan (*Acceptance Criteria*)
- [ ] Semakan bacaan berfungsi tanpa sebarang kunci API pihak ketiga (`GROQ_API_KEY` / `OPENAI_API_KEY`) pada peranti yang disokong.
- [ ] Audio bacaan diproses secara lokal secara lalai tanpa dihantar ke pelayan luar.
- [ ] Penanda aras ketepatan terhadap set rakaman ujian (pelbagai sebutan Malaysia, kanak-kanak & dewasa) didokumentasikan secara jujur bersama had ketepatannya.

---

## Fasa 5 — Majlis Khatam & Tahlil Keluarga Berkumpulan + Peluasan Keilmuan (Keutamaan: P2)

**Jurang Ditutup:** Jurang `G5` berbanding **Quranly** (keluarga) & **TheNoor** (Khatam), serta pendalaman keilmuan Malaysia.

### Skop Kerja
- **Majlis Khatam Keluarga Berkumpulan:**
  - Cipta kumpulan khatam (keluarga/surau/rakan) melalui pautan jemputan atau kod bilik ringkas.
  - Agihan automatik 30 Juzuk (status: *Belum Diambil / Sedang Dibaca / Selesai*), penjejak kemajuan masa-nyata, dan kad tamat khatam untuk dikongsi ke WhatsApp melalui Studio Poster.
- **Majlis Tahlil & Doa Arwah Bersama:**
  - Kongsi pautan sesi Tahlil (mod Ringkas/Lengkap) lengkap dengan senarai nama arwah keluarga & ganti nama Arab dinamik yang sama bagi semua ahli keluarga.
  - Penyelarasan langkah bacaan (*ketua majlis memandu langkah*) serta muat turun Poster Doa Arwah rasmi selepas majlis selesai.
- **Peluasan Keilmuan Malaysia:**
  - Peluasan korpus `fatwa-db.json` (daripada 12 entri kepada ratusan rujukan terkurasi dengan sumber e-SMAF JAKIM / Mufti Negeri yang disemak).
  - Penerokaan pelesenan rasmi teks Mushaf patuh **Akta 326 (LPPPQ/KDN)** serta sokongan pelbagai kitab tafsir (termasuk *Tafsir Pimpinan Ar-Rahman* / *Ibn Kathir* berlesen).
  - Pelaksanaan modul **Tadabbur Mengikut Emosi** (masih belum dibina seperti dinyatakan secara jujur dalam `WAQF.md`).

### Kriteria Penerimaan (*Acceptance Criteria*)
- [ ] Sekurang-kurangnya 2–30 ahli keluarga dapat menyertai satu kumpulan khatam atau sesi tahlil melalui pautan jemputan tanpa konfigurasi rumit.
- [ ] Ahli tanpa akaun masih boleh menyertai sebagai tetamu dengan nama paparan ringkas (pilihan).
- [ ] Setiap entri baharu e-Fatwa mempunyai pautan rujukan sah, tarikh, dan pihak berkuasa fatwa yang jelas.

---

## Ringkasan Keutamaan & Urutan Pelaksanaan

| Fasa | Fokus Utama | Jurang Ditutup | Nilai Utama Kepada Pengguna Malaysia |
|---|---|---|---|
| **Fasa 1** | Audio Mushaf Offline Penuh Per Qari + Teks 114 Surah Offline | G1 | Baca & dengar Al-Quran di masjid, pesawat, atau kawasan liputan lemah |
| **Fasa 2** | Pakej Natif App Store & Google Play (Capacitor) + Azan Natif | G3 | Pengganti harian bebas iklan & privasi selamat kepada super-app komersial |
| **Fasa 3** | Penyelarasan Akaun Awan Supabase Pilihan Pengguna (*Opt-In*) | G4 | Tukar telefon tanpa kehilangan progres Iqra, hafazan & senarai arwah |
| **Fasa 4** | Pengecaman Bacaan Tajwid Masa-Nyata Tanpa Kunci API Luar | G2 | Latihan hafazan & tajwid percuma, pantas, dan audio kekal di peranti |
| **Fasa 5** | Majlis Khatam & Tahlil Keluarga Berkumpulan + Korpus Ilmu | G5 | Menghidupkan amalan keluarga Malaysia secara digital & telus |
