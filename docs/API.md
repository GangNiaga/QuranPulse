# Rujukan API — QuranPulse Beta7

Dokumen ini merupakan spesifikasi teknikal lengkap bagi kesemua **29 endpoint API** di bawah `src/app/api/**/route.ts`, termasuk kawalan proksi (`src/proxy.ts`), polisi cache CDN (`next.config.ts`), mekanisme had kadar (*rate limiting*), had saiz muatan, dan pengendalian ralat jujur (*honest degradation*).

> [!NOTE]
> Semua maklumat dalam dokumen ini disahkan terus daripada kod sumber semasa (`src/app/api/**/route.ts`, `src/proxy.ts`, `next.config.ts`, `src/lib/rate-limit.ts`, `src/lib/api-auth.ts`, dan `src/lib/supabase/auth.ts`). Tiada kunci API atau rahsia sebenar direkodkan di sini.

---

## 1. Kawalan Global: Keselamatan, Cache-Control, Rate Limit & Proksi

### 1.1 Header Keselamatan & Polisi `Cache-Control` (`next.config.ts`)

Setiap respons aplikasi menerima header keselamatan global pada laluan `/(.*)`:

| Header | Nilai |
| :--- | :--- |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-XSS-Protection` | `1; mode=block` |
| `Permissions-Policy` | `camera=(), microphone=(self), geolocation=(self)` |

Polisi `Cache-Control` mengikut kategori laluan:

| Kumpulan Laluan | Dasar `Cache-Control` (`next.config.ts`) | Override Dinamik dalam Route Handler |
| :--- | :--- | :--- |
| `/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*`, `/api/openclaw/*` | `no-store` (tidak boleh dicache CDN) | `/api/tts` menetapkan `Cache-Control: no-cache` pada respons audio MP3 200. |
| `/api/jakim/*` | `public, s-maxage=3600, stale-while-revalidate=86400` | `/api/jakim/solat` & `/api/jakim/khutbah` menukar kepada `public, s-maxage=60, stale-while-revalidate=300` jika `isFallback: true`. `/api/jakim/halal` menukar kepada `no-store` + **HTTP 503** jika `isFallback: true`. |
| `/api/quran/*` | `public, s-maxage=3600, stale-while-revalidate=86400` | `/api/quran/surah`, `/api/quran/juz`, dan `/api/quran/tafsir` menukar kepada `no-store` + **HTTP 503** jika `isFallback: true`. |
| `/api` | Tiada override CDN (`export const dynamic = 'force-dynamic'`) | Dijana segar pada setiap permintaan untuk semakan status keupayaan masa nyata. |

### 1.2 Mekanisme Had Kadar (*Sliding-Window Rate Limiter*)

Semua endpoint kecuali `GET /api` dilindungi oleh `getRateLimitResponse(request, limit, windowMs)` (`src/lib/api-auth.ts` + `src/lib/rate-limit.ts`):

- **Algoritma**: Tetingkap gelongsor (*sliding window*) dalam memori berasaskan cap masa (`Map<string, number[]>`), dengan pembersihan berkala setiap 60 saat.
- **Pengasingan laluan**: Kunci dikelompokkan mengikut `${pathname}:${ip}` supaya trafik tinggi pada satu laluan tidak menyekat laluan lain bagi IP yang sama.
- **Pengekstrakan IP**: Membaca entri pertama `x-forwarded-for`, diikuti `x-real-ip`, dan lalai `'unknown'`.
- **Respons apabila melebihi had (`HTTP 429`)**:
  - Badan JSON: `{ "error": "Too many requests. Please try again later." }`
  - Header: `Retry-After` (saat), `X-RateLimit-Remaining: 0`, `X-RateLimit-Reset` (epoch ms).
- **Nota seni bina Serverless**: Oleh kerana stor berada dalam memori proses, had kadar adalah per-instans pada Vercel Serverless Functions (tidak dikongsi secara global merentas kontena sejuk yang berbeza).

### 1.3 Sekatan Produksi `/api/openclaw/*` (`src/proxy.ts`)

Dalam `src/proxy.ts`, semua permintaan ke `/api/openclaw/*` disemak sebelum sampai ke route handler:

```ts
if (
  request.nextUrl.pathname.startsWith('/api/openclaw/') &&
  process.env.NODE_ENV === 'production' &&
  !process.env.OPENCLAW_GATEWAY_URL
) {
  return NextResponse.json(
    { error: 'OpenClaw gateway is disabled in production' },
    { status: 404 }
  )
}
```

- **Dalam produksi tanpa `OPENCLAW_GATEWAY_URL`**: Kesemua 10 laluan `/api/openclaw/*` mengembalikan **HTTP 404** secara automatik.
- **Dalam pembangunan atau apabila `OPENCLAW_GATEWAY_URL` ditetapkan**: Permintaan diteruskan kepada route handler (dan seterusnya kepada `updateSession(request)` Supabase SSR).

### 1.4 Prinsip Respons Jujur `HTTP 503` (Ketiadaan Kunci Env / Upstream Gagal)

QuranPulse **tidak memalsukan kejayaan** apabila pemboleh ubah persekitaran belum dikonfigurasi:

| Laluan | Pemboleh Ubah Diperlukan | Kelakuan Apabila Tiada |
| :--- | :--- | :--- |
| `POST /api/asr` | `GROQ_API_KEY` | Mengembalikan **HTTP 503** (`{ success: false, error: '... (GROQ_API_KEY tiada).' }`). |
| `POST /api/tts` | `TTS_API_KEY` atau `OPENAI_API_KEY` | Mengembalikan **HTTP 503** (`{ success: false, error: '... (TTS_API_KEY atau OPENAI_API_KEY tiada).' }`). |
| `POST /api/ustaz-ai` | `OPENAI_API_KEY` atau `GROQ_API_KEY` | Mengembalikan **HTTP 503** bersama `isFallback: true` serta `citations` & `fatwaReferences` tempatan yang sepadan (tanpa menjana teks LLM palsu). |
| `/api/supabase/*` (7 laluan) | `NEXT_PUBLIC_SUPABASE_URL` (`https://...`) & `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Mengembalikan **HTTP 503** daripada `getAuthenticatedUser()` sebelum sebarang capaian pangkalan data. |
| `/api/jakim/halal`, `/api/quran/surah`, `/api/quran/juz`, `/api/quran/tafsir` | Sumber upstream luaran | Mengembalikan **HTTP 503** + `Cache-Control: no-store` apabila `isFallback: true`. |
| `GET /api/openclaw/{status,models,sessions,skills,cron}` | `OPENCLAW_GATEWAY_URL` aktif | Mengembalikan **HTTP 503** jika gateway tidak boleh dicapai (dalam mod dev atau apabila URL diset tetapi servis mati). |

---

## 2. Jadual Induk Kesemua 29 Endpoint

| # | Laluan | Kaedah HTTP | Parameter / Badan Ringkas | `Cache-Control` | Rate Limit (`/60s`) | Keperluan Auth / Env |
| :-: | :--- | :--- | :--- | :--- | :-: | :--- |
| 1 | `/api` | `GET` | Tiada | `force-dynamic` | Tiada | Awam (pulang boolean `capabilities`) |
| 2 | `/api/asr` | `POST` | `multipart/form-data` (`file`/`audio`, `expectedText?`, `language?`) atau JSON (`audioBase64`, `expectedText?`, `language?`) | `no-store` | `15` | `GROQ_API_KEY` (503 jika tiada); had 3.5 MiB / 4.2 MB -> 413 |
| 3 | `/api/tts` | `POST` | JSON `{ text, voice?, speed? }` | `no-store` / `no-cache` | `20` | `TTS_API_KEY` atau `OPENAI_API_KEY` (503 jika tiada) |
| 4 | `/api/ustaz-ai` | `POST` | JSON `{ message, persona?, history?, depth?, enableFatwaDB? }` | `no-store` | `15` | `OPENAI_API_KEY` atau `GROQ_API_KEY` (503 + rujukan fatwa tempatan jika tiada) |
| 5 | `/api/jakim/zones` | `GET` | Tiada | `public, s-maxage=3600, stale-while-revalidate=86400` | `60` | Awam (52 zon JAKIM tempatan) |
| 6 | `/api/jakim/solat` | `GET` | `?zone=WPKL01&date=YYYY-MM-DD?` | CDN 1j/24j (`60s/300s` jika fallback) | `60` | Awam (`waktusolat.app` v2) |
| 7 | `/api/jakim/khutbah` | `GET` | `?date=YYYY-MM-DD?` | CDN 1j/24j (`60s/300s` jika fallback) | `30` | Awam (JAKIM e-Khutbah) |
| 8 | `/api/jakim/halal` | `GET` | `?code=<kod>` (max 80 aksara) | CDN 1j/24j (`no-store` + 503 jika fallback) | `30` | Awam (JAKIM Halal) |
| 9 | `/api/quran/surah` | `GET` | `?number=1..114?&edition=?` | CDN 1j/24j (`no-store` + 503 jika fallback) | `60` | Awam (`alquran.cloud`) |
| 10 | `/api/quran/juz` | `GET` | `?number=1..30?` | CDN 1j/24j (`no-store` + 503 jika fallback) | `60` | Awam (`alquran.cloud`) |
| 11 | `/api/quran/search` | `GET` | `?q=<teks>&language=ar\|ms\|en?` | `public, s-maxage=3600, stale-while-revalidate=86400` | `40` | Awam (`alquran.cloud`) |
| 12 | `/api/quran/tafsir` | `GET` | `?surah=1..114&ayah=1..n` | CDN 1j/24j (`no-store` + 503 jika fallback) | `40` | Awam (`alquran.cloud` / tafsir) |
| 13 | `/api/supabase/profile` | `GET`, `POST`, `PATCH` | JSON `{ username?, font_size? }` (tolak `xp`/`level`/`streak` -> 400) | `no-store` | `30` | Sesi Supabase (401) + Env (503) |
| 14 | `/api/supabase/xp` | `POST` | JSON `{ amount: 1..100, source }` | `no-store` | `30` | Sesi Supabase (401) + Env (503); `409` konflik serentak |
| 15 | `/api/supabase/bookmarks` | `GET`, `POST`, `DELETE` | `GET ?type=verses\|surahs`; `POST`/`DELETE` `{ type, surah_id, verse_number? }` | `no-store` | `30` | Sesi Supabase (401) + Env (503); `409` duplikat |
| 16 | `/api/supabase/reading` | `GET`, `POST` | `POST` `{ surah_id, verse_number, surah_name }` | `no-store` | `30` | Sesi Supabase (401) + Env (503) |
| 17 | `/api/supabase/iqra` | `GET`, `POST` | `POST` `{ book_number: 1..6, page_number: 1..50, completed }` | `no-store` | `30` | Sesi Supabase (401) + Env (503) |
| 18 | `/api/supabase/tasbih` | `GET`, `POST` | `POST` `{ count, target, total, dhikr_text }` | `no-store` | `30` | Sesi Supabase (401) + Env (503) |
| 19 | `/api/supabase/chat` | `GET`, `POST`, `DELETE` | `GET ?limit=1..200`; `POST` `{ role, content }` | `no-store` | `30` | Sesi Supabase (401) + Env (503) |
| 20 | `/api/openclaw/status` | `GET` | Tiada (proxy `GET /health`, timeout 5s) | `no-store` | `60` | 404 di prod jika `OPENCLAW_GATEWAY_URL` tiada; 503 jika offline |
| 21 | `/api/openclaw/models` | `GET` | Tiada (proxy `GET /api/models`, timeout 5s) | `no-store` | `30` | 404 di prod jika URL tiada; 503 jika offline |
| 22 | `/api/openclaw/sessions` | `GET` | Tiada (proxy `GET /api/sessions`, timeout 5s) | `no-store` | `30` | 404 di prod jika URL tiada; 503 jika offline |
| 23 | `/api/openclaw/skills` | `GET` | Tiada (proxy `GET /api/skills`, timeout 5s) | `no-store` | `30` | 404 di prod jika URL tiada; 503 jika offline |
| 24 | `/api/openclaw/cron` | `GET` | Tiada (proxy `GET /api/cron`, timeout 5s) | `no-store` | `30` | 404 di prod jika URL tiada; 503 jika offline |
| 25 | `/api/openclaw/chat` | `POST` | JSON `{ model?, messages, tools?, stream? }` (timeout 30s) | `no-store` | `20` | 404 di prod jika URL tiada; 500 jika ralat sambungan |
| 26 | `/api/openclaw/message` | `POST` | JSON bebas ke `POST /api/message` (timeout 30s) | `no-store` | `20` | 404 di prod jika URL tiada; 500 jika ralat sambungan |
| 27 | `/api/openclaw/generate` | `POST` | JSON `{ type: 'image'\|'video'\|'music', prompt, model? }` (timeout 30s) | `no-store` | `10` | 404 di prod jika URL tiada; 400 jika medan tidak sah |
| 28 | `/api/openclaw/web-search` | `POST` | JSON `{ query }` (timeout 10s) | `no-store` | `15` | 404 di prod jika URL tiada; 400 jika `query` tiada |
| 29 | `/api/openclaw/schedule-prayer` | `POST` | JSON `{ prayerName, time, channel? }` (timeout 10s) | `no-store` | `5` | 404 di prod jika URL tiada; 400 jika medan wajib tiada |

---

## 3. Spesifikasi Terperinci Mengikut Domain

### 3.1 Kesihatan & Keupayaan (`GET /api`)

- **Fail**: `src/app/api/route.ts`
- **Respons `200 OK`**:
  ```json
  {
    "status": "ok",
    "service": "QuranPulse API",
    "timestamp": "2026-12-28T00:00:00.000Z",
    "capabilities": {
      "groqConfigured": true,
      "llmConfigured": true,
      "ttsConfigured": false,
      "supabaseConfigured": true,
      "openclawGatewayUrlSet": false
    }
  }
  ```
- **Tujuan**: Membolehkan klien dan skrip pemantauan menyemak keupayaan pelayan secara selamat tanpa mendedahkan sebarang nilai kunci persekitaran.

---

### 3.2 AI, Transkripsi Suara & TTS

#### `POST /api/asr` (`src/app/api/asr/route.ts`, `maxDuration = 30`)

Transkripsi bacaan Arab melalui Groq Whisper (`whisper-large-v3-turbo`) serta penilaian padanan perkataan berasaskan teks ternormalisasi.

- **Had Saiz Payload (Wajib di bawah had 4.5 MB Vercel Serverless Functions)**:
  - **`multipart/form-data`**: Had maksimum **`3.5 MiB`** (`Math.floor(3.5 * 1024 * 1024)` = `3,670,016` bait) bagi medan `file` atau alias `audio`. Saiz melebihi had mengembalikan **HTTP 413**.
  - **`application/json` (`audioBase64`)**: Had maksimum **`4,200,000` aksara (~4.2 MB)** bagi rentetan `audioBase64` (dan hasil nyahkod binari juga disemak terhadap had `3.5 MiB`). Melebihi had mengembalikan **HTTP 413**.
- **Pengesanan Format Audio (Magic Bytes)**: Menyokong `audio/webm` (`.webm`), `audio/mp4` (`.m4a` untuk keserasian iOS Safari), `audio/ogg` (`.ogg`), `audio/mpeg` (`.mp3`), dan `audio/wav` (`.wav`).
- **Parameter**:
  - `file` atau `audio` (`multipart/form-data`) **atau** `audioBase64` (JSON).
  - `expectedText` (opsyenal, string bukan kosong): Apabila dibekalkan, bahasa lalai ditetapkan ke `'ar'` (melainkan `language` 2 huruf ISO diberi) dan respons menyertakan `wordEvaluations[]` (`green` `>=85%`, `yellow` `>=60%`, `red` `<60%`) + `overallScore`.
  - `language` (opsyenal): Kod ISO 2 huruf kecil (`^[a-z]{2}$`).
- **Kod Status**: `200`, `400` (payload kosong/tidak sah), `413` (melebihi had saiz), `429` (melebihi 15 req/min), `502` (Groq gagal/timeout 30s), `503` (`GROQ_API_KEY` tiada), `500`.
- **Nota Penilaian**: `scoringNote` menyatakan secara eksplisit bahawa skor berasaskan padanan teks normalisasi huruf Arab (bukan analisis akustik makhraj bertauliah).

#### `POST /api/tts` (`src/app/api/tts/route.ts`, `maxDuration = 30`)

Menjana audio ucapan MP3 melalui titik akhir serasi OpenAI `/audio/speech`.

- **Badan JSON**:
  - `text` (wajib, `1..1024` aksara).
  - `voice` (opsyenal, max 40 aksara; lalai `TTS_VOICE` atau `'alloy'`).
  - `speed` (opsyenal, nombor terhingga dikunci antara `0.5` hingga `2.0`; lalai `1.0`).
- **Konfigurasi Env**: `TTS_API_KEY` (fallback ke `OPENAI_API_KEY`), `TTS_BASE_URL` (lalai `https://api.openai.com/v1`), `TTS_MODEL` (lalai `tts-1`), `TTS_VOICE` (lalai `alloy`).
- **Kod Status**: `200` (binari `audio/mpeg` dengan `Cache-Control: no-cache`), `400`, `429` (20 req/min), `502` (upstream gagal/timeout 25s), `503` (kunci tiada), `500`.

#### `POST /api/ustaz-ai` (`src/app/api/ustaz-ai/route.ts`, `maxDuration = 30`)

Pembantu rujukan Islam Malaysia dengan RAG ringan terhadap `fatwa-db.json` tempatan (12 entri sampel termasuk rujukan wakaf).

- **Badan JSON**:
  - `message` (wajib, `1..4000` aksara).
  - `persona` (opsyenal): `'ustaz'` (Ustaz Azhar, lalai), `'ustazah'` (Ustazah Aishah), `'ustaz-zak'` (Ustaz Zak).
  - `depth` (opsyenal): `'ringkas'` | `'konteks'` (lalai) | `'mendalam'`.
  - `history` (opsyenal): Tatasusunan `{ role: 'user' | 'assistant', content: string }`, dihadkan kepada **8 mesej terakhir** dan maksimum **2000 aksara** setiap mesej.
  - `enableFatwaDB` (opsyenal, lalai `true`): Mengawal carian RAG tempatan (mengembalikan sehingga 3 padanan sebenar sahaja; pertanyaan tidak berkaitan menghasilkan `[]`).
- **Keutamaan Penyedia LLM**:
  1. `OPENAI_API_KEY` -> `${OPENAI_BASE_URL || 'https://api.openai.com/v1'}/chat/completions`, model `LLM_MODEL || 'gpt-4o-mini'`.
  2. `GROQ_API_KEY` -> `https://api.groq.com/openai/v1/chat/completions`, model `LLM_MODEL || 'openai/gpt-oss-20b'`.
- **Kod Status**: `200`, `400`, `429` (15 req/min), `502` (LLM gagal/timeout 30s), `503` (tiada `OPENAI_API_KEY`/`GROQ_API_KEY` — memulangkan `citations` & `fatwaReferences` tempatan secara jujur), `500`.

---

### 3.3 Data JAKIM Malaysia (`/api/jakim/*`)

Semua endpoint di bawah kumpulan ini menggunakan `export const dynamic = 'force-dynamic'` dan `src/lib/jakim-service.ts`:

- **`GET /api/jakim/zones`**: Memulangkan `total` (52 zon JAKIM seluruh Malaysia), `data`, dan `groupedByState`. Rate limit `60/60s`.
- **`GET /api/jakim/solat?zone=WPKL01&date=YYYY-MM-DD`**: Mengesahkan kod zon (atau alias sah) serta format tarikh `YYYY-MM-DD`. Mengambil waktu solat daripada `waktusolat.app` v2. Header `Cache-Control` dikecilkan kepada `s-maxage=60, stale-while-revalidate=300` apabila `isFallback: true`. Rate limit `60/60s`.
- **`GET /api/jakim/khutbah?date=YYYY-MM-DD`**: Mengambil senarai khutbah JAKIM (`friday`, `eid`, `ramadan`). Header cache sama seperti `/api/jakim/solat`. Rate limit `30/60s`.
- **`GET /api/jakim/halal?code=ABC123`**: Mengesahkan `code` (`1..80` aksara, regex `^[A-Za-z0-9._\-\/\s]+$`). Apabila upstream gagal (`isFallback: true`), mengembalikan **HTTP 503** + `Cache-Control: no-store`. Rate limit `30/60s`.

---

### 3.4 Data Al-Quran (`/api/quran/*`)

Semua endpoint di bawah kumpulan ini menggunakan `src/lib/quran-service.ts` (sumber `alquran.cloud` dengan cache dalam memori yang tidak menyimpan kegagalan kosong):

- **`GET /api/quran/surah`**: Tanpa `number` -> senarai 114 surah (`200`). Dengan `?number=1..114&edition=...` -> metadata surah & senarai ayat (`200`), atau **HTTP 503** + `no-store` jika `isFallback: true`. Rate limit `60/60s`.
- **`GET /api/quran/juz`**: Tanpa `number` -> senarai 30 juz (`200`). Dengan `?number=1..30` -> surah & ayat bagi juz tersebut (`200`), atau **HTTP 503** + `no-store` jika `isFallback: true`. Rate limit `60/60s`.
- **`GET /api/quran/search?q=<teks>&language=ar|ms|en`**: `q` wajib (`1..200` aksara), `language` lalai `'ar'`. Rate limit `40/60s`.
- **`GET /api/quran/tafsir?surah=1..114&ayah=1..n`**: Kedua-dua `surah` dan `ayah` wajib. Mengembalikan **HTTP 503** + `no-store` jika `isFallback: true`. Rate limit `40/60s`.

---

### 3.5 Penyegerakan Awan Supabase (`/api/supabase/*`)

Kesemua 7 endpoint berkongsi sifat berikut:
- **Rate limit**: `30 req / 60s` per IP per laluan.
- **Cache-Control**: `no-store`.
- **Pengesahan**: Cookie sesi `@supabase/ssr` melalui `getAuthenticatedUser()` (mematuhi PostgreSQL RLS).
  - Tiada env Supabase sah -> **HTTP 503**.
  - Tiada sesi log masuk -> **HTTP 401**.
- **Keselamatan Peranan**: `SUPABASE_SERVICE_ROLE_KEY` tidak digunakan dalam laluan pengguna (`createServiceRoleClient()` disekat dalam produksi melainkan `ALLOW_SERVICE_ROLE=1`).

Ringkasan kontrak setiap endpoint:

1. **`/api/supabase/profile`** (`GET`, `POST`, `PATCH`)
   - `POST` / `PATCH` hanya membenarkan `username` (`1..60` aksara) dan `font_size` (`'small' | 'medium' | 'large'`).
   - Sebarang percubaan menghantar `xp`, `level`, atau `streak` ditolak dengan **HTTP 400** kerana ketiga-tiganya diuruskan oleh pelayan.
2. **`/api/supabase/xp`** (`POST`)
   - Badan: `{ amount: integer (1..100), source: string (1..100 aksara) }`.
   - Formula tahap pelayan: `newLevel = Math.floor((currentXp + amount) / 500) + 1`.
   - Menggunakan kawalan serentak optimistik (`.eq('xp', currentXp)`) -> **HTTP 409** jika berlaku konflik serentak; menyisip rekod ke `xp_log`.
3. **`/api/supabase/bookmarks`** (`GET`, `POST`, `DELETE`)
   - Menyokong `type: 'verses' | 'surahs'` (`surah_id: 1..114`, `verse_number: 1..286` wajib bagi `'verses'`).
   - Duplikat (`23505`) pada `POST` mengembalikan **HTTP 409**.
4. **`/api/supabase/reading`** (`GET`, `POST`)
   - Upsert satu baris per pengguna (`onConflict: 'user_id'`) dengan `{ surah_id: 1..114, verse_number: 1..286, surah_name: 1..80 aksara }`.
5. **`/api/supabase/iqra`** (`GET`, `POST`)
   - Upsert kemajuan halaman (`onConflict: 'user_id,book_number,page_number'`) dengan `{ book_number: 1..6, page_number: 1..50, completed: boolean }`.
6. **`/api/supabase/tasbih`** (`GET`, `POST`)
   - Menyimpan/mengemas kini sesi tasbih terkini dengan `{ count: 0..100000, target: 1..10000, total: 0..10000000, dhikr_text: 1..200 aksara }`.
7. **`/api/supabase/chat`** (`GET`, `POST`, `DELETE`)
   - `GET ?limit=1..200` (lalai `50`), `POST { role: 'user' | 'assistant', content: 1..8000 aksara }`, `DELETE` memadam semua sejarah sembang pengguna.

---

### 3.6 Jambatan OpenClaw Gateway (`/api/openclaw/*`)

Kesemua 10 laluan bertindak sebagai proksi kepada `process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:3030'` (biasanya dijalankan oleh `mini-services/openclaw-gateway/index.ts`):

- **Perlindungan Produksi (`src/proxy.ts`)**: Mengembalikan **HTTP 404** jika `NODE_ENV === 'production'` dan `OPENCLAW_GATEWAY_URL` tidak ditetapkan.
- **Laluan Bacaan (`GET`)** — timeout `5s`, mengembalikan **HTTP 503** jika gateway tidak boleh dicapai:
  - `/api/openclaw/status` (`60/60s` -> `/health`)
  - `/api/openclaw/models` (`30/60s` -> `/api/models`)
  - `/api/openclaw/sessions` (`30/60s` -> `/api/sessions`)
  - `/api/openclaw/skills` (`30/60s` -> `/api/skills`)
  - `/api/openclaw/cron` (`30/60s` -> `/api/cron`)
- **Laluan Tindakan (`POST`)**:
  - `/api/openclaw/chat` (`20/60s`, timeout `30s` -> `/api/chat/completions`, lalai model `'openclaw/default'`).
  - `/api/openclaw/message` (`20/60s`, timeout `30s` -> `/api/message`).
  - `/api/openclaw/generate` (`10/60s`, timeout `30s` -> `/api/generate`; mengesahkan `type` dalam `['image', 'video', 'music']` dan `prompt` wajib -> `400`).
  - `/api/openclaw/web-search` (`15/60s`, timeout `10s` -> `/api/web-search`; `query` wajib -> `400`).
  - `/api/openclaw/schedule-prayer` (`5/60s`, timeout `10s` -> `/api/schedule-prayer`; `prayerName` & `time` wajib -> `400`).
