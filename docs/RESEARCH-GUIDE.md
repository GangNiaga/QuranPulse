# Panduan Penyelidikan Pesaing & Pengesahan Produk — QuranPulse

> **Tarikh Kemas Kini:** 28 Disember 2026
> **Tujuan:** Metodologi penyelidikan lapangan yang objektif, berulang, dan berasaskan bukti (*OBSERVED vs NOT TESTED*) untuk menanda aras QuranPulse terhadap 6 pesaing utama global & serantau serta pesaing niche Malaysia.
> **Rujukan Berkaitan:** [COMPETITIVE-ANALYSIS.md](COMPETITIVE-ANALYSIS.md) · [../PRD.md](../PRD.md) · [../ROADMAP.md](../ROADMAP.md)

---

## 1. Prinsip Penyelidikan Berasaskan Bukti

Untuk mengelakkan andaian lapuk atau tuntutan berlebihan dalam pembangunan produk:
1. **Pisahkan `OBSERVED` daripada `NOT TESTED`:** Catat versi aplikasi, tarikh ujian, dan peranti (Android/iOS/Web) bagi setiap penemuan.
2. **Bandingkan Terhadap Realiti Codebase:** Jangan tanda ciri QuranPulse sebagai "Lengkap" hanya kerana fail UI wujud — uji aliran penuh (termasuk keadaan offline, tanpa kunci API luar, dan skrin kecil `360×800`).
3. **Semak Model Privasi & Monetisasi Secara Langsung:** Catat kekerapan iklan, kebenaran peranti yang diminta (lokasi latar belakang, penjejak), serta ciri yang dikunci di sebalik langganan.
4. **Dengar Suara Pengguna Malaysia:** Ulasan 1–2 bintang di Google Play / App Store Malaysia sering mendedahkan punca sebenar pengguna meninggalkan aplikasi pesaing (iklan, azan tidak berbunyi, bateri cepat habis, data JAKIM tidak tepat).

---

## 2. Senarai Pesaing Wajib Uji (Kohort Penanda Aras 2026/2027)

### Kohort A — 6 Pesaing Teras Strategik (Wajib Diuji Setiap Suku Tahun)
| # | Pesaing | Fokus Penanda Aras Utama | Platform Ujian |
|---|---|---|---|
| **1** | **Quran.com** | Standard emas teks/tafsir, multi-terjemahan, ad-free non-profit, kelajuan web Next.js & audio offline | Web, Android, iOS |
| **2** | **Tarteel AI** | Latensi & ketepatan *Memorization Mistake Detection*, *Hide-Verse*, carian suara, sempadan langganan (~$9.99–$12.99/bln) | Android, iOS |
| **3** | **Muslim Pro** | Kelengkapan super-app harian, kestabilan notifikasi azan latar belakang, Qalbox, beban iklan tier percuma & isu privasi | Android, iOS |
| **4** | **TheNoor** | Pengalaman UI moden Malaysia/SEA, tema Paper, *Khatam Planner*, zon JAKIM, serta sekatan tier Pro | Android, iOS |
| **5** | **QalbyApp** | Aliran tabiat rohani, *E-Journal*, pengalaman keluarga, dan pendekatan *Privacy-First* (proses lokal) | Android, iOS |
| **6** | **Quranly** | Rekaan psikologi tabiat bacaan harian, gamifikasi, peringatan tidak menghukum, dan pengekalan harian | Android, iOS |

### Kohort B — Pesaing Niche Malaysia (Semakan Separuh Tahun)
| # | Pesaing | Fokus Penanda Aras |
|---|---|---|
| **7** | **Smart Quran (JAKIM)** | Kepatuhan teks rasmi Akta 326 & susun atur Mushaf Madinah |
| **8** | **Al Quran Melayu** | Pengurus muat turun audio offline, transliterasi Rumi, jadual Imsakiyah |
| **9** | **Pintas Iqra (FAQEH)** | Struktur pedagogi Iqra & rekod tasmik guru/ibu bapa |
| **10** | **QariAI / Qara'a** | Tahap ketepatan maklum balas tajwid fonemik/AI |

---

## 3. Protokol Pengujian 5 Langkah (30 Minit Per Pesaing)

### Langkah 1: Penemuan & Kata Kunci Kedai Aplikasi (Malaysia)
Semak kedudukan 10 teratas di Google Play Store & Apple App Store (rantau Malaysia):
- **Al-Quran & Tafsir:** `al quran melayu`, `quran app`, `quran offline`, `mushaf digital`, `quran tajweed`
- **Iqra & Kanak-Kanak:** `iqra digital`, `belajar mengaji`, `belajar iqra 1-6`, `huruf hijaiyah`
- **Ibadah & Tradisi MY:** `waktu solat jakim`, `tahlil doa arwah`, `kiblat malaysia`, `azan malaysia`
- **AI & Hafazan:** `ai quran`, `quran memorization`, `tajweed ai`, `hafazan quran`

### Langkah 2: Ujian Fungsi & Geseran (*Friction Audit*)
Jalankan senarai semak ini pada peranti fizikal sebenar (elakkan emulator semata-mata):
1. **Onboarding & Privasi (0–3 minit):** Adakah wajib daftar akaun? Berapa banyak kebenaran peranti diminta? Adakah iklan muncul dalam 60 saat pertama?
2. **Bacaan & Mod Luar Talian (3–10 minit):** Hidupkan *Airplane Mode* selepas cuba muat turun 1 surah + audio. Adakah teks & audio benar-benar berjalan tanpa internet?
3. **Ciri Khusus Malaysia (10–18 minit):** Semak ketepatan waktu solat dengan portal rasmi e-Solat JAKIM; semak sokongan Iqra 1–6 dan Tahlil/Doa Arwah.
4. **Ciri AI & Perkongsian (18–25 minit):** Uji kelajuan & ketepatan suara AI (jika ada) serta kualiti imej apabila berkongsi ayat/doa ke WhatsApp Status.
5. **Kos Sebenar (25–30 minit):** Catat harga RM/USD bulanan/tahunan dan senaraikan ciri asas yang dikunci.

### Langkah 3: Templat Kad Skor Pesaing (Salin Untuk Setiap Sesi Ujian)

```markdown
## Kad Penilaian Pesaing: [Nama App]
- **Tarikh Ujian:** YYYY-MM-DD
- **Versi App & OS:** vX.Y.Z (Android / iOS / Web)
- **Model Harga:** Percuma / Freemium (RM___/bln) / Non-Profit
- **Iklan (Tier Percuma):** Tiada / Ringan / Mengganggu
- **Privasi & Akaun:** Boleh guna tanpa akaun? [Ya/Tidak] · Penjejak/kebenaran mencurigakan? [Catatan]

### Bukti Ciri (`OBSERVED`)
- [ ] Al-Quran 114 surah + Terjemahan BM (Basmeih / lain)
- [ ] Audio Mushaf Offline Penuh Per Qari (diuji dalam Airplane Mode)
- [ ] Pengecaman Bacaan / Tajwid AI Masa-Nyata (tanpa kunci API pengguna)
- [ ] Modul Iqra 1–6 Malaysia
- [ ] Waktu Solat JAKIM 52 Zon + Azan Latar Belakang
- [ ] Tahlil & Doa Arwah (nama arwah & ganti nama dinamik)
- [ ] Studio Poster Ayat / Doa 1080p terus ke WhatsApp
- [ ] Pembantu AI Rujukan Fatwa / Hukum
- [ ] Penyelarasan Awan Pilihan Pengguna (Opt-In)
- [ ] Majlis Khatam / Tahlil Keluarga Berkumpulan

### 3 Kekuatan Utama (Apa Yang Mereka Buat Lebih Baik Dari QuranPulse)
1. ...
2. ...
3. ...

### 3 Kelemahan / Aduan Utama Pengguna (Dari Ujian + Ulasan 1–2 Bintang)
1. ...
2. ...
3. ...

### Implikasi Tindakan Untuk `ROADMAP.md`
- ...
```

### Langkah 4: Ujian Perbandingan Silang Terhadap 5 Jurang Utama QuranPulse
Setiap kali pusingan penyelidikan selesai, kemas kini status penutupan 5 jurang dalam [COMPETITIVE-ANALYSIS.md](COMPETITIVE-ANALYSIS.md) dan [../ROADMAP.md](../ROADMAP.md):
1. **Audio Offline Penuh:** Masa muat turun 1 juzuk/surah & saiz storan berbanding Quran.com dan Muslim Pro.
2. **Tajwid AI Tanpa API Luar:** Latensi & kadar ralat sebutan berbanding Tarteel AI.
3. **Kestabilan Natif Capacitor:** Ketepatan notifikasi azan latar belakang pada Android (Doze mode) & iOS berbanding Muslim Pro dan TheNoor.
4. **Sync Awan Pilihan Pengguna:** Kemudahan sandaran/pulih antara telefon lama & baharu tanpa melanggar prinsip *Privacy-First* (penanda aras QalbyApp).
5. **Kolaborasi Keluarga:** Pengalaman jemputan pautan pantas untuk majlis khatam & tahlil keluarga berbanding Quranly/TheNoor.

### Langkah 5: Kemas Kini Dokumen Kanonikal
Selepas setiap sesi penyelidikan bermakna:
1. Kemas kini jadual jurang di `docs/COMPETITIVE-ANALYSIS.md` dengan tarikh dan label `OBSERVED`.
2. Selaraskan keutamaan fasa di `ROADMAP.md` jika wujud perubahan besar pasaran.
3. Simpan tangkapan skrin ujian di luar repositori kod produksi (atau folder rujukan dalaman yang diabaikan git) supaya saiz repositori kekal ringan.

---

## 4. Sumber Rujukan Rasmi & Semakan Fakta Malaysia

Apabila menyemak kesahihan data pesaing atau QuranPulse sendiri, gunakan sumber rasmi ini:
- **Waktu Solat Rasmi Malaysia:** Portal e-Solat JAKIM (`e-solat.gov.my`) & API `waktusolat.app`.
- **Rujukan Fatwa & Irsyad:** Portal e-SMAF JAKIM & Pejabat Mufti Wilayah Persekutuan (`muftiwp.gov.my`).
- **Tadbir Urus Wakaf Tunai Rasmi:** Majlis Agama Islam Negeri (cth. MAIDAM `wakaf.maidam.gov.my`) & Yayasan Waqaf Malaysia (`gowakaf.ywm.gov.my`).
- **Standard Teks Al-Quran Malaysia:** Garis panduan Lembaga Pengawalan dan Pelesenan Pencetakan Al-Quran (LPPPQ / KDN) di bawah Akta 326.
