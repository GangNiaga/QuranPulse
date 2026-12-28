# Piagam & Ikrar Wakaf Manfaat Digital — QuranPulse

> *بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ*

## 1. Dedikasi & Niat

Inisiatif **QuranPulse** ini didedikasikan sebagai **Wakaf Manfaat Digital** dan amal jariah buat:

- **Allahyarham Ab Shukor bin Nawi** *(30 Ogos 1941 – 23 Disember 2026)*
- **Arwah bonda tercinta**

*اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ، وَنَقِّهِ مِنَ الْخَطَايَا كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ.*

*(Ya Allah, ampunilah dia, rahmatilah dia, sejahterakanlah dia dan maafkanlah kesalahannya. Semoga ganjaran setiap huruf Al-Quran yang dibaca, dipelajari, dan dimanfaatkan melalui perisian ini mengalir sebagai pahala yang berterusan.)*

---

## 2. Prinsip Pemisahan Jujur: Wakaf Manfaat Digital vs Infaq Operasi

Bagi menjaga amanah syariah dan ketelusan undang-undang wakaf di Malaysia, QuranPulse memisahkan secara tegas dua perkara berikut:

| Kategori | Skop & Status | Ketelusan |
|---|---|---|
| **Wakaf Manfaat Digital** | Kod sumber asli milik sah pembangun serta akses manfaat teras aplikasi (bacaan Al-Quran, asas Iqra, waktu solat, kiblat, serta modul **Tahlil & Doa Arwah** + **Studio Poster Ayat & Doa Arwah**) yang dibuka **100% percuma tanpa iklan**. | Tiada bayaran wajib, tiada kunci langganan untuk fungsi teras, dan tiada kutipan wang dalaman dalam aplikasi ini. |
| **Sumbangan / Infaq Operasi Sekali Bayar** | Sebarang sokongan sukarela bagi menampung kos pelayan (hosting), API suara/AI, penyelenggaraan keselamatan, serta upah kejuruteraan halal. | **Bukan** dilabel sebagai *"Wakaf Tunai"* kerana kutipan wakaf tunai rasmi hanya boleh dijalankan oleh atau dengan pelantikan **Majlis Agama Islam Negeri (MAIN)** / **Yayasan Waqaf Malaysia (YWM)**. |

> **Status Semasa Kutipan (Kemas kini 27 Disember 2026 — Laluan A):**
> Aplikasi ini memaparkan **QR Touch 'n Go eWallet / Malaysia National QR** (`public/images/tng-qr.jpg`, nama QR: `MEGAT SHAZREE ZAINAL BIN SHUKOR`), **No. Akaun DuitNow (`Touch 'n Go Digital`: `9988000561692` · `MEGAT SHAZREE ZAINAL BIN SHUKOR`)**, serta pautan terus TNG eWallet (`https://payment.tngdigital.com.my/sc/bDLnECSaOZ`, nama akaun: `BombaStix`) khusus bagi **sumbangan ikhlas / infaq operasi & upah kejuruteraan halal** (hosting, API AI/ASR, penyelenggaraan) — **bukan** kutipan *"Wakaf Tunai"* berdaftar. QR/pautan statik tidak mengesahkan bayaran secara automatik. Bagi orang ramai yang berhasrat menyalurkan **wakaf tunai rasmi berdaftar**, rujuk portal pihak berkuasa:
> - **MAIDAM (Majlis Agama Islam dan Adat Melayu Terengganu):** <https://wakaf.maidam.gov.my/>
> - **Yayasan Waqaf Malaysia (GoWakaf):** <https://gowakaf.ywm.gov.my/>

---

## 3. Nota Audit Harta Intelek (IP)

Hanya aset dan kod yang **benar-benar dimiliki secara sah oleh pewakaf/pembangun** termasuk di bawah ikrar Wakaf Manfaat Digital ini. Komponen pihak ketiga kekal tertakluk kepada lesen, terma, dan hak cipta pemilik masing-masing:

### A. Aset Milik Pembangunan Sendiri
- Kod sumber aplikasi web & integrasi antara muka asal dalam repositori `QuranPulseBeta7` / `GangNiaga/QuranPulse` (tidak termasuk pakej sumber terbuka dalam `node_modules`).
- Reka bentuk antara muka **Calm OLED** dan logik utiliti dalaman (penjadualan SRS SM-2, pengiraan arah kiblat sfera, normalisasi perbandingan teks Arab, modul **Tahlil & Doa Arwah** di `src/lib/tahlil-data.ts` & `src/components/quranpulse/tabs/ibadah/TahlilView.tsx`, serta enjin **Studio Poster Ayat & Doa Arwah** 100% *client-side* di `src/lib/verse-poster-canvas.ts` & `src/components/quranpulse/VersePosterModal.tsx`).

### B. Aset / Perkhidmatan Pihak Ketiga (Bukan Hak Milik Pewakaf)
- **`public/books/` (6 fail PDF Iqra):** Fail buku digital ini **memerlukan pengesahan lesen penerbit/hak cipta** sebelum diedarkan secara terbuka atau komersial sebagai sebahagian daripada wakaf awam.
- **Data & Audio Al-Quran (`api.alquran.cloud`, `cdn.islamic.network`):** Teks Uthmani, terjemahan, tafsir Arab *Al-Muyassar*, dan fail rakaman audio qari dibekalkan oleh perkhidmatan luaran pihak ketiga.
- **Waktu Solat & Takwim (`api.waktusolat.app`, `api.aladhan.com`):** Sumber rujukan luaran yang memaparkan data JAKIM e-Solat dan takwim Hijri.
- **Perkhidmatan AI / Suara (Groq, OpenAI-compatible API):** Bergantung pada konfigurasi kunci API pengendali pelayan (`GROQ_API_KEY`, `OPENAI_API_KEY`, `TTS_API_KEY`).
- **Artikel Ilmiah & Rujukan Fatwa Luaran:** Hanya dirujuk melalui ringkasan asal beserta pautan dan atribusi pengarang; tiada teks penuh artikel berhak cipta disalin bulat-bulat.

---

## 4. Status Teknikal Sebenar (Jujur & Berbukti)

Selaras dengan prinsip amanah ilmiah, QuranPulse merekodkan had semasa aplikasi `QuranPulseBeta7` secara terbuka:

1. **Ustaz AI (`/api/ustaz-ai`):** Menggunakan **gabungan carian rujukan e-Fatwa tempatan (`src/lib/fatwa-db.json`, 12 entri) + model LLM luaran** (Groq/OpenAI-compatible). Ia **bukan** sistem *"sifar halusinasi"* dan **tidak** menggantikan fatwa rasmi mufti atau bimbingan ulama bertauliah. Petikan lencana hanya dipaparkan apabila terdapat padanan domain yang relevan.
2. **Mod Luar Talian (PWA Service Worker):** `public/sw.js` hanya menyimpan *precache* separa (aset teras aplikasi dan laluan tertentu). Aplikasi ini **belum** menyokong akses luar talian penuh bagi kesemua 114 surah dan keseluruhan pustaka audio Al-Quran.
3. **Ciri Yang Belum Dibina:** *Tadabbur Mengikut Emosi* masih berada di peringkat perancangan dan **belum dibangunkan** dalam `QuranPulseBeta7`.
4. **Penilaian Sebutan (`/api/asr`):** Berasaskan transkripsi Groq Whisper serta padanan teks huruf Arab ternormal — **bukan** enjin analisis fonetik akustik makhraj bertauliah.

5. **Privasi Modul Tahlil, Doa Arwah & Studio Poster:** Senarai nama arwah peribadi dan nota dedikasi dalam modul **Tahlil & Doa Arwah** (`Ibadah` → subtab `Tahlil`) disimpan **100% secara lokal dalam `localStorage` peranti pengguna** (`qp-tahlil-arwah-list`, `qp-tahlil-pronoun`) dan tidak dihantar ke pelayan. Penjanaan imej PNG **Studio Poster Ayat & Doa Arwah** (termasuk foto latar pilihan pengguna) turut diproses 100% di sisi klien menggunakan HTML5 Canvas. Rujuk [PRIVACY.md](./PRIVACY.md) untuk perincian dasar privasi.

---

## 5. Rujukan Silang Dokumentasi Tadbir Urus

- **Modul Tahlil & Doa Arwah:** Boleh diakses melalui tab `Ibadah` → subtab `Tahlil` (`src/components/quranpulse/tabs/ibadah/TahlilView.tsx` & `src/lib/tahlil-data.ts`) dengan sokongan mod Ringkas & Lengkap, pilihan kata ganti Arab (`Lelaki` / `Perempuan` / `Jamak`), *Wake Lock*, dan perkongsian poster doa arwah berwatermark rasmi QuranPulse.
- **Dasar Privasi (`PRIVACY.md`):** Rujuk [PRIVACY.md](./PRIVACY.md) bagi jaminan simpanan lokal (*local-first*), pengendalian senarai nama arwah/nota doa, dan ketiadaan penjejakan iklan pihak ketiga.
- **Pengesahan Kandungan & Syariah:** Rujuk [docs/SHARIAH-AND-CONTENT-VERIFICATION.md](./docs/SHARIAH-AND-CONTENT-VERIFICATION.md) bagi protokol semakan sumber teks Al-Quran, susunan Tahlil & Doa Arwah, rujukan e-Fatwa Malaysia, waktu solat JAKIM, serta penafian wajib Ustaz AI.
- **Garis Panduan Jenama & Watermark Poster:** Rujuk [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md) bagi spesifikasi watermark rasmi pada setiap poster ayat dan doa arwah yang dikongsi.

---

## 6. Rujukan Utama & Dalil (Al-Quran, Hadis, Fiqh & Enakmen)

1. **Al-Quran — Surah Ali-Imran (3:92):**
   - Menekankan bahawa kebaikan sempurna tidak akan dicapai sehingga seseorang menafkahkan sebahagian daripada harta yang dicintainya.
2. **Hadis Saidina Umar al-Khattab R.A. — *Sahih al-Bukhari* (2772):**
   - Prinsip asas wakaf dalam Islam: menahan pokok harta (*asl*) dan menyedekahkan hasilnya/manfaatnya (*manfa'ah*).
3. **Hadis Abu Hurairah R.A. — *Sunan Ibn Majah* (242):**
   - Tujuh amalan yang terus mengalirkan pahala selepas kematian, termasuk **mushaf Al-Quran yang diwariskan** dan ilmu bermanfaat yang diajarkan.
4. **Hadis Saidatina Aisyah R.Anha — *Sunan Ibn Majah* (2717):**
   - Panduan keharusan bersedekah / berbuat kebajikan bagi pihak ibu bapa yang telah meninggal dunia agar manfaat dan ganjarannya sampai kepada si mati.
5. **Athar Ibn al-Mubarak — *Muqaddimah Sahih Muslim* (1/16):**
   - Kepentingan isnad dan ketepatan rujukan dalam penyampaian ilmu agama.
6. **Takrif Mazhab Syafi'i:**
   - *Mughni al-Muhtaj* (2/376) — al-Khatib al-Syarbini.
   - *Nihayah al-Muhtaj* (6/92) — al-Ramli.
7. **Rujukan Kontemporari Malaysia (Pautan Rasmi):**
   - Pejabat Mufti Wilayah Persekutuan — ***Al-Kafi #647*** (perbahasan wakaf harta intelek, perisian dan manfaat digital).
   - **Enakmen Wakaf (Terengganu) 2016** — kerangka tadbir urus wakaf di negeri Terengganu di bawah kawal selia MAIDAM.
   - Dr. Zulkifli Mohamad Al-Bakri — **Siri #1542** (17 Mei 2023), *Wakaf Al-Quran Bagi Bapa Yang Telah Meninggal Dunia* *(panduan ilmiah, bukan fatwa rasmi negeri)*: <https://zulkiflialbakri.com/artikel/wakaf-al-quran-bagi-bapa-yang-telah-meninggal-dunia>

---

*Disediakan untuk `QuranPulseBeta7` (`GangNiaga/QuranPulse`) — 27 Disember 2026 (kemas kini rujukan silang Tahlil, Privasi & Pengesahan Syariah: 28 Disember 2026).*
*Dokumen ini ialah piagam manfaat digital dan panduan pendidikan, bukan instrumen pewakafan undang-undang rasmi atau fatwa negeri. Untuk pewakafan rasmi, sila rujuk MAIN negeri masing-masing.*
