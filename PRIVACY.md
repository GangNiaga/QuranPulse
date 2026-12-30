# Dasar Privasi (Privacy Policy) — QuranPulse

*Kemas kini terakhir: 30 Disember 2026*

**QuranPulse** dibina atas prinsip **Privacy-First** setanding produk Al-Quran antarabangsa yang dihormati seperti Quran.com dan QalbyApp. Ibadah, pembacaan Al-Quran, doa buat ibu bapa yang telah kembali ke rahmatullah, dan persoalan agama adalah ruang peribadi antara seorang hamba dengan Tuhannya — bukan komoditi untuk pengiklanan atau profil data.

---

## 1. Ikrar Teras Privasi QuranPulse

- **0 Iklan:** Tiada rangkaian iklan (*ad networks*), tiada sepanduk penajaan berjejak, dan tiada pemasaran semula (*retargeting*).
- **0 Jualan Data Lokasi & Ibadah:** Kami tidak pernah menjual, menyewa, atau memperdagangkan lokasi GPS, waktu solat, sejarah bacaan Al-Quran, atau rekod ibadah anda kepada mana-mana pihak ketiga.
- **Lokal Secara Lalai (*Local-First*):** Semua ciri teras aplikasi berfungsi sepenuhnya tanpa memerlukan pendaftaran akaun atau log masuk.
- **Tiada Telemetri Tersembunyi & Zero `AD_ID`:** Aplikasi tidak menyuntik piksel penjejak iklan pihak ketiga, analitik tingkah laku intrusif, atau pengenal pengiklanan Android (`AD_ID`).
- **Kepatuhan PDPA 2024 (Malaysia):** Pemprosesan data peribadi dihadkan kepada tujuan fungsi ibadah dengan persetujuan eksplisit pengguna (*opt-in*) dan kawalan penuh untuk memadam data.

---

## 2. Data Yang Kekal Secara Lokal Dalam Peranti Anda (`localStorage`)

Secara lalai, data peribadi anda disimpan **100% secara lokal dalam pelayar peranti anda (`localStorage`)** dan tidak dihantar ke pelayan QuranPulse:

| Kunci Storan (`localStorage`) | Kandungan Yang Disimpan Lokal | Sumber Kod |
|---|---|---|
| `quranpulse-storage` | Penanda ayat & surah (`bookmarkedVerses`, `bookmarkedSurahs`), posisi bacaan terakhir, kemajuan khatam (`khatamPages`, `khatamMarkedVerses`), log solat & ibadah harian (`prayerLogs`, `ibadahRecords`), zon JAKIM pilihan & tetapan azan (`selectedZone`, `azanSettings`), kemajuan Iqra & hafazan SRS, sesi tasbih, XP/streak, saiz fon & mod malam, sejarah carian terkini. | `src/stores/quranpulse-store.ts` |
| `qp-tahlil-arwah-list` & `qp-tahlil-pronoun` | Senarai nama arwah ibu bapa/ahli keluarga dan pilihan ganti nama (*dhamir*) doa arwah yang dimasukkan oleh pengguna. | `src/components/quranpulse/tabs/ibadah/TahlilView.tsx` |
| `qp-wakaf-intentions` | Catatan niat wakaf/infaq peribadi pengguna (nama penerima niat, nota, dan rujukan pilihan). | `src/components/quranpulse/tabs/ibadah/WakafView.tsx` |
| `qp-ustaz-chat-history` | Sejarah perbualan Ustaz AI (sehingga 50 mesej terakhir dalam pelayar). | `src/components/quranpulse/tabs/ustaz/UstazAIChat.tsx` |
| `qp-srs-records` | Jadual ulang kaji hafazan berasaskan algoritma *Spaced Repetition* (SM-2). | `src/components/quranpulse/tabs/quran/SrsReviewPanel.tsx` |
| `qp-journey-plan` | Pelan bacaan/perjalanan Al-Quran peribadi pengguna. | `src/components/quranpulse/JourneyPlanner.tsx` |
| `quranpulse_theme` | Pilihan tema visual antaramuka pengguna. | `src/components/quranpulse/ThemeSwitcherModal.tsx` |
| Sejarah rakaman bacaan | Skor & sejarah latihan bacaan tempatan. | `src/components/quranpulse/tabs/quran/recitation-utils.ts` |

> **Pilihan Penyegerakan Awan (Supabase — Tidak Aktif Secara Lalai):**
> Laluan `/api/supabase/*` dan penyegaran sesi di `src/lib/supabase/middleware.ts` **hanya aktif** sekiranya pengendali hos mengkonfigurasi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` serta pengguna sendiri memilih untuk log masuk. Tanpa konfigurasi tersebut, tiada data pengguna disegerakkan ke awan.

---

## 2A. Pemprosesan 100% Lokal Google AI Edge

Modul **Google AI Edge** (`src/lib/ai-edge/*`) memproses data berikut **100% secara lokal di peranti pengguna**:
- **Quick Actions, Semantic Search, Decision Guard, Tadabbur Foresight, dan Kamus Peribadi Eloquent:** Semua inferens dan carian tempatan kekal dalam peranti tanpa menghantar kandungan peribadi ke pelayan luar.
- **Pratonton Imej Mushaf:** Imej mushaf yang dipilih untuk pratonton **tidak pernah dimuat naik** ke mana-mana pelayan luaran.
- **Cache Model Opt-In:** Fail model `.litertlm` / `.tflite` hanya dimuat turun atas pilihan pengguna (*opt-in*) ke dalam **OPFS / Cache API** (web) atau direktori **`filesDir/ai-edge-models`** (Android), dengan kawalan penuh pengguna untuk memadam model tersebut pada bila-bila masa.

## 3. Kebenaran Peranti (Mikrofon, Lokasi & Kamera)

Kami mematuhi prinsip keizinan minimum (*least privilege*) yang dikuatkuasakan melalui HTTP header `Permissions-Policy` di `next.config.ts`:

| Sensor / Kebenaran | Dasar HTTP (`next.config.ts`) | Cara Penggunaan Sebenar |
|---|---|---|
| **Kamera** | `camera=()` **(Disekat sepenuhnya)** | Aplikasi tidak meminta dan tidak mengakses kamera peranti anda pada bila-bila masa. |
| **Mikrofon** | `microphone=(self)` | Hanya diminta melalui `navigator.mediaDevices.getUserMedia({ audio: true })` apabila **anda sendiri menekan butang mikrofon** dalam Carian Suara Al-Quran, Penilaian Sebutan Tajwid/Iqra, atau Input Suara Ustaz AI. Rakaman audio dihantar hanya untuk transkripsi sementara ke `/api/asr` dan tidak disimpan secara kekal dalam pangkalan data QuranPulse. |
| **Lokasi (GPS) & Kompas** | `geolocation=(self)` | Hanya diminta apabila anda membuka ciri **Kompas Kiblat** (`useQibla.ts`) untuk mengira arah Kaabah secara matematik terus di dalam peranti anda. Koordinat GPS **tidak** dihantar kepada mana-mana rangkaian iklan atau pelayan analitik. Jika anda menolak akses GPS, aplikasi secara automatik menggunakan anggaran koordinat zon JAKIM yang anda pilih. |

---

## 4. Penjelasan Jujur Panggilan Pihak Ketiga

Bagi membekalkan teks Al-Quran sahih, waktu solat rasmi Malaysia, serta ciri AI/suara pilihan, pelayan atau pelayar akan menghubungi perkhidmatan pihak ketiga berikut apabila ciri berkaitan digunakan:

| Perkhidmatan Pihak Ketiga | Tujuan & Data Yang Dihantar | Bila Ia Dipanggil |
|---|---|---|
| **AlQuran Cloud (`api.alquran.cloud`)** | Mengambil teks Al-Quran Rasm Uthmani, terjemahan (`ms.basmeih`, `en.sahih`), Tafsir Arab (`ar.muyassar`), metadata Hizb/muka surat, dan carian ayat. Tiada data peribadi pengguna dihantar (hanya nombor surah/ayat atau kata carian). | Apabila anda membuka surah, juzuk, muka surat, tafsir, atau carian Al-Quran. |
| **Islamic Network CDN (`cdn.islamic.network`)** | Menstrim fail audio bacaan qari MP3 mengikut nombor ayat. | Apabila anda menekan main audio bacaan Al-Quran. |
| **Waktu Solat API (`api.waktusolat.app`)** | Mengambil jadual waktu solat bulanan sumber JAKIM e-Solat berdasarkan **kod zon** (cth. `WLY01`, `SGR01`) — bukan koordinat GPS tepat anda. | Apabila anda memuatkan waktu solat harian/bulanan. |
| **AlAdhan API (`api.aladhan.com`)** | Menukar tarikh takwim Hijri–Masihi tahunan. | Apabila anda membuka Takwim Islam. |
| **Portal Rasmi JAKIM (`www.islam.gov.my`, `halal.gov.my`)** | Mengambil senarai e-Khutbah dan menyemak status pensijilan Halal mengikut kod produk yang anda masukkan. | Hanya apabila anda menggunakan ciri e-Khutbah atau Semakan Halal. |
| **Groq API (`api.groq.com`)** *(jika dikonfigurasi pengendali)* | Memproses transkripsi suara bacaan Arab (`whisper-large-v3-turbo` melalui `/api/asr`) dan/atau jawapan LLM (`/api/ustaz-ai`). Audio sementara atau teks pertanyaan anda diproses mengikut dasar privasi Groq. | Hanya apabila anda menekan butang rakaman suara atau menghantar soalan ke Ustaz AI dan `GROQ_API_KEY` dikonfigurasi pada pelayan. |
| **Pembekal LLM / TTS Serasi OpenAI** *(jika dikonfigurasi pengendali)* | Menjana jawapan teks (`/api/ustaz-ai` jika `OPENAI_API_KEY` ditetapkan) dan bacaan suara TTS (`/api/tts` jika `TTS_API_KEY` / `OPENAI_API_KEY` ditetapkan). | Hanya apabila anda menggunakan Ustaz AI atau butang bacaan suara TTS. |
| **Pautan Luaran Pilihan (`payment.tngdigital.com.my`, `wakaf.maidam.gov.my`, `gowakaf.ywm.gov.my`)** | Pautan luaran untuk sumbangan sukarela operasi atau portal wakaf tunai rasmi pihak berkuasa agama Malaysia. | Hanya apabila anda sendiri memilih untuk mengklik pautan luaran tersebut; QuranPulse tidak memproses atau menyimpan maklumat kad/perbankan anda. |

**Nota Keselamatan Cache API:** Semua laluan dinamik dan peribadi (`/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*`) ditetapkan dengan header `Cache-Control: no-store` di `next.config.ts` supaya input anda tidak pernah di-cache oleh proksi CDN.

---

## 5. Kawalan Pengguna & Hak Memadam Data

Kerana data anda kekal di dalam peranti anda sendiri, anda memegang kawalan penuh pada bila-bila masa:
- **Padam Sejarah Chat Ustaz AI:** Gunakan butang padam dalam antaramuka Ustaz AI (memanggil `localStorage.removeItem('qp-ustaz-chat-history')`).
- **Padam Senarai Arwah & Niat Wakaf:** Padam entri secara terus dalam paparan Tahlil dan Wakaf.
- **Padam Keseluruhan Data Aplikasi:** Bersihkan *Site Data / Local Storage* bagi domain aplikasi dalam tetapan pelayar anda.
- **Tarik Balik Kebenaran Mikrofon / Lokasi:** Boleh dibatalkan pada bila-bila masa melalui ikon kunci/tetapan tapak pada pelayar atau tetapan sistem OS anda.

---

## 6. Privasi Kanak-Kanak & Pelajar Iqra

Ciri pembelajaran **Iqra Digital** direka supaya selamat untuk kanak-kanak dan pelajar tanpa iklan, tanpa pendedahan sosial terbuka, dan tanpa pengumpulan profil identiti kanak-kanak. Bagi pengguna di bawah umur yang menggunakan ciri rakaman suara atau Ustaz AI, bimbingan ibu bapa atau guru amat digalakkan.

---

## 7. Perubahan Dasar Privasi

Sebarang perubahan bermakna terhadap aliran data atau integrasi pihak ketiga akan dikemas kini dalam dokumen ini bersama tarikh semakan yang jelas di dalam repositori awam.
