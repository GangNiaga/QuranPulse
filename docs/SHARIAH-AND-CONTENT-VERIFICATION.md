# Audit Pematuhan Syariah & Pengesahan Kandungan Keagamaan — QuranPulse

Dokumen ini merekodkan **audit teknikal dan sumber rujukan keagamaan** bagi aplikasi **QuranPulse** (`QuranPulseBeta7`). Selaras dengan athar Imam Abdullah bin al-Mubarak (*Muqaddimah Sahih Muslim*, 1/16) mengenai kepentingan sanad dan ketelitian sumber, setiap dakwaan dalam dokumen ini diikat terus kepada fail kod sebenar serta menyatakan batasan semasa secara jujur.

> **Penafian Penting:** QuranPulse ialah aplikasi rujukan, pembelajaran, dan kemudahan ibadah digital. Ia **bukan** institusi fatwa, **bukan** pengganti mufti atau guru talaqqi bersanad, dan dokumen ini ialah rekod ketelusan audit kandungan — bukan perakuan fatwa negeri. Untuk piawaian penuh pematuhan **Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu (JAKIM 2024)** (6 Dasar Umum & 12 Kawalan Wajib termasuk Perkara 6(d) larangan *romanise* Al-Quran & Perkara 7 larangan gambaran Nabi/Malaikat/Ghaibiyyat), rujuk [ISLAMIC_CONTENT_GUIDELINES.md](../ISLAMIC_CONTENT_GUIDELINES.md).

---

## 1. Teks Al-Quran, Terjemahan, Tafsir & Audio (`src/lib/quran-service.ts`)

| Komponen | Sumber Sebenar Dalam Kod | Status Verifikasi & Degradasi Jujur |
|---|---|---|
| **Teks Arab Al-Quran** | `https://api.alquran.cloud/v1/surah/{n}/quran-uthmani` (Rasm Uthmani) | Teks diambil terus daripada edisi `quran-uthmani`. Jika API gagal, `getSurah()` memulangkan `ayahs: []` dengan **`isFallback: true`** dan **tidak** menyimpan hasil kosong ke dalam cache. |
| **Terjemahan Bahasa Melayu** | `ms.basmeih` (Terjemahan Sheikh Abdullah Muhammad Basmeih) | Diambil selari bersama teks Arab melalui `api.alquran.cloud/v1`. |
| **Terjemahan Bahasa Inggeris** | `en.sahih` (Sahih International) | Diambil selari bersama teks Arab melalui `api.alquran.cloud/v1`. |
| **Tafsir Ayat** | `ar.muyassar` (*Tafsir Al-Muyassar*, Bahasa Arab) | Diambil daripada `api.alquran.cloud/v1/ayah/{surah}:{ayah}/ar.muyassar`. **Nota Jujur:** Endpoint API semasa membekalkan teks tafsir **Bahasa Arab** (`language: 'ar'`). Apabila luar talian, `getTafsir()` memulangkan `isFallback: true` dengan pesanan jujur agar merujuk kitab muktabar (*Tafsir Al-Qurtubi*, *Ibnu Kathir*, atau *Tafsir Pimpinan Ar-Rahman*). |
| **Metadata 114 Surah, 30 Juz & 7 Manzil** | `SURAH_LIST` (`src/lib/quran/data.ts`), `JUZ_DATA`, `MANZIL_DATA` | Tersedia tepat secara tempatan untuk 114 surah, 30 juzuk, dan 7 manzil. |
| **60 Hizb & 604 Muka Surat Mushaf** | `https://api.alquran.cloud/v1/meta` (`hizbQuarters` setiap suku ke-4 & `pages.references`) | Diterbitkan secara dinamik daripada metadata tepat. Jika luar talian, memulangkan tatasusunan kosong `[]` dan **tidak** mereka-reka anggaran muka surat atau rub' hizb. |
| **14 Ayat Sajdah** | `SAJDA_DATA` di `src/lib/quran-service.ts` | Merangkumi 14 kedudukan ayat sajdah (`7:206`, `13:15`, `16:50`, `17:109`, `19:58`, `22:18`, `22:77`, `25:60`, `27:26`, `32:15`, `38:24`, `41:38`, `53:62`, `96:19`) beserta klasifikasi `recommended` / `obligatory`. |
| **Audio Bacaan Qari** | `https://cdn.islamic.network/quran/audio/128/{reciter}/{absoluteAyah}.mp3` | 9 qari muktabar tersenarai dalam `RECITER_DATA` (lalai: `ar.alafasy` — Syeikh Mishary Rashid Alafasy, bersama Al-Hudhaify, Al-Minshawi, Al-Husary, Al-Ajamy, Al-Muaiqly, Muhammad Ayyoub, Muhammad Jibreel, dan Ash-Shaatree). |
| **Rujukan Asas Tajwid** | `TAJWID_DATA` di `src/lib/quran-service.ts` | 10 hukum asas tajwid (Nun Mati & Tanwin, Mim Mati, Qalqalah, Madd, Idgham, Ikhfa, Waqaf & Ibtida, Tafkhim & Tarqiq, Izhar, Iqlab) lengkap dengan contoh potongan ayat Al-Quran. |

---

## 2. Waktu Solat JAKIM e-Solat, Takwim, Khutbah & Halal (`src/lib/jakim-service.ts`)

### A. Liputan 52 Zon Malaysia & Pemetaan Alias Rasmi
`JAKIM_ZONES` di `src/lib/jakim-service.ts` merangkumi **52 zon waktu solat** merentas kesemua **14 negeri dan Wilayah Persekutuan Malaysia**:
- Wilayah Persekutuan (3): `WPKL01`, `WPS01`, `WPL01`
- Johor (4): `JHR01`–`JHR04`
- Kedah (7): `KDH01`–`KDH07`
- Kelantan (2): `KTN01`–`KTN02`
- Melaka (1): `MLK01`
- Negeri Sembilan (2): `NSN01`–`NSN02`
- Pahang (2): `PHS01`–`PHS02`
- Pulau Pinang (1): `PNG01`
- Perak (7): `PRK01`–`PRK07`
- Sabah (7): `SBH01`–`SBH07`
- Sarawak (9): `SWK01`–`SWK09`
- Selangor (4): `SGR01`–`SGR04`
- Terengganu (2): `TRG01`–`TRG02`
- Perlis (1): `PLS01`

**Pemetaan Alias e-Solat Rasmi (`WAKTUSOLAT_ZONE_ALIASES`):**
- `WPKL01` (Kuala Lumpur) & `WPS01` (Putrajaya) → `WLY01`
- `WPL01` (Labuan) → `WLY02`

### B. Sumber Data & Polisi Tanda Fallback Jujur (`isFallback`)
1. **Waktu Solat (`getPrayerTimes`):**
   - Sumber langsung: `https://api.waktusolat.app/v2/solat/{apiZone}?year={y}&month={m}` (sumber data **JAKIM e-Solat**, masa dinormalisasi ke `Asia/Kuala_Lumpur` UTC+8).
   - **Tanda Jujur Luar Talian:** Jika sambungan API gagal, fungsi memulangkan anggaran lalai Kuala Lumpur dengan **`isFallback: true`** dan **`source: 'fallback-kl-default'`** (cache singkat 2 minit sahaja) supaya antaramuka memberi amaran jelas kepada pengguna agar **tidak** bergantung mutlak pada anggaran luar talian bagi penentuan waktu masuk solat/berbuka puasa.
2. **Semakan Status Halal (`checkHalal`):**
   - Sumber langsung: `https://halal.gov.my/v2/api/v1/products/{code}`.
   - Jika luar talian: memulangkan `status: 'unknown'`, `source: 'offline-unreachable'`, **`isFallback: true`** (tidak pernah mengesahkan status halal secara andaian).
3. **e-Khutbah (`getKhutbah`):**
   - Sumber langsung: `https://www.islam.gov.my/api/khutbah?date={date}`.
   - Jika luar talian: memulangkan entri sampel berlabel jelas `source: 'sample-offline'` dan **`isFallback: true`**.
4. **Takwim Hijri (`getIslamicCalendar` & `gregorianToHijri`):**
   - Sumber langsung: `https://api.aladhan.com/v1/hToGCalendar/{month}/{year}`.
   - Jika luar talian: `gregorianStart` dan `gregorianEnd` dikosongkan (`''`) dengan **`isFallback: true`** tanpa mereka-reka tarikh Masihi. Penukar aritmetik `gregorianToHijri()` dilabel secara eksplisit sebagai anggaran (*approximate*); penentuan rasmi awal Ramadan, Syawal, dan Zulhijjah tetap tertakluk kepada pengisytiharan **Penyimpan Mohor Besar Raja-Raja Malaysia**.

---

## 3. Audit Pangkalan Data e-Fatwa RAG (12 Entri — `src/lib/fatwa-db.json` & `src/lib/fatwa-db.ts`)

Pangkalan data tempatan `src/lib/fatwa-db.json` mengandungi **12 entri rujukan berstruktur** yang diaudit dan dibezakan statusnya secara jujur antara keputusan rasmi pihak berkuasa agama dengan panduan ilmiah:

| # | ID Entri | Tajuk | Autoriti | Tahun | Status Sebenar | Lencana Petikan |
|---|---|---|---|---|---|---|
| 1 | `FATWA-JAKIM-2024-01` | Hukum Penggunaan Inhaler Asma dan Titis Hidung Ketika Berpuasa | JAKIM | 2024 | Warta Rasmi MJK | `[Fatwa JAKIM 2024]` |
| 2 | `FATWA-JAKIM-2024-02` | Hukum Pelaburan dan Transaksi Mata Wang Kripto (Cryptocurrency) | JAKIM | 2024 | Keputusan Muzakarah MJK | `[Fatwa JAKIM 2024]` |
| 3 | `FATWA-MWP-2023-05` | Hukum Bayaran Zakat Pendapatan Secara Potongan Gaji Bulanan | Mufti Wilayah Persekutuan | 2023 | Irsyad Hukum | `[Keputusan Mufti Wilayah]` |
| 4 | `FATWA-MNS-2023-12` | Hukum Solat Berjemaah Menggunakan Pembesar Suara dan Aplikasi Digital | Mufti Negeri Selangor | 2023 | Warta Kerajaan Negeri Selangor | `[Fatwa Negeri Selangor]` |
| 5 | `FATWA-JAKIM-2023-08` | Hukum Derma Organ Selepas Kematian (Cadaveric Organ Donation) | JAKIM | 2023 | Warta Rasmi MJK | `[Fatwa JAKIM 2023]` |
| 6 | `FATWA-MNJ-2022-03` | Hukum Pemakanan Mengandung Alkohol Industri dan Etanol Makanan | Mufti Negeri Johor | 2022 | Warta Fatwa Negeri Johor | `[Keputusan Mufti Johor]` |
| 7 | `FATWA-MWP-2024-02` | Hukum Perniagaan Dropship dan Jualan Tanpa Pegangan Stok | Mufti Wilayah Persekutuan | 2024 | Bayan Linnas | `[Keputusan Mufti Wilayah]` |
| 8 | `FATWA-JAKIM-2022-09` | Hukum Penggunaan Vaksin yang Mengandungi Bahan Keraguan | JAKIM | 2022 | Muzakarah Khas MJK | `[Fatwa JAKIM 2022]` |
| 9 | `FATWA-MNP-2023-04` | Hukum Pengurusan Jenazah Kes Khas dan Penyakit Berjangkit | Mufti Negeri Perak | 2023 | Keputusan Jawatankuasa Fatwa Perak | `[Fatwa Negeri Perak]` |
| 10 | `FATWA-JAKIM-2024-04` | Hukum Penggunaan Algoritma AI dalam Ijtihad dan Hukum Agama | JAKIM | 2024 | Panduan Etika AI JAKIM | `[Fatwa JAKIM 2024]` |
| 11 | `ILMIAH-ZUL-2023-1542` | Wakaf al-Quran dan Mushaf bagi Ibu Bapa yang Telah Meninggal Dunia | Dr. Zulkifli Mohamad Al-Bakri (Panduan Ilmiah) | 2023 | **Panduan Ilmiah (Bukan Fatwa Rasmi Negeri)** | `[Siri #1542 Al-Bakri]` |
| 12 | `IRSYAD-MWP-2017-647` | Hukum Wakaf Harta Intelek, Perisian dan Aplikasi Digital | Mufti Wilayah Persekutuan | 2017 | Irsyad Al-Fatwa (Al-Kafi #647) | `[Al-Kafi #647]` |

### Kawalan Anti-Petikan Palsu Dalam Enjin RAG (`src/lib/fatwa-db.ts`)
- **Penapis Kata Henti (*Stopwords*):** Kata generik seperti `hukum`, `boleh`, `fatwa`, `jakim`, `mufti`, `halal`, `haram` disingkirkan supaya tidak mencetuskan padanan rawak.
- **Pemadanan Token Ketat:** Bagi pertanyaan berbilang kata (`queryTokens.length >= 2`), enjin mewajibkan sekurang-kurangnya **2 padanan kata kunci/tajuk** atau **1 frasa kata kunci tepat** dengan skor `>= 5` sebelum menyuntik sebarang konteks fatwa ke dalam prompt LLM.
- **Kesan:** Soalan umum seperti *"Apa hukum solat jamak?"* tidak akan tersalah memetik fatwa *"Solat Berjemaah Online"* atau *"Zakat Pendapatan"*.

---

## 4. Audit Susunan Tahlil & Doa Arwah Malaysia (`src/lib/tahlil-data.ts`)

Susunan bacaan Tahlil & Doa Arwah dalam `TAHLIL_STEPS` mengikut amalan lazim masyarakat Islam Malaysia dalam **13 langkah teratur**:

| Langkah | Tajuk Bacaan | Mod Ringkas | Mod Lengkap |
|---|---|---|---|
| 1 | Pembukaan & Hadiah Al-Fatihah | 1× | 1× |
| 2 | Surah Al-Ikhlas & Takbir Tahlil | 3× | 3× |
| 3 | Surah Al-Falaq & Takbir | 1× | 1× |
| 4 | Surah An-Nas & Takbir | 1× | 1× |
| 5 | Permulaan Surah Al-Baqarah (Ayat 1–5) | 1× | 1× |
| 6 | Al-Baqarah 163 & Ayat Kursi (255) | 1× | 1× |
| 7 | Penutup Surah Al-Baqarah (Ayat 284–286) | *(Dilangkau)* | 1× |
| 8 | Ayat Rahmat (Hud 73) & Selawat (Al-Ahzab 56) | *(Dilangkau)* | 3× |
| 9 | Selawat ke atas Nabi SAW | 3× | 3× |
| 10 | Hasbunallah & Hauqalah | *(Dilangkau)* | 1× |
| 11 | Istighfar (*Astaghfirullahal-'Azim*) | 3× | 3× |
| 12 | Zikir Tahlil Utama (*La ilaha illallah* + Syahadah) | 10× | 33× |
| 13 | Doa Arwah & Doa Selamat (Dinamik mengikut dhamir) | 1× | 1× |

### Ketepatan Tatabahasa Arab (Dhamir Doa Arwah)
Fungsi `buildDoaArwahArabic()`, `buildDoaArwahRumi()`, dan `buildDoaArwahTranslation()` melaraskan ganti nama Arab dengan tepat mengikut pilihan pengguna:
- **Lelaki (`male`):** `اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ ... قَبْرَهُ`
- **Perempuan (`female`):** `اللَّهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا ... قَبْرَهَا`
- **Jamak (`plural`):** `اللَّهُمَّ اغْفِرْ لَهُمْ وَارْحَمْهُمْ ... قُبُورَهُمْ`

### Catatan Audit Jujur (Tindakan Penambahbaikan Terbuka)
- Pada langkah ke-7 (`baqarah-284-286` di `src/lib/tahlil-data.ts`), teks semasa masih menggunakan **petikan ringkas bertanda elipsis (`...`)** bagi Surah Al-Baqarah ayat 284–286 dan bukannya teks penuh kesemua tiga ayat. Ia telah direkodkan sebagai item penambahbaikan untuk diganti dengan teks penuh Rasm Uthmani yang disemak baris *tashkeel*.

---

## 5. Prinsip Wakaf Manfaat Digital vs Infaq Operasi & Upah Kejuruteraan Halal

Selaras dengan [WAQF.md](../WAQF.md) dan `src/components/quranpulse/tabs/ibadah/WakafView.tsx`, QuranPulse mengekalkan **pemisahan syariah dan undang-undang yang tegas**:

1. **Wakaf Manfaat Digital (Percuma & Terbuka):**
   - Akses fungsi teras aplikasi (Al-Quran, asas Iqra, waktu solat, kiblat, tahlil, tasbih) dan kod sumber asli milik sah pembangun dibuka **100% percuma tanpa iklan dan tanpa kunci langganan**, diniatkan sebagai amal jariah dan wakaf manfaat digital.
   - Berpandukan dalil: **QS Ali-Imran (3:92)**, **Sahih al-Bukhari (2772)**, **Sunan Ibn Majah (242 & 2717)**, takrif Mazhab Syafi'i (*Mughni al-Muhtaj* 2/376 & *Nihayah al-Muhtaj* 6/92), **Al-Kafi #647** (Pejabat Mufti WP — wakaf harta intelek & perisian digital), **Siri #1542** Dr. Zulkifli Al-Bakri *(panduan ilmiah)*, dan rujukan tadbir urus **Enakmen Wakaf (Terengganu) 2016**.
2. **Sumbangan / Infaq Operasi & Upah Kejuruteraan Halal (Bukan "Wakaf Tunai"):**
   - Sebarang QR Touch 'n Go eWallet / pautan DuitNow yang dipaparkan dalam aplikasi dilabel secara telus khusus sebagai **sumbangan ikhlas / infaq operasi dan upah kejuruteraan halal** (menampung kos pelayan, API AI/ASR, dan penyelenggaraan keselamatan).
   - Ia **tidak** dilabel atau dipromosikan sebagai *"Wakaf Tunai"*, kerana kutipan wakaf tunai rasmi di Malaysia berada di bawah bidang kuasa **Majlis Agama Islam Negeri (MAIN)** dan **Yayasan Waqaf Malaysia (YWM)**. Pengguna yang ingin menunaikan wakaf tunai rasmi dirujuk terus ke portal berautoriti seperti **MAIDAM** (`wakaf.maidam.gov.my`) dan **Yayasan Waqaf Malaysia — GoWakaf** (`gowakaf.ywm.gov.my`).
3. **Sempadan Harta Intelek (IP):**
   - Hanya aset milik sah pembangun terangkum dalam ikrar Wakaf Manfaat Digital.
   - Aset pihak ketiga (API Al-Quran, audio qari, API waktu solat, pakej sumber terbuka, dan **6 fail PDF Iqra di `public/books/`** yang memerlukan pengesahan lesen penerbit) kekal tertakluk kepada hak cipta pemilik masing-masing.

---

## 6. Polisi Ketelusan AI Ustaz & Penilaian Sebutan Suara (`/api/ustaz-ai` & `/api/asr`)

### A. Ustaz AI (`src/app/api/ustaz-ai/route.ts`)
- **Bukan Pengganti Mufti atau Ulama:** Selaras dengan `FATWA-JAKIM-2024-04`, output AI tidak boleh dijadikan fatwa mutlak atau ijtihad rasmi syarak.
- **Arahan Sistem Ketat (`role: 'system'`):** Kesemua persona (`ustaz`, `ustazah`, `ustaz-zak`) dipaksa secara eksplisit dalam *system prompt* untuk:
  1. Tidak mereka-reka nombor fatwa atau petikan rasmi yang tiada dalam konteks.
  2. Menyertakan penafian wajib: *"Jawapan AI adalah rujukan umum. Sila rujuk ulama atau JAKIM untuk pandangan sah."*
  3. Menggunakan suhu rendah (`temperature: 0.3`) bagi mengurangkan variasi liar.
- **Ketelusan Had Teknikal:** QuranPulse **tidak** mendakwa sistem ini *"sifar halusinasi"*. Apabila kunci LLM (`OPENAI_API_KEY` atau `GROQ_API_KEY`) tidak dikonfigurasi, endpoint memulangkan HTTP `503` secara jujur beserta padanan rujukan e-Fatwa tempatan (jika ada) tanpa memalsukan jawapan AI.

### B. Penilaian Sebutan Bacaan (`/api/asr/route.ts`)
- **Kaedah Sebenar:** Menggunakan transkripsi Groq Whisper (`whisper-large-v3-turbo`) diikuti perbandingan keserupaan rentetan (*Levenshtein distance*) ke atas huruf Arab yang telah dinormalisasi (`normalizeArabic()` menanggalkan harakat/tashkeel untuk padanan perkataan).
- **Batasan Jujur:** Sistem ini hanyalah **alat bantu latihan kendiri berasaskan padanan teks** dan **BUKAN** enjin analisis fonetik akustik makhraj atau pengganti semakan bacaan secara *talaqqi musyafahah* bersama guru Al-Quran bertauliah. Petunjuk tajwid dalam respons (`detectTajweedRules`) adalah heuristik berasaskan huruf perkataan sasaran.
