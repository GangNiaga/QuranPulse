# Panduan Deployment — QuranPulse Beta7

Dokumen ini menghuraikan prosedur deployment produksi dan setempat bagi **QuranPulse Beta7** merentasi tiga sasaran utama yang disokong oleh `next.config.ts`:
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
  - *Nota remote Git tempatan*: Repositori kerja mempunyai dua remote (`gangniaga` -> `GangNiaga/QuranPulse.git` dan `origin` -> `thisisniagahub/QuranPulseBeta7.git`). Pastikan penghantaran ke produksi dihantar ke remote & branch yang dipautkan ke projek Vercel `quranpulse` (`git push gangniaga main`).
- **Tetapan Binaan Vercel**:
  - Framework Preset: `Next.js`
  - Build Command: `next build` (atau `bun run build`)
  - Output Directory: lalai `.next` (jangan tetapkan `NEXT_PUBLIC_BUILD_TARGET=mobile` di Vercel!).

### 2.2 Had Platform & Tingkah Laku Produksi di Vercel

- **Tempoh Fungsi (`maxDuration = 30`)**: Ditetapkan secara eksplisit pada `/api/asr`, `/api/tts`, dan `/api/ustaz-ai`.
- **Had Saiz Request Body Vercel (4.5 MB)**: `/api/asr` menguatkuasakan had selamat lebih rendah (`3.5 MiB` multipart / `4.2 MB` base64 -> `HTTP 413`) supaya muatan ditolak dengan mesej jelas sebelum diputuskan oleh infrastruktur Vercel.
- **Sekatan Automatik `/api/openclaw/*`**: Selagi `OPENCLAW_GATEWAY_URL` **tidak** ditetapkan di Vercel, `src/proxy.ts` memulangkan **HTTP 404** untuk kesemua 10 laluan OpenClaw.
- **Edge CDN Caching**: Laluan awam `/api/jakim/*` dan `/api/quran/*` menggunakan `public, s-maxage=3600, stale-while-revalidate=86400`, manakala laluan sensitif/dinamik (`/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*`, `/api/openclaw/*`) dikunci dengan `Cache-Control: no-store`.

### 2.3 Senarai Penuh Pemboleh Ubah Persekitaran (`.env.example`)

Semua pemboleh ubah berikut dirujuk terus daripada `.env.example`:

| Pemboleh Ubah | Kategori | Wajib di Vercel? | Nilai Lalai / Format | Kesan Jika Tidak Ditetapkan |
| :--- | :--- | :---: | :--- | :--- |
| `GROQ_API_KEY` | ASR (`/api/asr`) & fallback Ustaz AI | Disyorkan | Rahsia (Server-only) | `/api/asr` memulangkan **HTTP 503**; `/api/ustaz-ai` jatuh ke `OPENAI_API_KEY` atau 503. |
| `OPENAI_API_KEY` | Ustaz AI (`/api/ustaz-ai`) & fallback TTS | Opsyenal* | Rahsia (Server-only) | Jika kedua-dua `OPENAI_API_KEY` & `GROQ_API_KEY` tiada, `/api/ustaz-ai` memulangkan **HTTP 503** bersama rujukan fatwa tempatan sahaja. |
| `OPENAI_BASE_URL` | Ustaz AI | Opsyenal | `https://api.openai.com/v1` | Guna URL lalai OpenAI (boleh ditukar ke penyedia serasi OpenAI). |
| `LLM_MODEL` | Ustaz AI | Opsyenal | `gpt-4o-mini` (OpenAI) / `openai/gpt-oss-20b` (Groq) | Guna model lalai mengikut penyedia aktif. |
| `TTS_API_KEY` | TTS (`/api/tts`) | Opsyenal | Rahsia (Server-only) | Fallback ke `OPENAI_API_KEY`; jika kedua-duanya tiada, `/api/tts` memulangkan **HTTP 503**. |
| `TTS_BASE_URL` | TTS | Opsyenal | `https://api.openai.com/v1` | Guna URL lalai OpenAI. |
| `TTS_MODEL` | TTS | Opsyenal | `tts-1` | Guna `tts-1`. |
| `TTS_VOICE` | TTS | Opsyenal | `alloy` | Guna `alloy`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth & Cloud Sync | Disyorkan | `https://<project-ref>.supabase.co` | `/api/supabase/*` memulangkan **HTTP 503** & `updateSession()` melangkau penyegaran sesi. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth & Cloud Sync | Disyorkan | Kunci Awam Anon Supabase | Sama seperti di atas. |
| `SUPABASE_SERVICE_ROLE_KEY` | Pentadbir (Bypass RLS) | **Jangan set melainkan perlu** | Rahsia (Server-only) | Tidak digunakan oleh mana-mana endpoint pengguna. |
| `ALLOW_SERVICE_ROLE` | Pengawal Bypass RLS | **Biarkan kosong di prod** | Kosong (`1` hanya untuk skrip admin) | Menghalang `createServiceRoleClient()` daripada dijalankan secara tidak sengaja dalam produksi. |
| `OPENCLAW_GATEWAY_URL` | OpenClaw Bridge | **Biarkan kosong di Vercel** | `http://localhost:3030` (dev) | Apabila kosong di produksi, `src/proxy.ts` menyekat `/api/openclaw/*` dengan **HTTP 404**. |
| `DATABASE_URL` | Prisma SQLite (Dev/Luar Talian) | Tidak digunakan di Vercel | `file:./db/custom.db` | Hanya untuk pembangunan/alat SQLite tempatan (`prisma/schema.prisma`). |
| `DIST_DIR` | Mini-service statik | Tidak digunakan di Vercel | `./dist` | Hanya digunakan oleh `mini-services/quranpulse/index.ts`. |
| `NEXT_PUBLIC_SUPPORT_QR_PATH` | Sokongan Operasi (QR TNG Statik) | Opsyenal | `/images/tng-qr.jpg` | Memaparkan imej QR sokongan lalai (infaq operasi / upah kejuruteraan halal, bukan kutipan wakaf tunai rasmi MAIN). |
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
1. `GET https://<domain-vercel>/api` mengembalikan HTTP `200` dengan `status: "ok"` dan bendera `capabilities` sepadan dengan env yang dikonfigurasi.
2. `GET https://<domain-vercel>/api/openclaw/status` mengembalikan **HTTP 404** jika `OPENCLAW_GATEWAY_URL` tidak ditetapkan.
3. `GET https://<domain-vercel>/api/jakim/zones` mengembalikan `200` dengan `total: 52` dan header `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`.
4. Sahkan skema pangkalan data Supabase (`supabase/schema.sql`) dan polisi RLS telah digunakan sekiranya Cloud Sync diaktifkan.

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

# 4. Jalankan pelayan produksi (skrip package.json: "bun .next/standalone/server.js")
PORT=3000 HOSTNAME=0.0.0.0 bun run start
```

### 3.2 Templat `Dockerfile` Multi-Stage (Rujukan)

> [!NOTE]
> Repositori ini **belum** menyertakan fail `Dockerfile` di direktori akar. Templat di bawah boleh digunakan secara terus untuk pembungkusan kontena Bun standalone:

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

### 3.3 Reverse Proxy (`Caddyfile`) & Mini-Services

- **`Caddyfile`** (sedia ada di akar projek): Mendengar pada port `:81` dan melakukan `reverse_proxy` ke `localhost:3000` (atau `localhost:{query.XTransformPort}`) sambil menghantar header `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, dan `X-Real-IP` yang diperlukan oleh rate limiter (`src/lib/api-auth.ts`). Untuk produksi internet awam, tambahkan blok domain HTTPS/TLS automatik Caddy.
- **`mini-services/openclaw-gateway/index.ts`** (opsyenal untuk self-host): Jambatan HTTP pada port `3030` yang menyambung ke OpenClaw Gateway (`127.0.0.1:18789`) dengan CORS terhad kepada `localhost`/`127.0.0.1` port `3000` & `3001`.
- **`mini-services/quranpulse/index.ts`** (opsyenal): Pelayan statik Bun pada port `5173` yang melayani direktori `DIST_DIR` dengan SPA fallback ke `index.html`.
- **Prisma SQLite (Pembangunan Luar Talian)**: `prisma/schema.prisma` mencerminkan jadual Supabase ke fail SQLite (`DATABASE_URL=file:./db/custom.db`) menggunakan `bun run db:generate` dan `bun run db:push`. Produksi menggunakan Supabase PostgreSQL (`supabase/schema.sql`).

---

## 4. Capacitor Android & iOS (Binaan Mudah Alih)

### 4.1 Konfigurasi Semasa (`capacitor.config.json`)

| Medan | Nilai |
| :--- | :--- |
| `appId` | `com.quranpulse.app` |
| `appName` | `QuranPulse` |
| `webDir` | `out` |
| `server.androidScheme` | `https` |
| `plugins.SplashScreen` | `launchShowDuration: 2000`, `backgroundColor: "#000000"`, `showSpinner: false` |

Status direktori natif dalam repositori semasa:
- **Android (`android/`)**: Sedia ada (projek Gradle + `com.quranpulse.app.MainActivity`).
- **iOS (`ios/`)**: Belum dijana dalam repositori ini; perlu dijana di macOS melalui `npx cap add ios` sebelum dibuka dalam Xcode.

### 4.2 Arahan Binaan & Penyegerakan

```bash
# Bina eksport statik (menetapkan NEXT_PUBLIC_BUILD_TARGET=mobile -> output: 'export') & segerak Capacitor
bun run build:mobile

# Atau langkah berasingan:
NEXT_PUBLIC_BUILD_TARGET=mobile npx next build
bun run cap:sync

# Buka IDE natif
bun run cap:android   # Android Studio
bun run cap:ios       # Xcode (macOS sahaja, selepas npx cap add ios)
```

### 4.3 Had Jujur Static Export (`output: 'export'`) bagi `/api/*`

> [!IMPORTANT]
> **Batasan Kritikal Static Export**: Apabila Next.js dibina dengan `output: 'export'` ke direktori `out/`, aplikasi mudah alih Capacitor hanya membungkus fail statik HTML/JS/CSS di dalam WebView peranti. **Tiada pelayan Next.js berjalan di dalam telefon.**

Implikasi langsung yang mesti difahami sebelum rilis Android/iOS:

1. **Kesemua 29 route `/api/*` dan `src/proxy.ts` TIDAK berfungsi secara tempatan**:
   - Sebarang panggilan relatif seperti `fetch('/api/asr')`, `fetch('/api/tts')`, `fetch('/api/ustaz-ai')`, `fetch('/api/jakim/solat')`, `fetch('/api/quran/surah')`, atau `fetch('/api/supabase/*')` akan memulangkan `404` / gagal dalam bundel statik `out/` kerana tiada pengendali pelayan di dalam WebView.
2. **Keperluan Pelayan API Luaran untuk Ciri Dinamik**:
   - Ciri yang bergantung pada kunci rahsia pelayan (`GROQ_API_KEY`, `OPENAI_API_KEY`, `TTS_API_KEY`) dan sesi pelayan **wajib** memanggil URL HTTPS pelayan produksi (contohnya deployment Vercel `quranpulse`) dengan dasar CORS yang diselaraskan, dan **jangan sekali-kali** memasukkan kunci rahsia tersebut ke dalam kod klien mudah alih.
3. **Interaksi Next.js `output: 'export'` dengan Route Handler Dinamik**:
   - Route handler yang mengisytiharkan `export const dynamic = 'force-dynamic'` atau kaedah `POST`/`PATCH`/`DELETE` tidak serasi dengan eksport statik tulen. Sebelum membina APK/IPA pengeluaran, pilih salah satu seni bina berikut dan sahkan binaan secara empirikal:
     - **Pilihan A (Disyorkan untuk pariti penuh ciri AI/API)**: Konfigurasikan Capacitor menggunakan `server.url` ke domain produksi Vercel HTTPS (WebView terhos dengan skrin luar talian/PWA fallback), atau
     - **Pilihan B (Binaan `out/` luar talian penuh)**: Asingkan/kecualikan direktori `src/app/api` semasa profil binaan statik mudah alih dan arahkan panggilan API klien melalui `NEXT_PUBLIC_API_BASE_URL` ke pelayan Vercel.
4. **Ciri Yang Kekal Berfungsi Luar Talian dalam WebView**: Komponen UI tempatan, kiraan Qibla (`qibla-utils`), SM-2 SRS (`srs-engine`), data Tahlil & Doa Arwah (`tahlil-data`), penjana kanvas Verse Poster 1080p (`verse-poster-canvas`), dan storan tempatan Zustand.
