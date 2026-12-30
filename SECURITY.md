# Dasar Keselamatan (Security Policy) — QuranPulse

Keselamatan pengguna, integriti teks suci Al-Quran, dan perlindungan data peribadi adalah keutamaan teras **QuranPulse** (`QuranPulseBeta7`). Dokumen ini menerangkan cara melaporkan kelemahan keselamatan secara bertanggungjawab serta kawalan keselamatan terbina dalam yang diaudit terus daripada kod sumber projek.

---

## 1. Versi Disokong

| Versi / Cawangan | Status Sokongan Keselamatan |
|---|---|
| `main` (`QuranPulseBeta7` v0.2.x) | Disokong aktif |
| Cawangan arkib / versi terdahulu | Tidak disokong — sila kemas kini ke `main` terkini |

---

## 2. Melaporkan Kelemahan Secara Bertanggungjawab

Sekiranya anda menemui kelemahan keselamatan (XSS, SSRF, suntikan, kebocoran rahsia, pemintasan had kadar, atau manipulasi kandungan agama):

1. **JANGAN** buka *GitHub Issue* awam, hantaran media sosial, atau Pull Request awam yang mendedahkan eksploitasi sebelum tampalan dikeluarkan.
2. Gunakan saluran **GitHub Private Vulnerability Reporting** (*Security Advisories*) pada repositori rasmi projek:
   - `https://github.com/thisisniagahub/QuranPulseBeta7/security/advisories/new`
3. Sertakan maklumat berikut dalam laporan anda:
   - Laluan terjejas (cth. `/api/asr`, `/api/ustaz-ai`, atau fail spesifik dalam `src/`).
   - Langkah reproduksi langkah demi langkah (*Proof of Concept* minimum tanpa menyasarkan data pengguna sebenar).
   - Penilaian impak (cth. ketersediaan, integriti data, atau pendedahan maklumat).
   - Cadangan pembaikan (jika ada).

### Komitmen Tindak Balas
- **Pengakuan penerimaan:** Dalam tempoh **48 jam** hari bekerja.
- **Triaj & pengesahan:** Dalam tempoh **5 hari bekerja** bagi isu kritikal/tinggi.
- **Pendedahan terselaras:** Setelah tampalan disahkan dan dilancarkan, kredit penghargaan akan diberikan kepada pelapor (melainkan pelapor memilih untuk kekal tanpa nama).

---

## 3. Kawalan Keselamatan Terbina Dalam (Disahkan Dalam Kod)

Setiap kawalan di bawah mencerminkan pelaksanaan sebenar dalam kod sumber `QuranPulseBeta7`:

### A. HTTP Security Headers (`next.config.ts`)
Semua laluan (`/(.*)`) menghantar header pengerasan pelayar berikut:

| Header | Nilai | Tujuan |
|---|---|---|
| `X-Frame-Options` | `DENY` | Menghalang serangan *clickjacking* melalui `<iframe>` |
| `X-Content-Type-Options` | `nosniff` | Menghalang pelayar meneka jenis MIME (*MIME sniffing*) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Mengehadkan kebocoran URL rujukan kepada pihak ketiga |
| `X-XSS-Protection` | `1; mode=block` | Perlindungan penapisan XSS legasi pelayar |
| `Permissions-Policy` | `camera=(), microphone=(self), geolocation=(self)` | Menyekat kamera sepenuhnya; mengehadkan mikrofon dan geolokasi kepada origin aplikasi sendiri sahaja |
| `Content-Security-Policy` (CSP) | Dikonfigurasi dalam `next.config.ts` | Mengehadkan sumber skrip, gaya, imej dan sambungan rangkaian — termasuk `connect-src` eksplisit ke `https://api.aladhan.com` bersama domain API rasmi QuranPulse/AlQuran Cloud/Waktu Solat |

**Dasar Cache API (`next.config.ts`):**
- **Laluan Sensitif / Dinamik (`Cache-Control: no-store`, `X-Content-Type-Options: nosniff`):** `/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/(.*)` tidak pernah disimpan pada Edge CDN.
- **Laluan Rujukan Awam Baca-Sahaja (`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`):** `/api/jakim/(.*)` dan `/api/quran/(.*)`.

### B. Sliding-Window Rate Limiter (`src/lib/api-auth.ts` & `src/lib/rate-limit.ts`)
Semua endpoint API utama dilindungi oleh pengehad kadar tetingkap gelongsor sebenar (*true sliding-window timestamp log*):
- **Pengasingan Per Laluan & IP:** Kunci dibina menggunakan `buildRateLimitKey(routePrefix, ip)` supaya trafik tinggi pada satu laluan tidak menyekat laluan lain.
- **Pengekstrakan IP:** Membaca IP pertama daripada `x-forwarded-for`, kemudian `x-real-ip` (serasi di belakang proksi terbalik seperti Vercel/Caddy), dengan fallback `'unknown'`.
- **Respons Standard HTTP `429`:** Memulangkan header `Retry-After`, `X-RateLimit-Remaining: 0`, dan `X-RateLimit-Reset`.
- **Pembersihan Memori Berkala:** Pemasa latar belakang setiap 60 saat (`unref()`) membuang entri melebihi 1 jam untuk mengelakkan kebocoran memori.

| Kumpulan Endpoint | Had Kadar (Setiap 60 Saat / IP) |
|---|---|
| `/api/asr`, `/api/ustaz-ai` | 15 permintaan |
| `/api/tts` | 20 permintaan |
| `/api/jakim/halal`, `/api/jakim/khutbah`, `/api/supabase/*` | 30 permintaan |
| `/api/quran/search`, `/api/quran/tafsir` | 40 permintaan |
| `/api/jakim/solat`, `/api/jakim/zones`, `/api/quran/surah`, `/api/quran/juz` | 60 permintaan |

> **Had Seni Bina Yang Telus:** Pelaksanaan `src/lib/rate-limit.ts` menyimpan rekod dalam memori proses (`Map<string, number[]>`). Dalam persekitaran berbilang nod tanpa pelayan (*multi-instance serverless*), had kadar adalah per-instans; pengendali skala besar disarankan menambah had kadar teragih (seperti WAF Cloudflare atau Redis/Upstash) di lapisan pinggir.

### C. Pengurusan Sesi (`src/proxy.ts` & `src/lib/supabase/middleware.ts`)
- **Sesi Supabase Selamat:** `updateSession()` di `src/lib/supabase/middleware.ts` menyegarkan sesi hanya apabila `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dikonfigurasi dengan sah, dan melangkau secara selamat jika tidak digunakan.

### D. Had Saiz Payload & Pengesahan Input API
- **`/api/asr` (`src/app/api/asr/route.ts`):**
  - Had muat naik binari `multipart/form-data`: **`3.5 MiB`** (`MAX_AUDIO_BYTES = Math.floor(3.5 * 1024 * 1024)`), memulangkan HTTP **`413`** jika melebihi had.
  - Had muat naik JSON base64: **`4,200,000` aksara** (`MAX_AUDIO_BASE64_LENGTH`, ~4.0 MB JSON / ~3.1 MB binari nyahkod), direka khusus agar kekal selamat di bawah had badan permintaan 4.5 MB Vercel Serverless Functions.
  - Menolak muat naik kosong (HTTP `400`), mengesahkan struktur base64, serta memeriksa *magic bytes* format audio (WebM, MP4/M4A, dsb.) sebelum diteruskan ke Groq Whisper dengan timeout 30 saat.
- **`/api/ustaz-ai` (`src/app/api/ustaz-ai/route.ts`):**
  - Had panjang mesej maksimum **`4,000` aksara**.
  - Sanitasi sejarah perbualan: hanya menerima peranan `user` atau `assistant`, maksimum **8 mesej terakhir**, setiap satu dipotong kepada **`2,000` aksara**, dan mengasingkan arahan sistem secara ketat pada `role: 'system'`.
- **`/api/tts` (`src/app/api/tts/route.ts`):**
  - Had panjang teks maksimum **`1,024` aksara**, kelajuan dikepit antara `0.5` hingga `2.0`, panjang nama suara dihadkan kepada `40` aksara, dan timeout hulu 25 saat.

### E. Larangan Menyimpan Rahsia Di Sisi Klien
1. **Pengasingan Pemboleh Ubah Pelayan:** Semua kunci sensitif (`GROQ_API_KEY`, `OPENAI_API_KEY`, `TTS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOW_SERVICE_ROLE`, `DATABASE_URL`) **mesti** kekal pada sisi pelayan sahaja dan **dilarang keras** menggunakan awalan `NEXT_PUBLIC_`.
2. **Sekatan Kunci Admin Supabase:** `SUPABASE_SERVICE_ROLE_KEY` memintas *Row-Level Security (RLS)* dan tidak digunakan oleh endpoint pengguna; `ALLOW_SERVICE_ROLE` mesti dibiarkan tidak ditetapkan dalam persekitaran produksi biasa.
3. **Kebersihan Repositori:** Fail `.env`, `.env.local`, kunci peribadi, dan token akses tidak dibenarkan berada dalam sejarah Git. Rujuk `.env.example` untuk templat konfigurasi selamat.
4. **Ketat Pada Masa Binaan:** `next.config.ts` menetapkan `typescript: { ignoreBuildErrors: false }` untuk menghalang ralat jenis daripada lolos ke produksi.

---

### F. Respons `HTTP 503` Disanitasi & Keselamatan Plugin Android
- **Zero Env Var Name Leakage:** Semua **7 laluan `/api/supabase/*`** serta **`/api/ustaz-ai`** memulangkan respons **`HTTP 503`** yang disanitasi apabila konfigurasi pelayan tiada — **tiada nama pemboleh ubah persekitaran** (seperti kunci atau nama env dalaman) didedahkan dalam mesej ralat JSON kepada klien.
- **Sanitasi Path-Traversal (`LiteRtLmPlugin.java`):** Semua kaedah pengendalian fail model (`downloadModel`, `listModels`, `deleteModel`) menolak dan menapis jujukan **`..`**, **`/`**, dan **`\`** bagi memastikan operasi fail kekal terkunci di dalam direktori `filesDir/ai-edge-models`.
- **Zero Secret Leakage:** Tiada kunci API, token, atau rahsia sebenar disimpan dalam kod sumber, dokumentasi, atau `.env.example`.

## 4. Amalan Terbaik Untuk Pengendali Self-Host

Sekiranya anda menghoskan sendiri QuranPulse (Docker, Bun standalone, atau VPS):
- Sentiasa gunakan **HTTPS (TLS 1.2/1.3)** melalui proksi terbalik (seperti Caddy atau Nginx) dan pastikan header `X-Forwarded-For` hanya dipercayai daripada proksi anda.
- Jangan dedahkan port perkhidmatan dalaman (cth. pangkalan data atau Redis) secara terus ke internet awam.
- Lakukan putaran (*rotation*) kunci API secara berkala dan aktifkan had perbelanjaan (*spending caps*) pada papan pemuka pembekal AI (Groq/OpenAI) anda.
