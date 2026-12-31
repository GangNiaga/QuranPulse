# Laporan Forensik Web `myhadith.islam.gov.my` & Strategi Menjadikan QuranPulse Keperluan Harian Rakyat Malaysia

> **Tarikh Audit:** 2026-12-28  
> **Sasaran Audit:** `https://myhadith.islam.gov.my/` (Portal MyHadith Rasmi JAKIM)  
> **Kaedah:** Pemeriksaan langsung pelayar (DOM, rangkaian, prestasi, respons mobile `360×800`, borang carian, dan halaman dalaman `/hadith/1018`, `/manhal/21`, `/jenis-hadith`, `/koleksi`, `POST /search`).

---

## 1. Dapatan Forensik Teknikal `myhadith.islam.gov.my` (`OBSERVED`)

### 1.1 Timbunan Teknologi & Prestasi
| Dimensi | Dapatan Empirikal (`OBSERVED`) |
| --- | --- |
| **Seni Bina** | Laravel Blade SSR (borang `POST /search` dengan CSRF `_token`) |
| **Frontend** | Bootstrap `5.3.0`, jQuery `3.7.1`, Select2, Swiper, `share-buttons.js`, Google Analytics `gtag.js` |
| **Public JSON API** | **Tiada dikesan** — semua halaman & carian dipulangkan sebagai HTML SSR |
| **Masa Muat Laman Utama** | **`12.6 saat`** (`12,613 ms` pada ujian langsung); halaman dalaman `1.9s–2.3s` |
| **Keupayaan PWA / Offline** | `hasManifest: false` (tiada Web App Manifest, tiada mod bacaan offline) |
| **Skala Penapis DOM** | `13` Koleksi, `99` Kitab, `219` Bab, `102` Perawi, `4` Status (`Sahih`, `Hasan`, `Dhaif`, `Maudhu`), `7` Tag |

### 1.2 Kekuatan Kandungan MyHadith JAKIM (Wajib Dicontohi & Diperluas)
1. **Struktur 4-Lapisan Setiap Hadis (`/hadith/{id}`):**
   - **Matan Arab berbaris + Takhrij Arab** (nombor hadis, kitab, penilaian ulama)
   - **Maksud Hadith (Bahasa Melayu)**
   - **Penghayatan Hadith** (poin praktikal bernombor 1, 2, 3 untuk kehidupan seharian)
   - **Maklumat Hadith** (Koleksi, Kitab, Bab, Perawi, Status)
2. **13 Koleksi Berautoriti + 4 Koleksi Kurasi Malaysia:**
   - 9 Kitab Induk (*Kutub Tis'ah*: Bukhari, Muslim, Abu Dawud, Tirmidzi, Nasaie, Ibnu Majah, Muwatta' Malik, Musnad Ahmad, Ad-Darimi)
   - 4 Koleksi Mesra Rakyat Malaysia: *Himpunan 40 Hadis Imam al-Nawawi + Ibn Rajab*, *SATU HARI SATU SUNNAH*, *Menelusuri Sunnah Hari Jumaat*, dan *Himpunan Hadith-Hadith Sahih Siri 1*.
3. **Seksyen `Manhal` (`/manhal/{id}` — Penjelasan Isu Hadis Viral & Bermusim):**
   - Menjawab isu yang benar-benar tular di WhatsApp rakyat Malaysia: *Puasa Bulan Rejab*, *Kesahihan Lafaz Azan Solat di Rumah*, *Penambahan Lafaz "Karim" dalam Doa Lailatul Qadar*, *Sunnah Bersahur*.
4. **Pendidikan Klasifikasi Hadis (`/jenis-hadith`) & Glosari (`/glosari`):**
   - Mendidik orang awam membezakan *Sahih*, *Hasan*, *Dhaif*, dan *Maudhu'* (*palsu*) supaya masyarakat mengamalkan *tabayyun*.

### 1.3 Kelemahan UX & Data MyHadith (`OBSERVED` — Peluang Keunggulan QuranPulse)
1. **Masa Muat Perlahan (`12.6s`) & Tiada Offline/PWA:** Pengguna di masjid/surau atau capaian perlahan sukar menyemak hadis dengan pantas.
2. **Carian `POST /search` Tidak Boleh Dikongsi URL:** Pautan carian tidak kekal dalam query string (`?q=...`), menyukarkan perkongsian terus ke WhatsApp.
3. **Kebersihan Data & Penapis:**
   - Tag pembangunan tertinggal di produksi (`testing`, `testtag`, `imatest`, `is_published`).
   - Duplikasi nama kitab & perawi (*Kitab Puasa* berulang 5 kali; *Abu Hurairah* wujud dengan 3 variasi ejaan; typo ejaan Arab `حدبث غريب`).
4. **Tiada Audio Matan Hadis (`hasAudio: 0`) & Tiada Kongsi Poster WhatsApp:** Butang kongsi hanya pautan teks ke Facebook/Twitter — tiada poster bergambar untuk WhatsApp Status / grup keluarga.

---

## 2. Cadangan Penambahbaikan Langsung ke QuranPulse (Mengatasi MyHadith)

| # | Penambahbaikan pada QuranPulse | Mengapa Lebih Mesra Pengguna & Efisien |
| --- | --- | --- |
| **1** | **Naik Taraf `HadithView` → "Semak & Penghayatan Hadis"** | Paparkan 4 lapisan lengkap (Matan Arab, Terjemahan BM, **Status Lencana Warna**: Hijau `Sahih` / Biru `Hasan` / Amber `Dhaif` / Merah `Maudhu'`, dan **Penghayatan Praktikal**), lengkap dengan carian pantas `<50ms` offline + URL boleh kongsi (`?tab=ibadah&view=hadith&q=...`)! |
| **2** | **Ciri "Semak Hadis Viral / Tabayyun" (Inspirasi `/manhal` + Ustaz AI)** | Ruang khas *Tampal Mesej WhatsApp* untuk menyemak hadis/petikan tular (cth. isu Rejab, Syaaban, Ramadhan, Jumaat, amalan harian) dengan rujukan pautan rasmi `myhadith.islam.gov.my` & Pejabat Mufti WP — membantu masyarakat hentikan sebaran hadis palsu! |
| **3** | **Kongsi Poster Hadis Sahih Berwatermark Rasmi `QURANPULSE`** | Sambungkan `HadithView` terus ke `VersePosterModal` sedia ada! Pengguna boleh jana poster Hadis Sahih (termasuk lencana status *Sahih* + sumber *Riwayat Bukhari/Muslim* + watermark `QURAN PULSE`) dalam 1 klik untuk WhatsApp Status! |
| **4** | **Koleksi "1 Hari 1 Sunnah" & "Sunnah Hari Jumaat" Automatik** | Pada setiap hari Jumaat, `HomeTab` memaparkan kad khas automatik: *Surah Al-Kahfi* + *Selawat Jumaat* + *Sunnah Hari Jumaat* + *Khutbah JAKIM* + *Waktu Zohor/Jumaat zon pengguna*. |
| **5** | **Kamus Mini Jenis Hadis & Glosari 1-Ketik** | Apabila pengguna menekan lencana `Sahih` / `Hasan` / `Dhaif` / `Maudhu'`, muncul penerangan 2 baris yang jelas dan bebas jargon. |

---

## 3. Strategi Menjadikan QuranPulse "Keperluan Wajib" Rakyat Malaysia (Bukan Sekadar Kemahuan)

Aplikasi yang sekadar "bagus" hanya dipasang bila ingat (kemahuan). Aplikasi yang menjadi **keperluan harian (*utility habit loop*)** mesti menyelesaikan **titik sakit harian sebenar keluarga Muslim di Malaysia** dalam `<3 saat`, tanpa iklan, dan tanpa bayaran terkunci:

### 5 Tonggak Utama "Keperluan" Rakyat Malaysia
1. **Keperluan #1 — "Rujukan Pantas 5 Kali Sehari" (Zero-Friction Utility):**
   - **Waktu Solat JAKIM Tepat + Countdown + Widget/PWA Skrin Utama:** Orang Malaysia buka telefon setiap hari untuk tahu *bila Maghrib/Subuh/Imsak/Berbuka* ikut zon rasmi negeri mereka.
   - **Mod Musafir & Pengesan Zon Automatik:** Auto-tukar zon JAKIM apabila merentas negeri (cth. KL → Kelantan / Johor / Sabah) + panduan ringkas Solat Jamak & Qasar berdasarkan jarak GPS!
2. **Keperluan #2 — "Benteng Tabayyun Grup WhatsApp Keluarga":**
   - Setiap minggu rakyat Malaysia menerima mesej hadis/amalan/doa viral di WhatsApp keluarga dan tidak pasti sahih atau palsu.
   - Dengan **Semak Hadis & Fatwa Malaysia (1-Klik Tampal → Jawapan + Sumber Rasmi JAKIM/Mufti WP)**, QuranPulse menjadi rujukan pertama sebelum mereka *forward* ke grup keluarga!
3. **Keperluan #3 — "Teman Majlis Keluarga & Saat Genting" (Tahlil, Yasin, Doa Harian & Jenazah):**
   - Apabila berlaku kematian, kenduri tahlil malam Jumaat, atau ziarah kubur — keluarga Malaysia **terdesak mencari buku Yasin & Tahlil** di telefon!
   - Modul **Tahlil & Doa Arwah** (dengan nama arwah keluarga yang tersimpan + Wake Lock skrin tak padam + Surah Yasin 1-klik + Poster Al-Fatihah) menjadikan QuranPulse aplikasi yang **wajib ada di telefon setiap ahli keluarga** dan dikongsi secara organik setiap kali ada majlis tahlil!
4. **Keperluan #4 — "Guru Mengaji Anak di Rumah" (Iqra 1–6 Digital Malaysia):**
   - Ibu bapa bekerja di Malaysia perlukan alat bantu mengulang kaji **Iqra 1–6** bersama anak setiap malam selepas Maghrib tanpa iklan YouTube yang melalaikan.
   - Profil kemajuan anak (`Kanak-kanak` vs `Dewasa`) + audio sebutan huruf + makhraj + penjejak halaman Iqra menjadikan QuranPulse keperluan wajib setiap rumah tangga yang ada anak kecil!
5. **Keperluan #5 — "Enjin Sebaran Organik Melalui Poster Berwatermark Rasmi":**
   - Setiap pagi, Jumaat, Ramadhan, dan hari raya, rakyat Malaysia gemar berkongsi **Ayat Al-Quran, Hadis Sahih, dan Doa Arwah** di **WhatsApp Status & Instagram Story**.
   - Studio Poster 1080p berwatermark rasmi **`QURAN PULSE · نبض القرآن`** menukarkan setiap perkongsian pengguna menjadi saluran penyebaran semula jadi (*organic word-of-mouth*) dengan kos pemasaran organik!

### Enjin Pertumbuhan Khusus Malaysia (Tanpa Iklan & Tanpa Gangguan)
- **Kalendar Bermusim Automatik Malaysia:** Tukar fokus halaman utama mengikut musim — *Ramadhan* (Imsak/Berbuka/Tadarus 30 Juz/Doa Berbuka/Lailatul Qadar), *Zulhijjah* (Takbir Raya/Puasa Arafah), *Hari Jumaat* (Al-Kahfi/Khutbah/Sunnah Jumaat), dan *Cuti Sekolah* (Kempen Khatam & Iqra Anak).
- **100% Teras Percuma + Privacy-First (Anti-Iklan & Anti-Jual Data):** Selepas kebimbangan masyarakat terhadap iklan tidak sopan dan kebocoran data lokasi pada aplikasi komersial, polisi **0 iklan + data lokal + sumber JAKIM/Mufti WP** menjadi kelebihan kepercayaan terbesar di Malaysia.
- **Pautan Kongsi Mesra Keluarga (Deep-Link):** Setiap surah, ayat, tahlil, dan hadis mempunyai pautan bersih (`/?tab=ibadah&view=tahlil`, `/?tab=quran`, dll.) supaya nenek, ibu bapa, dan anak muda boleh terus buka bahagian tepat daripada satu klik di WhatsApp.

