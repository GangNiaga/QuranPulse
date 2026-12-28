# Garis Panduan Kandungan Berunsur Islam — QuranPulse

> **Dokumen Rujukan Rasmi:** *Garis Panduan Kandungan Berunsur Islam Dalam Media Baharu*, Jabatan Kemajuan Islam Malaysia (JAKIM), Cetakan Pertama Tahun 2024 — direkreasi sebagai rujukan Markdown berstruktur di [docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md](./docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md).  
> **Pihak Berkuasa Rujukan:** Seksyen Kajian Media, Bahagian Penyelidikan, Jabatan Kemajuan Islam Malaysia (JAKIM), Kompleks Islam Putrajaya (Tel: `03-8870 7000`).  
> **Nota Hak Cipta:** Dokumen ini ialah **piawaian operasi dan kawalan kejuruteraan dalaman QuranPulse** yang memetakan prinsip dan kriteria daripada garis panduan rasmi JAKIM 2024 dengan penghargaan penuh kepada JAKIM. Fail PDF asal tidak disimpan dalam repositori.

---

## 1. Tujuan & Skop Pemakaian dalam QuranPulse

Selaras dengan peruntukan **Pemakaian (Perkara 2 & 3)** Garis Panduan JAKIM 2024 — yang secara khusus merangkumi **pencipta aplikasi, perisian, laman sesawang, dan perkongsian ke media sosial (WhatsApp, Facebook, Instagram, TikTok, Telegram, X, YouTube)** — garis panduan ini **wajib dipatuhi** pada semua lapisan QuranPulse:

1. **Teks Al-Quran, Mushaf, Terjemahan, Tafsir & Audio** (`QuranTab`, `src/lib/quran-service.ts`)
2. **Hab MyHadith, Semak Viral (*Tabayyun*) & Glosari** (`HadithView`, `src/lib/myhadith-data.ts`)
3. **Modul Tahlil & Doa Arwah serta Ibadah Harian** (`TahlilView`, `PrayerTimesView`, `KhutbahView`, `src/lib/tahlil-data.ts`)
4. **Ustaz AI & Pemprosesan Suara** (`UstazAIChat`, `src/app/api/ustaz-ai/route.ts`, `src/lib/jakim-content-policy.ts`, `src/lib/fatwa-db.json`)
5. **Studio Poster Kongsi ke WhatsApp & Media Sosial** (`VersePosterModal`, `src/lib/verse-poster-canvas.ts`)
6. **Modul Iqra 1–6 & Tutor AI** (`IqraTab`)
7. **Wakaf Manfaat Digital & Infaq Operasi** (`WakafView`, `WAQF.md`)
8. **Semua Pull Request, Aset Visual, dan Dokumentasi Penyumbang** (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`)

---

## 2. Bahagian I — Enam (6) Dasar Umum Wajib QuranPulse

Merujuk **Bahagian I: Dasar Umum (a)–(f)** Garis Panduan JAKIM 2024, setiap ciri dan data dalam QuranPulse tertakluk kepada enam amanah berikut:

| Kod | Dasar Umum JAKIM 2024 | Pelaksanaan Teknikal & Kandungan dalam QuranPulse |
|---|---|---|
| **I(a)** | Sumber maklumat berautoriti, dipercayai dan berwibawa | Teks Al-Quran `quran-uthmani`, terjemahan *Abdullah Basmeih* (`ms.basmeih`), waktu solat JAKIM (`e-Solat` / `waktusolat.app`), e-Fatwa JAKIM / Mufti Negeri, dan rujukan rasmi `myhadith.islam.gov.my` & `muftiwp.gov.my`. |
| **I(b)** | Mendapat kebenaran sumber asal atau menyatakan penghargaan (kredit) | Kredit sumber dipaparkan jelas pada setiap modul (`HomeTab`, `PrayerTimesView`, `HadithView`, `TahlilView`, `WakafView`, `README.md`, `docs/SHARIAH-AND-CONTENT-VERIFICATION.md`). Aset pihak ketiga (cth. 6 PDF `public/books/`) diasingkan daripada skop Wakaf Manfaat Digital. |
| **I(c)** | Petikan atau bacaan ayat Al-Quran adalah tepat | Dilarang menulis semula ayat Al-Quran secara manual; baris *tashkeel* UTF-8 wajib dipelihara; fallback luar talian memulangkan `isFallback: true` dan tidak pernah mereka-reka ayat. |
| **I(d)** | Matan, terjemahan atau huraian hadis adalah tepat | Setiap hadis di `src/lib/myhadith-data.ts` memaparkan 4 lapisan lengkap (Matan Arab, Takhrij, Maksud BM, Penghayatan) beserta lencana status jelas (`Sahih`, `Hasan`, `Dhaif`, `Maudhu'`). |
| **I(e)** | Kandungan akidah selari dengan **Ahli Sunnah wal-Jamaah** | Dikuatkuasakan dalam `JAKIM_2024_SYSTEM_GUARDRAILS` (`src/lib/jakim-content-policy.ts`) bagi semua persona Ustaz AI: Akidah berpandukan *al-Asya'irah & al-Maturidiah*; Syariah berpandukan *Mazhab Syafie* (dan 4 mazhab muktabar); Tasawuf berpandukan *Imam Junaid al-Baghdadi & Imam al-Ghazali*. |
| **I(f)** | Kandungan hukum-hakam tepat dan selari dengan ulama muktabar | Enjin RAG `fatwa-db.ts` menggunakan pemadanan kata kunci ketat anti-petikan palsu; panduan Musafir (`>= 81 km` / 2 marhalah) dan Wakaf merujuk Pejabat Mufti Wilayah Persekutuan & JAKIM. |

---

## 3. Bahagian II — Pemetaan 12 Kawalan Wajib Kandungan Berunsur Islam (JAKIM 2024)

Jadual berikut memetakan kesemua **12 perkara Bahagian II** Garis Panduan JAKIM 2024 kepada audit sebenar dan penguatkuasaan kod QuranPulse:

| # | Perkara Larangan JAKIM 2024 | Status Audit QuranPulse | Penguatkuasaan Kod & Peraturan Projek |
|---|---|---|---|
| **1** | **Mempersoalkan kewibawaan sumber hukum utama** (Al-Quran, al-Sunnah, Ijma', Qiyas) termasuk mentafsir sendiri tanpa rujukan ulama muktabar atau mendakwa mimpi/kasyf sebagai sumber akidah/syariah | **PATUH + DIKUATKUASA** | `JAKIM_2024_SYSTEM_GUARDRAILS` melarang Ustaz AI mengeluarkan tafsiran peribadi tanpa rujukan ulama muktabar atau mengiktiraf mimpi/ilham sebagai dalil syarak. Tafsir luar talian merujuk kitab muktabar (*Ibnu Kathir*, *Al-Qurtubi*, *Pimpinan Ar-Rahman*). |
| **2** | **Mempersenda / menghina kemuliaan Islam**, Rukun Iman, Rukun Islam & *al-ma'lum min al-din bi al-darurah* (termasuk iringan muzik tidak sesuai dengan bacaan Al-Quran/azan/hadis) | **PATUH** | Audio bacaan qari (`cdn.islamic.network`) dan loceng lembut notifikasi azan sintesis tempatan **bebas daripada sebarang muzik latar**. Studio Poster mewajibkan bingkai sopan, tiada unsur parodi/gurauan terhadap ibadah. |
| **3** | **Mempropaganda akidah/fahaman menyeleweng daripada Ahli Sunnah wal-Jamaah** (ajaran sesat yang difatwakan, Syiah, ateisme, liberalisme, pluralisme agama, sekularisme, hedonisme, dll.) | **PATUH + DIKUATKUASA** | Dikuatkuasakan pada `systemPrompt` kesemua 3 persona Ustaz AI dan polisi semakan PR di `CONTRIBUTING.md`. |
| **4** | **Khurafat, tahyul, syirik, bid'ah & adat menyalahi Islam** (azimat, kuasa sakti, ramalan/tilikan nasib, jampi mantera) | **PATUH + DIKUATKUASA** | Tiada sebarang ciri horoskop, ramalan nasib, atau amalan khurafat dalam aplikasi. Ustaz AI diarahkan menolak khurafat & tilikan nasib secara berhemah. |
| **5** | **Memapar & menyebarkan hadis palsu (*maudhu'*) dan kisah *Isra'iliyyat*** sebagai dasar akidah/syariat | **PATUH + PROAKTIF** | Modul **Semak Viral (*Tabayyun*)** di `HadithView.tsx` & `src/lib/myhadith-data.ts` diwujudkan khusus untuk membantu rakyat Malaysia menyemak hadis palsu/tular WhatsApp dan mengarahkan rujukan ke `myhadith.islam.gov.my`. |
| **6** | **Bertentangan dengan fatwa pihak berautoriti**, memperlekeh institusi agama/ulama, dan **Perkara 6(d): memaparkan ayat Al-Quran dalam tulisan Rumi (*romanise*) atau bukan Rasm Uthmani** | **PATUH + DIPERKETATKAN** | (1) Al-Quran menggunakan edisi rasmi `quran-uthmani`. (2) **Penguatkuasaan Perkara 6(d):** Dalam `TahlilView.tsx` & `tahlil-data.ts`, bacaan bertanda `isQuranVerse: true` **tidak memaparkan tulisan Rumi (*romanise*)** — hanya teks Arab Rasm Uthmani + terjemahan Melayu; panduan Rumi dihadkan kepada zikir, selawat, istighfar & doa bukan ayat Al-Quran sahaja. (3) Ustaz AI dilarang memaparkan ayat Al-Quran dalam ejaan Rumi. |
| **7** | **Memaparkan gambaran para Rasul/Nabi, Malaikat, Sahabat yang empat, Syaitan & perkara *ghaibiyyat*** (rupa paras, azab kubur, syurga/neraka, hari kiamat) | **PATUH + DISEKAT DI API** | `checkIslamicMediaPolicy()` di `src/lib/jakim-content-policy.ts` & `/api/ustaz-ai` secara automatik menyekat permintaan menjana imej/ilustrasi/gambaran rupa paras para Nabi, Malaikat, Sahabat 4, Syaitan, atau alam ghaib, serta melarang lakonan watak berkenaan. |
| **8** | **Menyalahi atau mengelirukan fakta** (rekaan fakta, manipulasi audio/video, atau menyembunyikan ralat sumber) | **PATUH** | Polisi **Degradasi Jujur (`isFallback: true`)** di `jakim-service.ts`, `quran-service.ts`, dan `/api/ustaz-ai` (`503` jujur bila tiada kunci LLM). Penukar tarikh Hijri dilabel jelas sebagai anggaran (tertakluk pengisytiharan rasmi). |
| **9** | **Aktiviti perniagaan, pelaburan atau skim tidak patuh syariat**, produk haram, riba/gharar/maysir, dan **Perkara 9(e): tabung infak/wakaf/sedekah tidak wujud atau mengelirukan** | **PATUH** | **0 iklan** pihak ketiga (sifar risiko iklan judi/riba/produk haram). Pemisahan tegas di `WakafView.tsx` & `WAQF.md`: teras aplikasi 100% percuma sebagai Wakaf Manfaat Digital; saluran TNG/DuitNow dilabel telus sebagai **Infaq Operasi & Upah Kejuruteraan Halal** (bukan "Wakaf Tunai"), manakala wakaf tunai rasmi dirujuk terus ke **MAIDAM** & **Yayasan Waqaf Malaysia (GoWakaf)**. |
| **10** | **Fahaman ekstrem, melampau, fanatik, radikal, *takfir*, atau Islamofobia** | **PATUH + DIKUATKUASA** | Dikuatkuasakan pada `JAKIM_2024_SYSTEM_GUARDRAILS` dan `CODE_OF_CONDUCT.md` (larangan keras *takfir*, keganasan, atau kebencian). |
| **11** | **Percakapan/perbuatan menyalahi akhlak Islam**, fitnah, menghina bangsa/agama lain, dan **Perkara 11(e): mengeksploitasi gambar/tulisan tanpa izin, ciplak, atau curi data** | **PATUH** | Komitmen *Privacy-First* di `PRIVACY.md` (0 curi data/penjejakan lokasi), sempadan IP jelas di `WAQF.md`, dan etika sopan dalam `CODE_OF_CONDUCT.md`. |
| **12** | **Pergaulan bebas bukan mahram, pelanggaran batas aurat, gaya hidup songsang (LGBTQ) & hedonisme/materialistik** | **PATUH** | Reka bentuk Calm OLED QuranPulse bersih daripada imej tidak sopan, bebas iklan komersial hedonistik, dan menegakkan nilai kekeluargaan serta adab Islam. |

---

## 4. Senarai Semak Wajib Sebelum PR / Release (10-Point JAKIM 2024 Gate)

Setiap pembangun atau ejen AI yang menambah kandungan, prompt AI, atau ciri baharu ke QuranPulse **wajib** mengesahkan kesemua 10 perkara berikut:

1. [ ] **Rasm Uthmani & Sifar *Romanise* Al-Quran (`Perkara 6(d)`):** Tiada ayat Al-Quran dipaparkan dalam tulisan Rumi; sumber Arab datang daripada teks Rasm Uthmani sahih.
2. [ ] **Sifar Hadis Palsu / *Isra'iliyyat* (`Perkara 5`):** Setiap hadis baharu membawa sumber kitab, perawi, nombor hadis, dan status sahih/hasan yang disemak (hadis *dhaif*/*maudhu'* hanya dibenarkan dalam seksyen *Tabayyun* dengan amaran jelas).
3. [ ] **Selaras Ahli Sunnah wal-Jamaah (`Perkara 3`):** Tiada kandungan bercanggah dengan akidah Asya'irah/Maturidiah, fiqh Mazhab Syafie/4 mazhab muktabar, atau fatwa rasmi Malaysia.
4. [ ] **Sifar Gambaran Nabi, Malaikat & *Ghaibiyyat* (`Perkara 7`):** Tiada ikon, SVG, ilustrasi, atau prompt penjanaan imej yang menggambarkan rupa paras Nabi/Rasul, Malaikat, Sahabat 4, Syaitan, atau alam ghaib.
5. [ ] **Sifar Muzik Tidak Sesuai (`Perkara 2(f)`):** Bacaan Al-Quran, hadis, tahlil, dan azan tidak diiringi muzik latar.
6. [ ] **Ketelusan Sumber & Fallback Jujur (`Bahagian I(a)-(b)` & `Perkara 8`):** Kredit sumber asal dinyatakan jelas dan mod luar talian memaparkan amaran `isFallback` secara telus.
7. [ ] **Ketelusan Dana & Wakaf (`Perkara 9(e)`):** Tiada pelabelan mengelirukan antara Infaq Operasi pembangun dengan Wakaf Tunai rasmi MAIN/YWM; 0 iklan pihak ketiga.
8. [ ] **Sifar Khurafat & Ekstremisme (`Perkara 4` & `10`):** Tiada elemen ramalan nasib, azimat, *takfir*, atau provokasi kaum/agama.
9. [ ] **Hormati Hak Cipta & Privasi (`Perkara 11(e)`):** Tiada penyalinan teks/PDF berhak cipta tanpa izin dan tiada pengumpulan data pengguna tanpa pengetahuan.
10. [ ] **Ujian Automatik Lulus:** `bun test` (termasuk `tests/jakim-content-policy.test.ts`), `tsc --noEmit`, `eslint . --quiet`, `next build`, dan QA Playwright mobile (`360×800`, `390×844`) lulus 100%.

---

## 5. Pautan Dokumen Berkaitan

- [docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md](./docs/GARIS-PANDUAN-KANDUNGAN-BERUNSUR-ISLAM-MEDIA-BAHARU-2024.md) — Rujukan Markdown penuh struktur JAKIM 2024 (Tujuan, Pemakaian, 31 Tafsiran, 6 Dasar Umum, 12 Perkara)
- [docs/SHARIAH-AND-CONTENT-VERIFICATION.md](./docs/SHARIAH-AND-CONTENT-VERIFICATION.md) — Audit sumber kod Al-Quran, JAKIM e-Solat, e-Fatwa, dan Tahlil
- [WAQF.md](./WAQF.md) — Piagam Wakaf Manfaat Digital & pemisahan Infaq Operasi
- [PRIVACY.md](./PRIVACY.md) — Dasar Privasi *Local-First* & anti-pencurian data
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Tatacara PR & semakan teks suci
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Adab & tatakelakuan komuniti
