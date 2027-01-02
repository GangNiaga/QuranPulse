# Panduan Deployment — QuranPulse Beta7

Dokumen ini menghuraikan prosedur deployment produksi dan setempat bagi **QuranPulse Beta7** *(dikemas kini `2027-01-02` untuk selari dengan `Dockerfile`, `package.json`, 69 zon JAKIM, `19` route API, dan migrasi Supabase)* merentasi tiga sasaran utama yang disokong oleh `next.config.ts`:
1. **Vercel (Produksi Rasmi)**
2. **Docker / Bun Standalone (Self-Host)**
3. **Capacitor Android & iOS (Binaan Mudah Alih)**

> [!WARNING]
> **Keselamatan Rahsia**: Jangan sekali-kali komit `.env`, `.env.local`, kunci API, atau token peribadi ke dalam repositori Git. Gunakan papan pemuka rahsia Vercel, Docker secrets, atau pengurus pemboleh ubah persekitaran pelayan.

---

## 1. Matriks Mod Output (`next.config.ts`)

`next.config.ts` menentukan mod binaan Next.js (`16.1.1`) secara automatik berdasarkan pemboleh ubah persekitaran:

| Sasaran Deployment | Syarat Env | Nilai `output` | Sokongan `/api/*` & `src/proxy.ts` |
| :--- | :--- | :--- | :--- |
| **Vercel (Produksi)** | `VERCEL` ditetapkan (automatik di Vercel) | `undefined` (asli Vercel) | Penuh (Serverless Functions + Proxy + Edge CDN) |
| **Capacitor Mobile** | `NEXT_PUBLIC_BUILD_TARGET=mobile` atau `CAPACITOR_BUILD=true` | `'export'` (`out/`) | **TIADA secara lokal** (SPA statik sahaja — lihat Seksyen 4.3) |
| **Docker / Bun Standalone** | Lalai (selain dua di atas) | `'standalone'` (`.next/standalone/`) | Penuh (Pelayan Node/Bun tersendiri) |

Tetapan penting lain dalam `next.config.ts`:
- `images.unoptimized: true` (serasi eksport statik dan self-host tanpa pengoptimasi imej luaran).
- `typescript.ignoreBuildErrors: false` (binaan akan gagal serta-merta jika terdapat ralat jenis TypeScript).
- `reactStrictMode: false`.

---

## 2. Deployment Produksi di Vercel

### 2.1 Konfigurasi Projek & Auto-Deploy GitHub

- **Projek Vercel**: `quranpulse`
- **Domain Produksi Rasmi**: `https://quranpulse.gangniaga.my`
- **Konfigurasi `vercel.json`**:
  ```json
  {
    "$schema": "https://openapi.vercel.sh/vercel.json",
    "framework": "nextjs",
    "regions": ["sin1"]
  }
  ```
- **Wilayah (*Region*)**: `sin1` (Singapura) — mengoptimumkan kependaman untuk pengguna di Malaysia dan panggilan upstream JAKIM/Supabase serantau.
- **Auto-Deploy GitHub**: Terhubung kepada repositori `https://github.com/GangNiaga/QuranPulse.git` (remote Git tempatan `gangniaga`) pada branch **`main`**.
  - *Nota remote Git*: Remote tunggal kanonikal ialah `gangniaga` -> `GangNiaga/QuranPulse.git`. Push produksi: `git push gangniaga main`.
- **Tetapan Binaan Vercel**:
  - Framework Preset: `Next.js`
  - Build Command: `next build` (atau `bun run build`)
  - Output Directory: lalai `.next` (jangan tetapkan `NEXT_PUBLIC_BUILD_TARGET=mobile` di Vercel!).

### 2.2 Had Platform & Tingkah Laku Produksi di Vercel

- **Tempoh Fungsi (`maxDuration = 30`)**: Ditetapkan secara eksplisit pada `/api/asr`, `/api/tts`, dan `/api/ustaz-ai`.
- **Had Saiz Request Body Vercel (4.5 MB)**: `/api/asr` menguatkuasakan had selamat lebih rendah (**`3 MiB` multipart / `4.2 MB` base64** -> `HTTP 413`) dan `/api/ustaz-ai` menguatkuasakan had strim **`1 MB`** (`readBoundedJsonBody()`) tanpa bergantung pada header `Content-Length`.
- **Edge CDN Caching**: Laluan awam `/api/jakim/*` dan `/api/quran/*` menggunakan `public, s-maxage=3600, stale-while-revalidate=86400`, manakala laluan sensitif/dinamik (`/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*`) dikunci dengan `Cache-Control: no-store`.

### 2.3 Senarai Penuh Pemboleh Ubah Persekitaran (`.env.example`)

Semua pemboleh ubah berikut dirujuk terus daripada `.env.example`:

| Pemboleh Ubah | Kategori | Wajib di Vercel? | Nilai Lalai / Format | Kesan Jika Tidak Ditetapkan |
| :--- | :--- | :---: | :--- | :--- |
| `GROQ_API_KEY` | ASR (`/api/asr`) & fallback Ustaz AI | Disyorkan | Rahsia (Server-only) | `/api/asr` memulangkan **HTTP 503**; `/api/ustaz-ai` jatuh ke `OPENAI_API_KEY` atau 503. |
| `OPENAI_API_KEY` | Ustaz AI (`/api/ustaz-ai`) & fallback TTS | Opsyenal* | Rahsia (Server-only) | Jika kedua-dua `OPENAI_API_KEY` & `GROQ_API_KEY` tiada, `/api/ustaz-ai` memulangkan **HTTP 503** bersama rujukan fatwa tempatan sahaja. |
| `OPENAI_BASE_URL` | Ustaz AI | Opsyenal | `https://api.openai.com/v1` | Guna URL lalai OpenAI (boleh ditukar ke penyedia serasi OpenAI). |
| `LLM_MODEL` | Ustaz AI (legasi/fallback) | Opsyenal | `gpt-4o-mini` (OpenAI) / `openai/gpt-oss-120b` (Groq) | Fallback jika `OPENAI_MODEL` / `GROQ_MODEL` tidak ditetapkan. |
| `OPENAI_MODEL` | Ustaz AI (OpenAI) | Opsyenal | `gpt-4o-mini` | Memisahkan pemilihan model OpenAI daripada Groq. |
| `GROQ_MODEL` | Ustaz AI (Groq) | Opsyenal | `openai/gpt-oss-120b` | Memisahkan pemilihan model Groq daripada OpenAI. |
| `QF_CLIENT_ID` | Quran Foundation Content API v4 | Opsyenal | Rahsia (Server-only) | Jika bersama `QF_CLIENT_SECRET`, `/api/quran/tafsir` mengambil tafsir *allowlisted* melalui OAuth2 `client_credentials` (pengganti `api.quran.com/api/v4/*` yang ditamatkan `2026-12-01`). |
| `QF_CLIENT_SECRET` | Quran Foundation Content API v4 | Opsyenal | Rahsia (Server-only) | Pasangan OAuth2 bagi `QF_CLIENT_ID`. Tanpa keduanya, fallback jujur ke `ar.muyassar`. |
| `QF_OAUTH_TOKEN_URL` | Quran Foundation OAuth2 | Opsyenal | URL rasmi QF OAuth2 | Override token endpoint QF apabila diperlukan. |
| `NEXT_PUBLIC_EDGE_MODEL_BASE_URL` | Google AI Edge (Opt-In CDN) | Opsyenal | Kosong (opt-in) | Base URL CDN untuk muat turun *on-device weights* `.litertlm` / `.tflite` secara sukarela oleh pengguna. |
| `TTS_API_KEY` | TTS (`/api/tts`) | Opsyenal | Rahsia (Server-only) | Fallback ke `OPENAI_API_KEY`; jika kedua-duanya tiada, `/api/tts` memulangkan **HTTP 503**. |
| `TTS_BASE_URL` | TTS | Opsyenal | `https://api.openai.com/v1` | Guna URL lalai OpenAI. |
| `TTS_MODEL` | TTS | Opsyenal | `tts-1` | Guna `tts-1`. |
| `TTS_VOICE` | TTS | Opsyenal | `alloy` | Guna `alloy`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth & Cloud Sync | Disyorkan | `https://<project-ref>.supabase.co` | `/api/supabase/*` memulangkan **HTTP 503** & `updateSession()` melangkau penyegaran sesi. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth & Cloud Sync | Disyorkan | Kunci Awam Anon Supabase | Sama seperti di atas. |
| `SUPABASE_SERVICE_ROLE_KEY` | Pentadbir (Bypass RLS) | **Jangan set melainkan perlu** | Rahsia (Server-only) | Tidak digunakan oleh mana-mana endpoint pengguna. |
| `ALLOW_SERVICE_ROLE` | Pengawal Bypass RLS | **Biarkan kosong di prod** | Kosong (`1` hanya untuk skrip admin) | Menghalang `createServiceRoleClient()` daripada dijalankan secara tidak sengaja dalam produksi. |
| `NEXT_PUBLIC_SUPPORT_QR_PATH` | Sokongan Operasi (QR TNG Statik) | Opsyenal | Kosong (`Belum dikonfigurasi` jika tidak diset) | Hanya env-driven (tiada fallback nombor akaun/nama peribadi dalam kod `WakafView.tsx`). |
| `NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME` | Sokongan Operasi | Opsyenal | Rujuk `.env.example` | Nama penerima paparan UI sokongan. |
| `NEXT_PUBLIC_SUPPORT_PAYMENT_URL` | Sokongan Operasi | Opsyenal | URL pembayaran TNG | Pautan pembayaran langsung pada kad sokongan. |
| `NEXT_PUBLIC_SUPPORT_MERCHANT_NAME` | Sokongan Operasi | Opsyenal | Nama peniaga paparan | Label peniaga pada kad sokongan. |
| `NEXT_PUBLIC_SUPPORT_DUITNOW_ACCOUNT` | Sokongan Operasi | Opsyenal | Nombor akaun DuitNow paparan | Maklumat salinan DuitNow. |
| `NEXT_PUBLIC_SUPPORT_DUITNOW_BANK` | Sokongan Operasi | Opsyenal | `Touch 'n Go Digital` | Nama penyedia bank/e-dompet. |
| `NEXT_PUBLIC_SUPPORT_DUITNOW_NAME` | Sokongan Operasi | Opsyenal | Nama pemegang akaun | Nama paparan pengesahan. |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | Sokongan Operasi | Opsyenal | Kosong | Pautan hubungi WhatsApp disembunyikan jika kosong. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Sokongan Operasi | Opsyenal | Kosong | Pautan e-mel disembunyikan jika kosong. |
| `NEXT_PUBLIC_SUPPORT_TELEGRAM` | Sokongan Operasi | Opsyenal | Kosong | Pautan Telegram disembunyikan jika kosong. |

### 2.4 Pengesahan Pasca-Deploy Vercel

Selepas deploy selesai, sahkan perkara berikut:
1. `GET https://<domain-vercel>/api` mengembalikan HTTP `200` dengan `{ status: "ok", service: "QuranPulse API", timestamp }`.
2. `GET https://<domain-vercel>/api/jakim/zones` mengembalikan `200` dengan **`total: 69`** *(kemas kini `2027-01-02`: `SGR01–SGR09`, `SWK01–SWK12`, `PHG07`; kod `SGR10–SGR12`/`KTN03`/`PNG02` usang)* dan header `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`.
3. Sahkan skema pangkalan data Supabase (`supabase/schema.sql`, kini dikonsolidasi dengan `0021_remediation_v21.sql`) dan migrasi `supabase/migrations/0023_part2_features.sql` telah digunakan sekiranya Cloud Sync diaktifkan.
4. Semakan PWA (`2027-01-02`): `public/manifest.json` dan `public/manifest.webmanifest` adalah **sepadan byte-for-byte** (SHA-256 sama); `src/app/layout.tsx` merujuk `/manifest.json` dan `public/sw.js v1.4.0` memprecach kedua-duanya bersama semua 16 aset sedia ada.

---

## 3. Docker & Bun Standalone (Self-Host)

Apabila `VERCEL` dan `NEXT_PUBLIC_BUILD_TARGET=mobile` tidak ditetapkan, `next.config.ts` membina output **`standalone`** di `.next/standalone/`.

### 3.1 Pelancaran Terus dengan Bun

```bash
# 1. Pasang kebergantungan
bun install --frozen-lockfile

# 2. Bina produksi standalone
bun run build

# 3. Salin aset statik yang diperlukan oleh pelayan standalone
cp -r public .next/standalone/public
cp -r .next/static .next/standalone/.next/static

# 4. Jalankan pelayan produksi
#    - Bun:  "start": "bun .next/standalone/server.js"
#    - Node: "start:standalone": "node .next/standalone/server.js" (ditambah 2027-01-02)
PORT=3000 HOSTNAME=0.0.0.0 bun run start
# atau dengan Node.js:
PORT=3000 HOSTNAME=0.0.0.0 npm run start:standalone
```

### 3.2 `Dockerfile` Multi-Stage Produksi

> [!NOTE]
> *Pembetulan `2027-01-02`:* **`Dockerfile` wujud di direktori akar repositori** (`oven/bun:1-alpine`, 3 peringkat: `deps`, `builder`, `runner`, pengguna non-root `nextjs` UID `1001`, `CMD ["bun", "server.js"]`). Rujukan struktur semasa:

```dockerfile
# --- Stage 1: Dependencies & Build ---
FROM oven/bun:1-alpine AS builder
WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build

# --- Stage 2: Minimal Production Runner ---
FROM oven/bun:1-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["bun", "server.js"]
```

Jalankan kontena dengan fail env setempat (jangan bakar rahsia ke dalam imej):

```bash
docker build -t quranpulse:standalone .
docker run -d --name quranpulse -p 3000:3000 --env-file .env.local quranpulse:standalone
```

### 3.3 Reverse Proxy (deploy.sh/Caddy) & Penyimpanan

- **`deploy.sh`** (kemas kini v2.1) menjana Caddyfile berparameter (`DEPLOY_DOMAIN`), menyalin aset statik + `.env` runtime ke `.next/standalone`, dan menghantar header `X-Forwarded-For` yang diperlukan oleh rate limiter (`src/lib/api-auth.ts`). Untuk produksi internet awam, tambahkan blok domain HTTPS/TLS automatik Caddy.
- **Prisma/SQLite telah dibuang**; produksi menggunakan Supabase PostgreSQL (`supabase/schema.sql` telah dikonsolidasi dengan `0021_remediation_v21.sql`; migrasi tambahan `0022_add_user_id_indexes.sql` dan `0023_part2_features.sql` untuk 6 jadual PART2 cloud-sync dilaksanakan secara idempotent oleh pemilik DB).

---

## 4. Capacitor Android & iOS (Binaan Mudah Alih)

### 4.1 Konfigurasi Semasa (`capacitor.config.json`)

| Medan | Nilai |
| :--- | :--- |
| `appId` | `com.quranpulse.app` |
| `appName` | `QuranPulse Malaysia` |
| `webDir` | `out` |
| `server.androidScheme` | `https` |
| `plugins.SplashScreen` | `launchShowDuration: 2000`, `backgroundColor: "#000000"`, `showSpinner: false` |

Status direktori natif dalam repositori semasa:
- **Android (`android/`)**: Sedia ada (projek Gradle + `com.quranpulse.app.MainActivity`, `versionName "0.2.0-beta.7"`, `versionCode 1`, release `minifyEnabled false` — naikkan `versionCode` secara monotonik sebelum muat naik Play Store).
- **iOS (`ios/`)**: Belum dijana dalam repositori ini; perlu dijana di macOS melalui `npx cap add ios` sebelum dibuka dalam Xcode.

### 4.2 Arahan Binaan & Penyegerakan

```bash
# 1. Bina eksport statik mudah alih (NEXT_PUBLIC_BUILD_TARGET=mobile -> output: 'export')
npm run build:mobile

# 2. Segerakkan aset web & plugin Capacitor ke Android
npx cap sync android

# 3. Bina APK debug (Android)
cd android
.\gradlew.bat assembleDebug

# Opsyenal: Aktifkan runtime Google AI Edge LiteRT-LM sebenar melalui flag Gradle
.\gradlew.bat assembleDebug -PenableLiteRtLm=true

# Buka IDE natif
bun run cap:android   # Android Studio
bun run cap:ios       # Xcode (macOS sahaja, selepas npx cap add ios)
```

### 4.3 Had Jujur Static Export (`output: 'export'`) bagi `/api/*`

> [!IMPORTANT]
> **Batasan Kritikal Static Export**: Apabila Next.js dibina dengan `output: 'export'` ke direktori `out/`, aplikasi mudah alih Capacitor hanya membungkus fail statik HTML/JS/CSS di dalam WebView peranti. **Tiada pelayan Next.js berjalan di dalam telefon.**

Implikasi langsung yang mesti difahami sebelum rilis Android/iOS:

1. **Kesemua 19 route `/api/*` dan `src/proxy.ts` TIDAK berfungsi secara tempatan**:
   - Sebarang panggilan relatif seperti `fetch('/api/asr')`, `fetch('/api/tts')`, `fetch('/api/ustaz-ai')`, `fetch('/api/jakim/solat')`, `fetch('/api/quran/surah')`, atau `fetch('/api/supabase/*')` akan memulangkan `404` / gagal dalam bundel statik `out/` kerana tiada pengendali pelayan di dalam WebView.
2. **Keperluan Pelayan API Luaran untuk Ciri Dinamik**:
   - Ciri yang bergantung pada kunci rahsia pelayan (`GROQ_API_KEY`, `OPENAI_API_KEY`, `TTS_API_KEY`) dan sesi pelayan **wajib** memanggil URL HTTPS pelayan produksi (contohnya deployment Vercel `quranpulse`) dengan dasar CORS yang diselaraskan, dan **jangan sekali-kali** memasukkan kunci rahsia tersebut ke dalam kod klien mudah alih.
3. **Interaksi Next.js `output: 'export'` dengan Route Handler Dinamik**:
   - Route handler yang mengisytiharkan `export const dynamic = 'force-dynamic'` atau kaedah `POST`/`PATCH`/`DELETE` tidak serasi dengan eksport statik tulen. Sebelum membina APK/IPA pengeluaran, pilih salah satu seni bina berikut dan sahkan binaan secara empirikal:
     - **Pilihan A (Disyorkan untuk pariti penuh ciri AI/API)**: Konfigurasikan Capacitor menggunakan `server.url` ke domain produksi Vercel HTTPS (WebView terhos dengan skrin luar talian/PWA fallback), atau
     - **Pilihan B (Binaan `out/` luar talian penuh)**: Asingkan/kecualikan direktori `src/app/api` semasa profil binaan statik mudah alih dan arahkan panggilan API klien melalui `NEXT_PUBLIC_API_BASE_URL` ke pelayan Vercel.
4. **Ciri Yang Kekal Berfungsi Luar Talian dalam WebView**: Komponen UI tempatan, kiraan Qibla (`qibla-utils`), SM-2 SRS (`srs-engine`), data Tahlil & Doa Arwah (`tahlil-data`), penjana kanvas Verse Poster 1080p (`verse-poster-canvas`), dan storan tempatan Zustand.

