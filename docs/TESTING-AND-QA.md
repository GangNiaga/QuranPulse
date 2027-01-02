# Panduan Ujian & Jaminan Kualiti (Testing & QA) — QuranPulse Beta7

Dokumen ini menetapkan senarai lengkap suite ujian unit semasa, pintu semakan wajib (*quality gates*) sebelum rilis atau `git push`, serta protokol QA pelayar langsung (**Playwright Mobile-First**) termasuk pengesahan eksport kanvas PNG 1080p dan watermark rasmi QuranPulse.

---

## 1. Inventori Suite Unit Test (Garis Asas `2027-01-02`: 48 Fail · 314 Ujian)

Keputusan terukur garis asas terkini daripada `bun test` (`2027-01-02`, verifier `#36`): **`314` ujian lulus (`0` gagal, `22,798` `expect()` calls)** merentas **`48` fail ujian** dalam `tests/*.test.ts` *(menggantikan catatan lama `252/40` & `266/42`; nota: lane `iqra-suite` sedang menambah ujian tambahan `tests/iqra-book-suite.test.ts` — rujuk laporan akhir verifier)*. Jadual di bawah menyenaraikan 9 fail ujian teras awal (bersama 39 fail ujian tambahan termasuk `api-security-hardening.test.ts`, `malaysia-compliance.test.ts`, `smart-khatam.test.ts`, `quran-vocab.test.ts`, `theme-a11y.test.ts`, `edge-studio.test.ts`, modul AI Edge, Koleksi Doa, tema & keselamatan).

| # | Fail Ujian | Bil. Ujian | Modul Diuji | Skop Liputan Utama |
| :-: | :--- | :-: | :--- | :--- |
| 1 | `tests/asr-multipart.test.ts` | **5** | `src/app/api/asr/route.ts` | Penolakan `HTTP 413` bagi multipart `> 3 MiB` dan JSON base64 `> 4.2 MB`; penolakan `HTTP 400` bagi fail kosong; respons jujur `HTTP 503` apabila `GROQ_API_KEY` tiada bagi audio MP4/M4A; sokongan alias medan `"audio"` selain `"file"`. |
| 2 | `tests/media-recorder-utils.test.ts` | **6** | `src/lib/media-recorder-utils.ts` | Keselamatan SSR/Node (`isMediaRecorderSupported() === false`); keutamaan `audio/webm;codecs=opus` (Android Chrome/Desktop); fallback automatik iOS Safari `audio/mp4` -> `.m4a`; pemetaan sambungan fail (`webm`, `m4a`, `ogg`, `wav`); keutamaan `preferredMime` eksplisit; pengesanan penuh API pelayar. |
| 3 | `tests/qibla.test.ts` | **8** | `src/components/quranpulse/tabs/ibadah/qibla-utils.ts` | Ketepatan koordinat Kaabah (`21.422487, 39.826206`); bearing sfera WPKL01 (~292.5° WNW), SBH01 (~290.5°), JHR01 (~292.9°), Kaherah (~136° SE); liputan penuh kesemua **69 zon aktif JAKIM Malaysia** (`SGR01–SGR09`, `SWK01–SWK12`, `PHG07`; `SGR10–SGR12`/`KTN03`/`PNG02` usang) ternormalisasi dalam `[0, 360)`; fallback selamat zon tidak sah & format `getLocalDateKey` (`YYYY-MM-DD`). |
| 4 | `tests/rate-limit.test.ts` | **4** | `src/lib/rate-limit.ts` | Penguatkuasaan had permintaan & metadata `remaining`/`resetAt`; pengasingan mengikut awalan laluan (`buildRateLimitKey`) supaya satu laluan tidak menyekat laluan lain; pelepasan kapasiti tetingkap gelongsor apabila hit tertua luput; normalisasi kunci kosong. |
| 5 | `tests/recitation.test.ts` | **7** | `src/components/quranpulse/tabs/quran/recitation-utils.ts` | Normalisasi teks Arab (buang tashkeel & tatweel, seragamkan alef/ya/ta marbuta); bacaan tepat 100%; transkrip kosong **0% (semua skipped — tiada fake 100% pass)**; transkrip salah 0%; penjajaran semula perkataan tertinggal di tengah ayat; pemarkahan separa berwajaran; sasaran kosong selamat tanpa `NaN`. |
| 6 | `tests/srs-engine.test.ts` | **7** | `src/lib/srs-engine.ts` | Inisialisasi SM-2 (`repetition: 0, interval: 0, easinessFactor: 2.5`); kemajuan selang `1 -> 6 -> Math.round(6 * EF)`; reset *lapse* (`quality < 3`); lantai minimum `easinessFactor = 1.3`; pengapitan skor kualiti `[1, 5]` & pembundaran pecahan; ketakbolehubahan input (*immutability*); pengelasan `groupHafazanBySSM` (`sabaq`, `sabqi`, `manzil`). |
| 7 | `tests/tahlil-data.test.ts` | **3** | `src/lib/tahlil-data.ts` | Tahlil Ringkas sebagai subset bersih Tahlil Lengkap dengan kiraan standard Malaysia (Al-Ikhlas 3x, zikir 10x ringkas / 33x lengkap); ganti nama Doa Arwah Arab tepat bagi `male`, `female`, dan `plural` (`rumi: ''` bagi ayat Al-Quran); pemperibadian terjemahan & payload poster dengan nama arwah. |
| 8 | `tests/verse-poster.test.ts` | **4** | `src/lib/verse-poster-canvas.ts` | 3 nisbah aspek 1080p dengan *safe zones* (`story` 1080×1920, `square` 1080×1080, `portrait` 1080×1350); 6 tema kurasi dengan lalai `obsidian-gold` Calm OLED (`#000000` / `#D4AF37`) & `makkah-parchment` cerah; pembalutan teks Melayu/Arab tanpa kehilangan perkataan; kehadiran wajib watermark `QuranPulse` & domain `quranpulse.gangniaga.my` dalam kapsyen kongsi serta pautan WhatsApp (`https://wa.me/?text=`). |
| 9 | `tests/wakaf-fatwa.test.ts` | **4** | `src/lib/fatwa-db.ts` | Padanan wakaf Al-Quran untuk arwah bapa kepada `ILMIAH-ZUL-2023-1542` (`Panduan Ilmiah (Bukan Fatwa Rasmi Negeri)`); padanan wakaf harta intelek digital kepada `IRSYAD-MWP-2017-647` (`[Al-Kafi #647]`); pertanyaan tidak berkaitan memulangkan `[]`; pengesahan tepat **11 entri** rasmi HTTPS dalam `src/lib/fatwa-db.json` *(pembetulan `2027-01-02`, bukan 12)*. |
| | **SUBTOTAL TERAS** | **48** | **9 fail ujian teras** | *(+39 fail ujian lain = **48 fail / 314 ujian** keseluruhan pada garis asas `2027-01-02`)* |

---

## 2. Arahan Pintu Kualiti Wajib (*Pre-Push / Release Gates*)

Sebelum melaporkan tugasan siap, menggabungkan PR, atau melakukan `git push` ke produksi, jalankan kesemua empat arahan berikut dan sahkan **kod keluar `0`** pada setiap satu:

```bash
# 1. Jalankan suite unit test (garis asas 2027-01-02 #36: 314 pass, 0 fail, 48 fail ujian)
bun test

# 2. Semakan jenis TypeScript penuh tanpa cache incremental lama
npx tsc --noEmit --incremental false

# 3. Semakan ESLint (0 ralat; amaran dikemas kini 2027-01-02 daripada 34 -> 26)
bun run lint

# 4. Pengesahan binaan produksi Next.js (typescript.ignoreBuildErrors = false)
npx next build
```

> [!TIP]
> Bagi aliran kerja beraudit tempatan di Windows, gunakan `agy-verify.cmd` untuk **4-gate verification** (`tsc`, `lint`, `bun test`, `build`) supaya setiap kod keluar diikat kepada hash sumber:
> ```powershell
> C:/Users/megat/Scripts/agy-verify.cmd --cwd G:\PROJECT-8\QuranPulseBeta7 -- npx tsc --noEmit --incremental false
> C:/Users/megat/Scripts/agy-verify.cmd --cwd G:\PROJECT-8\QuranPulseBeta7 -- npx eslint . --quiet
> C:/Users/megat/Scripts/agy-verify.cmd --cwd G:\PROJECT-8\QuranPulseBeta7 -- bun test
> C:/Users/megat/Scripts/agy-verify.cmd --cwd G:\PROJECT-8\QuranPulseBeta7 -- npx next build
> ```

---

## 3. Protokol QA Pelayar Langsung (Playwright Mobile-First)

Ujian unit dan `next build` yang lulus **tidak membuktikan** susun atur UI bebas kecacatan pada skrin telefon sebenar. Setiap perubahan UI/UX wajib menjalani QA langsung menggunakan Playwright pada kedua-dua saiz viewport mudah alih utama.

### 3.1 Matriks Viewport Wajib

| Profil | Resolusi (`width × height`) | Tema Ujian | Sasaran Peranti Malaysia |
| :--- | :---: | :---: | :--- |
| **Mobile Compact** | **`360 × 800`** | `oled` (Calm OLED) | Telefon Android kompak / kelas pertengahan (garis asas paling ketat bagi limpahan teks & tab) |
| **Mobile Standard** | **`390 × 844`** | `raudhah` (Raudhah) | iPhone 13 / 14 / 15 / 16 & telefon skrin penuh standard |
| *Desktop (Opsyenal Regresi)* | `1280 × 800` | `oled` / `raudhah` | Semakan susun atur skrin lebar / tablet |

### 3.1A Semakan Forensik REA
Selain QA Playwright *dual-viewport*, laksanakan semakan forensik REA terhadap bundel produksi untuk mengesahkan:
- Tiada kebocoran rahsia atau nama pemboleh ubah env dalam respons `503` (`/api/supabase/*`, `/api/ustaz-ai`).
- Header keselamatan & CSP (`connect-src` termasuk `https://api.aladhan.com`) dihantar dengan betul.
- Tiada panggilan rangkaian luar yang tidak dijangka daripada modul AI Edge 100% tempatan.

### 3.2 Lima Kriteria Lulus Keras (*Zero-Tolerance Gates*)

Sebarang kegagalan pada mana-mana kriteria di bawah menyekat rilis:

1. **0 Overlap (Tiada Pertindihan Elemen)**
   - Tiada teks, kad, lencana, atau butang bertindih antara satu sama lain atau tertutup oleh bar navigasi bawah (*bottom navigation bar*) / pengepala melekit (*sticky header*).
   - Sahkan melalui `getBoundingClientRect()` bahawa elemen interaktif yang kelihatan mempunyai kotak klik bersih dan kandungan boleh tatal hingga melepasi ketinggian navigasi bawah.
2. **0 Horizontal Overflow (Tiada Tatalan Mendatar Tidak Sengaja)**
   - Pada setiap tab dan modal bagi kedua-dua viewport `360×800` dan `390×844`:
     ```js
     document.documentElement.scrollWidth <= window.innerWidth
     ```
   - Perhatian khusus: skrip Arab panjang, jadual waktu solat, kad statistik XP/Streak, butang tab bertingkat, dan dialog *Verse Poster*.
3. **0 Console Error & 0 Page Error**
   - Pasang pendengar `page.on('console', ...)` (tapis `type() === 'error'`) dan `page.on('pageerror', ...)`.
   - Tiada ralat *React hydration mismatch*, ralat `TypeError`/`ReferenceError`, atau aset statik hilang.
4. **0 HTTP 4xx / 5xx Tak Dijangka**
   - Pantau setiap respons rangkaian melalui `page.on('response', ...)`.
   - Sebarang status `>= 400` dianggap kegagalan **kecuali** laluan degradasi jujur yang sengaja diuji dalam mod tanpa kunci env (seperti `503` pada `/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*` semasa ujian luar talian) — dan mesti dilabel secara eksplisit dalam laporan QA.
5. **Pengesahan Kanvas PNG 1080p & Watermark Rasmi QuranPulse**
   - Buka modul **Verse Poster** (daripada ayat Al-Quran atau Doa Arwah/Tahlil).
   - Uji penukaran ketiga-tiga nisbah aspek dan sahkan dimensi natif elemen `<canvas>`:
     - `story` (`9:16`): **`1080 × 1920`** (`topSafePx: 230`, `bottomSafePx: 290`)
     - `square` (`1:1`): **`1080 × 1080`** (`topSafePx: 92`, `bottomSafePx: 148`)
     - `portrait` (`4:5`): **`1080 × 1350`** (`topSafePx: 112`, `bottomSafePx: 172`)
   - Uji sekurang-kurangnya tema gelap lalai (`obsidian-gold` — Calm OLED `#000000` / `#D4AF37`) dan tema cerah (`makkah-parchment`).
   - Sahkan eksport `exportCanvasToPngBlob(canvas)` / muat turun PNG:
     - Menghasilkan `Blob` berjenis `image/png` dengan saiz bukan kosong dan tandatangan fail PNG sah (`89 50 4E 47 0D 0A 1A 0A`).
   - Sahkan **bar watermark rasmi QuranPulse** sentiasa terlukis jelas di bahagian bawah kanvas (`pillWidth: 540`, `pillHeight: 82`) merangkumi:
     - Logo/lambang jenama QuranPulse
     - Teks lockup **`QURAN PULSE · نبض القرآن`**
     - Baris domain **`quranpulse.gangniaga.my`** (atau `watermarkDomain` tersuai)
     - Tiada pertindihan antara teks ayat/terjemahan/rujukan dengan bar watermark.
   - Sahkan kapsyen perkongsian & pautan WhatsApp (`https://wa.me/?text=...`) mengekalkan kredit `QuranPulse`.

---

## 4. Senarai Semak Aliran Fungsian Mengikut Tab

Laksanakan pemeriksaan interaktif berikut pada `http://localhost:3001` (dev) atau binaan produksi (`bun run start` / URL Vercel) bagi kedua-dua `360×800` dan `390×844`:

| Modul / Tab | Aliran Interaktif Diuji | Jangkaan Hasil |
| :--- | :--- | :--- |
| **Home Dashboard** | Muatan awal, kad Streak & XP, undur waktu solat, ayat harian, butang tindakan pantas | Tiada overflow; semua metrik & butang boleh ditekan; 0 ralat konsol |
| **Al-Quran** | Pilih surah, tukar mod bacaan (Surah/Juz/Mushaf/Hafazan/Recite), carian ayat, penanda buku, buka dialog Verse Poster | Teks Arab RTL & terjemahan Melayu kemas; poster 1080p PNG + watermark terjana bersih |
| **Iqra Digital** | Tukar buku Iqra 1–6, navigasi halaman, kad imbas/kuiz, modul rakaman bacaan | Tiada butang terpotong di lebar `360px`; status jujur dipaparkan jika `GROQ_API_KEY` tiada |
| **Ustaz AI** | Pilih persona & tahap kedalaman (`ringkas`/`konteks`/`mendalam`), hantar soalan wakaf/fiqh | Memaparkan penafian JAKIM wajib; memaparkan rujukan fatwa tempatan yang tepat (tiada halusinasi) |
| **Ibadah** | Tukar zon JAKIM (**69 zon aktif**), semak waktu solat, kompas Qibla, Tasbih digital, Tahlil & Doa Arwah (Ringkas/Lengkap + ganti nama), e-Khutbah & Semak Halal | Bearing Qibla berubah mengikut zon; kiraan Tasbih & langkah Tahlil berfungsi; poster Doa Arwah ada watermark |
| **Profil & Sokongan** | Tukar saiz fon (`small`/`medium`/`large`), paparan modal Sokongan Operasi (env-driven) | Preferensi tersimpan; memaparkan status `Belum dikonfigurasi` apabila env tiada, zero akaun bank peribadi/QR palsu |

---

## 5. Rangka Skrip Pengesahan Automatik Playwright

Gunakan corak semakan berikut semasa menjalankan QA pelayar automatik terhadap URL sasaran (contohnya `http://localhost:3001` atau URL preview Vercel):

```ts
// Contoh senarai semak automatik untuk dijalankan dalam sesi Playwright
const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-390', width: 390, height: 844 },
]

// Bagi setiap viewport:
// 1. Kumpul console.error, pageerror, dan response.status() >= 400
// 2. Semak overflow mendatar:
//    const overflow = await page.evaluate(() => ({
//      scrollWidth: document.documentElement.scrollWidth,
//      innerWidth: window.innerWidth,
//      hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
//    }))
// 3. Semak pertindihan elemen navigasi/butang utama melalui getBoundingClientRect()
// 4. Buka Verse Poster dan sahkan kanvas 1080p + PNG blob + watermark:
//    const canvasMeta = await page.evaluate(async () => {
//      const canvas = document.querySelector('canvas')
//      if (!canvas) return null
//      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png', 1.0))
//      const header = blob ? Array.from(new Uint8Array(await blob.slice(0, 8).arrayBuffer())) : []
//      return { width: canvas.width, height: canvas.height, size: blob?.size ?? 0, header }
//    })
//    // Jangkaan: width === 1080, height in [1080, 1350, 1920], size > 0,
//    // header === [137, 80, 78, 71, 13, 10, 26, 10] (tandatangan PNG sah)
```

---

## 6. Format Pelaporan Bukti QA

Setiap laporan QA yang diserahkan kepada pengendali mesti memisahkan secara jelas:
- **`OBSERVED`**: Arahan sebenar yang dijalankan, kod keluar (`0` / bukan `0`), kiraan ujian (`314 pass, 0 fail, 22,798 expect()` merentas `48` fail pada garis asas `2027-01-02`), dimensi viewport diuji (`360×800`, `390×844`), kiraan overflow/overlap/console/HTTP error, serta dimensi & saiz PNG kanvas 1080p.
- **`NOT TESTED`**: Mana-mana bahagian yang tidak dijalankan dalam pusingan tersebut (contohnya binaan natif Xcode iOS di mesin Windows, atau panggilan Groq/OpenAI sebenar apabila kunci API sengaja tidak diset).
- **`FAILED` / Sekatan**: Log ralat mentah tanpa disembunyikan sekiranya terdapat kegagalan.
