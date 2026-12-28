# Analisis Pesaing & Penempatan Strategik — QuranPulse (`Beta 7`)

> **Tarikh Semakan:** 28 Disember 2026
> **Kaedah Pengesahan:** Semakan langsung kod sumber `G:\PROJECT-8\QuranPulseBeta7\src\`, `public/sw.js`, `WAQF.md`, dan sejarah commit sehingga `e083dfe` (*OBSERVED*). Profil pesaing berdasarkan ciri umum produk stabil yang diketahui secara terbuka; item yang memerlukan ujian peranti terkini ditandakan dalam [RESEARCH-GUIDE.md](RESEARCH-GUIDE.md).
>
> **Prinsip Kejujuran:** Dokumen ini memisahkan secara tegas antara **apa yang benar-benar berfungsi hari ini (`OBSERVED`)** dengan **jurang sebenar yang belum siap (`GAP`)**. Dakwaan lama bahawa kesemua 12 ciri AI/Hafazan telah "lengkap 100%" diperbetulkan di sini mengikut realiti kod sumber.

---

## 1. Ringkasan Eksekutif

Pasaran aplikasi Al-Quran dan gaya hidup Muslim sangat matang dan padat dengan produk berkualiti tinggi. **QuranPulse** tidak perlu mengalahkan semua pesaing dalam semua dimensi sekaligus. Sebaliknya, kekuatan unik QuranPulse terletak pada **gabungan 8 tiang khusus Malaysia yang sukar ditemui serentak dalam satu aplikasi percuma tanpa iklan**:

1. **100% teras percuma tanpa iklan** (tiada *paywall* bacaan, tiada iklan pop-up).
2. **Privacy-First simpanan lokal** (tiada paksaan akaun, pemprosesan poster & senarai arwah di peranti).
3. **JAKIM e-Solat 52 zon lengkap + Kompas Kiblat** dengan penanda fallback jujur (`isFallback`).
4. **Modul Iqra 1–6 lengkap Malaysia** beserta latihan Makhraj, huruf bersambung, Ikhfa/Iqlab & Lam Jalalah.
5. **Modul Tahlil & Doa Arwah** (13 langkah, mod Ringkas/Lengkap, senarai nama arwah tersuai, ganti nama Arab dinamik `لَهُ / لَهَا / لَهُمْ`).
6. **Studio Poster Ayat & Doa Arwah** (Canvas PNG 1080p dalam 3 nisbah aspek & 6 tema, berwatermark rasmi **QURANPULSE**, sedia kongsi terus ke WhatsApp/Sosial).
7. **Ustaz AI berpandukan e-Fatwa RAG** (sitasi berstruktur tempatan apabila sepadan, 3 tahap kedalaman, penafian rasmi JAKIM).
8. **Wakaf Manfaat Digital & Dedikasi Telus** (pemisahan jelas wakaf manfaat vs infaq operasi Laluan A + rujukan rasmi MAIDAM/YWM).

Pada masa yang sama, QuranPulse masih mempunyai **5 jurang nyata** berbanding peneraju industri:
1. Audio mushaf offline penuh per qari.
2. Pengecaman bacaan tajwid masa-nyata tanpa kebergantungan kunci API luar.
3. Pakej natif App Store & Google Play (Capacitor) termasuk azan latar belakang & widget.
4. Penyelarasan akaun awan (Supabase) pilihan pengguna (*opt-in* penuh merentas peranti).
5. Majlis khatam / tahlil keluarga berkumpulan.

---

## 2. Matriks Perbandingan Mendalam (6 Pesaing Teras vs QuranPulse)

Petunjuk: ✅ **Wujud & Matang** · 🟡 **Separa / Asas / Bersyarat** · ❌ **Tiada**

| Dimensi / Ciri | **QuranPulse** *(OBSERVED)* | **Quran.com** | **Tarteel AI** | **Muslim Pro** | **TheNoor** | **QalbyApp** | **Quranly** |
|---|---|---|---|---|---|---|---|
| **Model Monetisasi** | 100% teras percuma, tanpa iklan, infaq sukarela telus | Non-profit, percuma, tanpa iklan | Freemium; AI teras berbayar (~$9.99–$12.99/bln) | Freemium; iklan agresif pada tier percuma + langganan Premium | Freemium (tier Pro / ekosistem gaya hidup) | Freemium / sokongan komuniti, fokus tanpa gangguan | Freemium / langganan ciri tabiat penuh |
| **Privasi & Storan** | ✅ *Privacy-First* lokal dahulu; tiada penjejak iklan | ✅ Sangat baik, terbuka, tanpa iklan | 🟡 Akaun awan untuk sejarah & audio bacaan | ❌ Sejarah kebimbangan privasi data lokasi pihak ketiga | 🟡 Model akaun komersial serantau | ✅ Penekanan kuat *Privacy-First* & proses lokal | 🟡 Akaun untuk streak & sync |
| **Teks, Tafsir & Terjemahan** | 🟡 Uthmani + BM (Basmeih) + EN; tafsir asas API | ✅ **Standard emas**: 50+ terjemahan, pelbagai kitab tafsir, morfologi | ✅ Mushaf berbilang skrip + fokus hafazan | ✅ Pelbagai terjemahan & audio matang | ✅ Al-Quran + terjemahan serantau + tema Paper | 🟡 Bacaan teras & renungan harian | 🟡 Fokus bacaan harian berstruktur |
| **Audio Offline Penuh Per Qari** | ❌ Stream CDN + cache SW separa *(GAP)* | ✅ Muat turun penuh | ✅ Sokongan offline baik | ✅ Pengurus muat turun matang | ✅ Audio qari + muat turun | 🟡 Terhad | 🟡 Terhad |
| **AI Bacaan / Tajwid Masa-Nyata** | 🟡 Ada UI & `/api/asr`, tetapi bergantung kunci Groq Whisper + teks ternormal *(GAP)* | ❌ Tiada AI suara | ✅ **Peneraju industri**: MMD live, *hide-verse*, carian suara matang | ❌ Tiada AI bacaan | ❌ Tiada AI bacaan | ❌ Tiada AI bacaan | ❌ Tiada AI bacaan |
| **Modul Iqra 1–6 Malaysia** | ✅ **6 buku + Makhraj + latihan interaktif** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Waktu Solat JAKIM 52 Zon + Kiblat** | ✅ **52 zon JAKIM + Kiblat sfera** | ❌ | ❌ | 🟡 Waktu solat global + azan natif | ✅ Zon Malaysia/SEA + UI moden | ✅ Waktu solat & ibadah | ❌ |
| **Tahlil & Doa Arwah (Dinamik)** | ✅ **13 langkah, Ringkas/Lengkap, nama arwah, `لَهُ/لَهَا/لَهُمْ`** | ❌ | ❌ | ❌ *(doa umum sahaja)* | ❌ *(doa umum sahaja)* | ❌ *(fokus E-Journal/doa)* | ❌ |
| **Studio Poster 1080p (Ayat & Doa)** | ✅ **Canvas 1080p lokal, 3 nisbah, 6 tema, watermark QURANPULSE** | 🟡 Kongsi teks/kad asas | ❌ | 🟡 Kad inspirasi | 🟡 Kongsi petikan asas | 🟡 Kad inspirasi | 🟡 Kongsi kemajuan |
| **Ustaz AI + Rujukan e-Fatwa** | 🟡 **RAG tempatan (12 entri) + 3 tahap + penafian JAKIM** *(perlu kunci LLM)* | ❌ | ❌ | 🟡 Ask AiDeen (AI umum) | ❌ | ❌ | ❌ |
| **Tabiat, Gamifikasi & Khatam** | 🟡 XP, streak, cabaran, SRS asas, Khatam tracker | 🟡 Matlamat bacaan | ✅ Analitik hafazan & matlamat | 🟡 Quests & tracker | ✅ Khatam planner kemas | ✅ Tabiat rohani & E-Journal | ✅ **Peneraju tabiat bacaan** & gamifikasi |
| **Platform Natif (iOS/Android)** | 🟡 PWA live + scaffold Capacitor; belum terbit rasmi di Store *(GAP)* | ✅ Web (Next.js open-source) + iOS + Android | ✅ iOS + Android natif | ✅ iOS + Android + Widget + Watch | ✅ iOS + Android natif | ✅ iOS + Android natif | ✅ iOS + Android natif |
| **Wakaf & Ketelusan Syariah** | ✅ **Piagam `WAQF.md` + WakafView telus + rujukan MAIN/YWM** | ✅ Non-profit telus | ❌ Komersial VC | ❌ Komersial | 🟡 Saluran infaq dalam app | 🟡 Fokus amanah komuniti | ❌ Komersial |

---

## 3. Analisis Mendalam Per Pesaing Teras

### 3.1 Quran.com
- **Profil:** Projek *non-profit* sumber terbuka (termasuk ekosistem web Next.js), percuma sepenuhnya tanpa iklan, menjadi rujukan standard emas global untuk teks Al-Quran, morfologi perkataan, multi-terjemahan (50+ bahasa), dan pelbagai kitab tafsir muktabar.
- **Apa Yang Mereka Buat Lebih Baik:**
  - Kualiti teks, pelbagai skrip (Uthmani/IndoPak), morfologi nahu per perkataan, dan kekayaan kitab tafsir.
  - Aplikasi natif + web pantas dengan sokongan muat turun audio offline penuh.
- **Di Mana QuranPulse Berbeza & Unggul:**
  - QuranPulse dibina khusus untuk rutin harian Muslim Malaysia: **Iqra 1–6**, **JAKIM e-Solat 52 zon + Kiblat**, **Tahlil & Doa Arwah dinamik**, **Studio Poster 1080p**, dan **Ustaz AI berpandukan e-Fatwa**.
- **Pengajaran Untuk QuranPulse:** Kekalkan etos *non-profit/wakaf* tanpa iklan seperti Quran.com, dan tingkatkan kekayaan tafsir Melayu serta pengurus muat turun audio offline.

### 3.2 Tarteel AI
- **Profil:** Peneraju pasaran global bagi hafazan Al-Quran berasaskan AI dengan pengecaman bacaan masa-nyata (*Memorization Mistake Detection*), mod sorok ayat (*Hide-Verse*), carian suara ayat, dan analitik kesilapan terperinci. Model perniagaan bergantung kepada langganan berbayar (sekitar ~$9.99–$12.99/bulan).
- **Apa Yang Mereka Buat Lebih Baik:**
  - Ketepatan pengecaman suara masa-nyata dengan latensi rendah untuk hafazan berpanjangan tanpa perlu pengguna menyediakan kunci API sendiri.
  - Sejarah kesilapan per perkataan, main semula rakaman kesilapan, dan pelan hafazan matang.
- **Di Mana QuranPulse Berbeza & Unggul:**
  - Teras QuranPulse 100% percuma (tiada halangan harga RM45–RM60/bulan bagi pelajar dan keluarga Malaysia).
  - Menawarkan pendidikan asas sebelum hafazan (**Iqra 1–6**) serta keperluan ibadah harian (Solat JAKIM, Tahlil, Poster, Ustaz AI).
- **Realiti Jujur (`OBSERVED` vs `GAP`):** Walaupun `QuranPulseBeta7` sudah mempunyai komponen `RealTimeMistakeDetector.tsx`, `TajweedAnalyzerUI.tsx`, dan `/api/asr`, enjinnya hari ini bergantung pada API luaran (Groq Whisper) serta perbandingan rentetan Arab ternormal. Untuk menyaingi Tarteel secara mampan tanpa kos API tinggi, QuranPulse memerlukan model ASR/fonemik *on-device* atau gerbang inferens bebas-kunci pada masa hadapan.

### 3.3 Muslim Pro
- **Profil:** Super-app harian Muslim paling terkenal di dunia (waktu solat, azan, kiblat, Al-Quran, pencari masjid/halal, dan penstriman Qalbox). Namun, tier percuma sering dikritik kerana iklan mengganggu dan sejarah kebimbangan privasi data lokasi pihak ketiga.
- **Apa Yang Mereka Buat Lebih Baik:**
  - Kematangan aplikasi natif Android/iOS: notifikasi azan latar belakang yang stabil, widget skrin utama, pengurus muat turun audio offline, dan pencari masjid/halal berasaskan GPS.
- **Di Mana QuranPulse Berbeza & Unggul:**
  - **Sifar iklan & sifar kebimbangan jualan data** (*Privacy-First* simpanan lokal).
  - Antara muka tenang (*Calm OLED*) yang fokus kepada ibadah, bukan katalog hiburan/promosi bertimbun.
  - Modul tempatan Malaysia yang jauh lebih mendalam (Iqra 1–6, Tahlil & Doa Arwah, Wakaf telus).
- **Pengajaran Untuk QuranPulse:** Untuk memenangi pengguna harian yang berpindah daripada Muslim Pro, keutamaan praktikal terbesar ialah **pakej natif Capacitor (Play Store & App Store)** supaya notifikasi azan latar belakang dan penggunaan luar talian benar-benar setanding.

### 3.4 TheNoor
- **Profil:** Super-app gaya hidup Muslim serantau Malaysia/Asia Tenggara dengan rekaan UI moden, tema bacaan *Paper* yang selesa mata, *Khatam Planner*, waktu solat Malaysia, dan peluasan ke ekosistem komersial/tier Pro.
- **Apa Yang Mereka Buat Lebih Baik:**
  - Pengalaman aplikasi natif yang digilap rapi, *Khatam Planner* yang intuitif, serta pengiktirafan jenama arus perdana di Malaysia.
- **Di Mana QuranPulse Berbeza & Unggul:**
  - Teras 100% percuma tanpa iklan dan tanpa pagar langganan Pro untuk fungsi ibadah utama.
  - Kekuatan tersendiri pada **Iqra 1–6**, **Tahlil & Doa Arwah berstruktur (nama arwah + ganti nama Arab dinamik)**, **Studio Poster 1080p berwatermark**, dan **Ustaz AI e-Fatwa**.
  - Piagam Wakaf Manfaat Digital (`WAQF.md`) yang secara jujur memisahkan infaq operasi daripada wakaf tunai berdaftar.
- **Pengajaran Untuk QuranPulse:** Pertimbangkan tema bacaan cerah selembut kertas (*Makkah Parchment* sudah wujud dalam tema poster/UI) dan perhalusi aliran *Khatam Planner* termasuk mod berkumpulan keluarga.

### 3.5 QalbyApp
- **Profil:** Aplikasi kerohanian yang menumpukan kepada pembentukan tabiat rohani, *E-Journal* refleksi diri, nilai kekeluargaan, dan pendirian tegas terhadap **Privacy-First / pemprosesan lokal** tanpa menjejaki pengguna secara invasif.
- **Apa Yang Mereka Buat Lebih Baik:**
  - Kedalaman naratif gaya hidup rohani, *E-Journal* peribadi, dan penceritaan jenama privasi yang konsisten merentas aplikasi natif.
- **Di Mana QuranPulse Berbeza & Unggul:**
  - Berkongsi etos *Privacy-First* lokal, tetapi QuranPulse meluaskan manfaat terus kepada **kemahiran bacaan (Iqra 1–6)**, **amalan tradisi keluarga Malaysia (Tahlil & Doa Arwah)**, **alat dakwah visual (Studio Poster 1080p)**, dan **rujukan hukum Malaysia (JAKIM + e-Fatwa RAG)**.
- **Pengajaran Untuk QuranPulse:** Pastikan penyelarasan akaun awan (Supabase) masa depan kekal **pilihan pengguna (*opt-in*)** agar identiti *Privacy-First* tidak pernah terhakis.

### 3.6 Quranly
- **Profil:** Aplikasi berfokuskan pembentukan tabiat (*habit-building*) bacaan Al-Quran harian menerusi rekaan gelung tingkah laku, konsistensi harian, sasaran boleh dicapai, dan gamifikasi.
- **Apa Yang Mereka Buat Lebih Baik:**
  - Fokus tajam tanpa gangguan untuk memastikan pengguna kembali membaca setiap hari (psikologi tabiat, peringatan pintar, cabaran bacaan).
- **Di Mana QuranPulse Berbeza & Unggul:**
  - QuranPulse menyepadukan asas gamifikasi (XP, streak, cabaran harian, penjejak hafazan) bersama ekosistem penuh (Iqra, Solat JAKIM, Tahlil, Poster, Ustaz AI) tanpa perlu memasang 3–4 aplikasi berasingan.
- **Pengajaran Untuk QuranPulse:** Elakkan notifikasi menghukum (*guilt-tripping*); bina gelung konsistensi yang tenang (*"Teruskan dari Ayat 12"*) serta majlis khatam keluarga yang memupuk istiqamah bersama.

---

## 4. Konteks Tambahan Pesaing Niche Malaysia

Selain 6 pesaing teras di atas, 2 rujukan tempatan wajar dipantau sebagai penanda aras kepatuhan & sekolah:
- **Smart Quran (JAKIM):** Kekuatan utamanya ialah teks Al-Quran yang disahkan rasmi bawah **Akta Percetakan Teks Al-Qur'an 1986 (Akta 326)** dengan susun atur Mushaf Madinah. Ini kekal sebagai penanda aras kredibiliti jangka panjang bagi QuranPulse.
- **Al Quran Melayu / Pintas Iqra (FAQEH):** Menunjukkan permintaan tinggi di Malaysia untuk pengurus muat turun audio offline, transliterasi Rumi bagi pemula, serta rekod tasmik berstruktur bagi guru/ibu bapa.

---

## 5. Audit Jujur: Kekuatan Semasa (`OBSERVED`) vs Jurang Keutamaan (`GAP`)

### A. Kekuatan Terbukti Hari Ini (`OBSERVED` dalam Codebase `e083dfe`)
| # | Kekuatan | Bukti Fail Sumber |
|---|---|---|
| 1 | **100% Teras Percuma Tanpa Iklan** | `WAQF.md`, tiada SDK iklan dalam `package.json` |
| 2 | **Privacy-First Simpanan Lokal** | Zustand/localStorage (`useIqraProgress.ts`, `TahlilView.tsx`, `WakafView.tsx`, Canvas lokal `verse-poster-canvas.ts`) |
| 3 | **JAKIM e-Solat 52 Zon + Kiblat** | `src/lib/jakim-service.ts`, `src/components/quranpulse/tabs/ibadah/QiblaView.tsx`, `tests/qibla.test.ts` |
| 4 | **Modul Iqra 1–6 Lengkap Malaysia** | `src/components/quranpulse/tabs/IqraTab.tsx` + 9+ subkomponen `tabs/iqra/*` |
| 5 | **Modul Tahlil & Doa Arwah Dinamik** | `src/lib/tahlil-data.ts`, `TahlilView.tsx`, `tests/tahlil-data.test.ts` |
| 6 | **Studio Poster Ayat & Doa Arwah 1080p** | `src/lib/verse-poster-canvas.ts`, `VersePosterModal.tsx`, `tests/verse-poster.test.ts` |
| 7 | **Ustaz AI Berpandukan e-Fatwa RAG** | `src/app/api/ustaz-ai/route.ts`, `src/lib/fatwa-db.json` (12 entri), `tests/wakaf-fatwa.test.ts` |
| 8 | **Wakaf Manfaat Digital & Dedikasi Telus** | `WAQF.md`, `WakafView.tsx` (pemisahan jelas Wakaf Manfaat vs Infaq Laluan A) |

### B. 5 Jurang Strategik Utama (Dipetakan Terus Ke `ROADMAP.md`)
| Keutamaan | Jurang Berbanding Pesaing | Pesaing Penanda Aras | Status Semasa (`OBSERVED`) |
|---|---|---|---|
| **G1** | **Audio Mushaf Offline Penuh Per Qari** | Quran.com, Muslim Pro, TheNoor | `public/sw.js` hanya precache asas & cache semasa main; tiada Download Manager penuh per surah/juz |
| **G2** | **Pengecaman Bacaan Tajwid Masa-Nyata Tanpa Kunci API Luar** | Tarteel AI, QariAI | `/api/asr` bergantung pada `GROQ_API_KEY` + padanan teks Arab ternormal; bukan fonemik *on-device* |
| **G3** | **Pakej Natif App Store & Google Play (Capacitor)** | Muslim Pro, TheNoor, QalbyApp, Tarteel AI | Scaffold Capacitor `6.2.1` wujud (`capacitor.config.json`, `android/`), belum diterbit rasmi + azan latar belakang natif belum siap |
| **G4** | **Penyelarasan Akaun Awan (Supabase) Pilihan Pengguna** | Tarteel AI, Quranly, TheNoor | Laluan API `/api/supabase/*` & `useSupabaseSync.ts` wujud secara separa; perlu aliran *opt-in* penuh & pemulihan data merentas peranti |
| **G5** | **Majlis Khatam & Tahlil Keluarga Berkumpulan** | Quranly (keluarga), TheNoor (Khatam) | Tahlil & Khatam kini berjalan untuk seorang pengguna pada satu peranti sahaja |

> Pelan pelaksanaan berfasa bagi menutup kesemua jurang G1–G5 didokumentasikan dalam [../ROADMAP.md](../ROADMAP.md).
