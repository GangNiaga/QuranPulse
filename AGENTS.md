# AGENTS.md — Pintu Masuk Ejen Pembangunan QuranPulse

> **Baca fail ini dahulu sebelum menyentuh sebarang fail.**
> Kemas kini terakhir: **2 Januari 2027** · Kepala (HEAD): `623f72b` *(sebelum ini tercatat `7816dcc`)* · Branch: `main` / `fix/remediation-v21` (push ke `main`)

## 1. Fakta Pantas (Semasa)

| Perkara | Nilai |
|---|---|
| **Repositori** | `G:\PROJECT-8\QuranPulseBeta7` — satu-satunya repositori produksi. JANGAN sentuh folder lama (`QuranPulse-v2-AI`, `QURANPULSE-V2027`, `D:/Quranpulsesuperappdevelopment-main`, dll.) |
| **Produksi live** | `https://quranpulse.gangniaga.my` (Vercel `sin1`, auto-deploy dari GitHub `main`) |
| **Domain mati** | `quranpulse.my` **EXPIRED** (21 Dis 2026) — jangan guna dalam sebarang pautan/metadata |
| **GitHub** | `https://github.com/GangNiaga/QuranPulse.git` — remote tempatan **`gangniaga`**, push produksi: `git push gangniaga <branch>:main` |
| **Ujian** | Pada `623f72b`: `bun test` → **266 lulus / 42 fail ujian**. Selepas Wave A (`2027-01-02`): **48 fail ujian** dalam `tests/` (suite tersasar hijau; verifikasi penuh `bun test` + `next build` + Playwright live **NOT TESTED** sehingga fasa pengesahan akhir) |
| **Stack** | Next.js ^16.1.1 (App Router), React 19, TypeScript 5 strict, Tailwind 4, Zustand 5, Capacitor 6, `@supabase/ssr` ^0.10.2 |
| **Versi** | `0.2.0-beta.7` (CHANGELOG `[Beta 7] 2026-12-31`) |

## 2. Perintah Wajib (Verifikasi Sebelum Laporkan Siap)

```bash
bun test              # 266/266 mesti lulus
npx tsc --noEmit      # 0 ralat TypeScript
bun run lint           # 0 ralat
bun run build          # next build mesti lulus
```

Ujian pelayar live (viewport `360×800` + `390×844`): 0 overlap, 0 horizontal overflow, 0 console error baharu, 0 HTTP 4xx/5xx tak dijangka. Pisahkan **OBSERVED** (diuji terus) daripada **NOT TESTED** — jangan dakwa siap daripada suntingan fail sahaja.

## 3. Auth & Supabase (LIVE — jangan rosakkan)

- **Projek Supabase:** `buzzfzyqxcbdvnqmroup` (sahaja; projek lain di luar skop).
- **Email/password + Google OAuth kedua-duanya live & E2E disahkan** (2027-01-02).
- **Aliran OAuth Google:** butang `AccountSettingsView.tsx` → `signInWithOAuth({provider:'google', redirectTo: origin + '/auth/callback', queryParams:{prompt:'select_account'}})` → PKCE `exchangeCodeForSession(code)` dalam `src/app/auth/callback/route.ts` → redirect sanitized `next` (relative-only, lalai `/`).
- **Ralat callback:** `/?auth_error=missing_code|exchange_failed|unexpected`. Matcher `src/proxy.ts` merangkumi `/auth/callback` (memanggil `updateSession()` untuk segarkan sesi tanpa menyekat atau *redirect*).
- **Env produksi (Vercel):** `GROQ_API_KEY` + `LLM_MODEL=openai/gpt-oss-120b` LIVE (live `/api/ustaz-ai` verified `provider:"groq"`, `isFallback:false`); `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` LIVE; `OPENAI_API_KEY` unset; `SUPABASE_SERVICE_ROLE_KEY` unset (tiada call site). Sokongan env baharu dalam kod (`2027-01-02`): `OPENAI_MODEL`, `GROQ_MODEL`, `QF_CLIENT_ID`, `QF_CLIENT_SECRET`, `QF_OAUTH_TOKEN_URL` (template `.env.example` telah dibersihkan kepada placeholder sahaja).
- **Fallback jujur:** e-Fatwa tempatan `src/lib/fatwa-db.json` (**11 entri**) kekal sebagai safety net bila Groq gagal.

## 4. OAuth Google — Fakta Operasi (GCP + Branding)

- **Projek GCP:** ID `quranpulse` (semua URL: `?project=quranpulse`). OAuth client `QuranPulse Supabase Auth` (`888601662138-jbfl9ipgcmih237fucobbioqbcnumqo2.apps.googleusercontent.com`).
- **Redirect URI Google = callback Supabase sahaja:** `https://buzzfzyqxcbdvnqmroup.supabase.co/auth/v1/callback`.
- **Client secrets:** `****0MSx` (lama) **Disabled**; `****8Dfr` (aktif, dalam use oleh Supabase) — **jangan disable/rotate `8Dfr`** tanpa menampal secret baharu ke Supabase dahulu.
- **Branding GCP: VERIFIED & live** — consent screen papar **"Sign in to QuranPulse"** + logo 120×120 + pautan privacy/terms sendiri. Authorized domain = apex `gangniaga.my`.
- **⚠️ FAIL KRITIKAL:** `public/googlee94ac1f80ae97c52.html` ialah fail verification Google Search Console (ownership domain). **JANGAN PADAM** — padam = branding Google jatuh balik ke nama domain Supabase.
- **Consent screen auto-skip** bila grant pengguna masih ada; untuk uji consent screen, revoke dahulu di `myaccount.google.com/permissions`.

## 5. Peta Fail Utama

| Laluan | Peranan |
|---|---|
| `src/components/quranpulse/tabs/tetapan/AccountSettingsView.tsx` | UI login/logout (email + Google, "atau" divider, Google G SVG) |
| `src/app/auth/callback/route.ts` | PKCE code exchange (server) |
| `src/lib/supabase/` | `client.ts`, `server.ts`, `middleware.ts`, `useSupabaseSync.ts`, `auth.ts` (mesej ralat BM) |
| `src/app/api/supabase/` | Profil + CRUD cloud sync (RLS — hanya pemilik boleh baca/tulis) |
| `src/app/api/ustaz-ai/` | Groq LLM + fallback e-Fatwa tempatan + `checkIslamicMediaPolicy()` pra-LLM |
| `src/lib/jakim-content-policy.ts` | `JAKIM_2024_SYSTEM_GUARDRAILS` + sekatan `JAKIM-2024-II-7` |
| `src/lib/ai-edge/rumi-policy.ts` | Penapis Rumi — **filter sahaja, TIDAK PERNAH edit teks Al-Quran** (sumber `api.alquran.cloud/v1`, edisi `quran-uthmani`; *pembetulan laluan 2027-01-02, bukan `src/lib/rumi-policy.ts`*) |
| `src/lib/malaysia-compliance.ts` | Pematuhan ASWJ/Syafi'i, 14 sajdah (`22:77`) + `38:24` Sujud Syukur, katalog & allowlist tafsir, metadata & atribusi Quran Foundation |
| `src/lib/wakaf-data.ts` | Data Wakaf/Fidyah/portal rasmi Malaysia (`gowakaf.ywm.gov.my`, `yayasanrestu.com`, `maiwp.gov.my`, `zakatselangor.com.my`) — **0 QR palsu / 0 akaun peribadi** |
| `src/lib/hijaiyah-audio.ts` | Peta 27 fail MP3 natif (`public/audio/hijaiyah/`); **`sin.mp3` (`س`) tiada pada cakera** → `resolveHijaiyahAudioUrl('sin'\|'س')` pulangkan `null` (fallback TTS) |
| `supabase/migrations/0023_part2_features.sql` | Migrasi idempotent 6 jadual cloud-sync (`srs_records`, `halaqah_circles`, `halaqah_claims`, `arwah_entries`, `qadha_logs`, `kuliah_notes`) dengan RLS `auth.uid() = user_id` |
| `public/brand/` | `qp-mark.svg`, `qp-icon.svg`, lockup + varian monokrom |
| `docs/API.md` | Rujukan penuh laluan `/api/*` |

## 6. Garis Panduan Kandungan Wajib (Ringkas)

- **JAKIM 2024** dipetakan penuh dalam `ISLAMIC_CONTENT_GUIDELINES.md`. Sifar Rumi pada ayat Al-Quran (Perkara 6(d)); tiada penggambaran Nabi/Malaikat/Sahabat/Syaitan/Ghaibiyyat (Perkara 7, dipaksa dalam kod); tiada muzik latar pada bacaan (Perkara 2(f)).
- **0 iklan · 0 `AD_ID` · 0 penjejakan.** Wakaf tunai = MAIN/MAIDAM/GoWakaf sahaja; **dilarang** menanam QR palsu atau fallback nombor akaun bank/nama peribadi dalam kod klien (`wakaf-data.ts` merujuk portal rasmi HTTPS sahaja).
- **Dedikasi Nadi 60 (fakta terkunci):** Allahyarham **Ab Shukor bin Nawi** (30 Ogos 1941 – 23 Disember 2026); pengasas **Megat Shazree Zainal bin Shukor**. Tiada tarikh "8 Disember", tiada harga tetap, tiada PII.
- **Status AI luar talian jujur:** runtime LiteRT-LM natif **TIDAK berfungsi** pada peranti ujian (`ERR_RUNTIME_UNAVAILABLE`) — jangan dakwa sebaliknya.

## 6A. Kemas Kini Disahkan `2027-01-02` (Audit REA, Malaysia & Wave A)

- **69 Zon Live JAKIM e-Solat (`2027-01-02`, `OBSERVED`):** Probe langsung `e-solat.gov.my` & `api.waktusolat.app/zones` mengesahkan **`SGR01–SGR09`** (Selangor 9 zon baharu kuat kuasa 1 Jan 2027), **`SWK01–SWK12`** (Sarawak 12 zon, timur-ke-barat Bario→Kuching), dan **`PHG07`** aktif. Kod **`SGR10–SGR12`**, **`KTN03`**, dan **`PNG02`** memulangkan **`NO_RECORD!`** (jangan guna; `/api/jakim/solat` pulangkan HTTP `400` dengan `deprecatedZone: true` bagi `KTN03`/`PNG02`). `qibla-utils.ts` kini selaras 1-to-1 dengan 69 zon ini.
- **Kecacatan `bearing` e-Solat JAKIM:** Medan `bearing` upstream rosak (`KDH05=219`, 10 zon kosong, nilai generik `292° 0′ 0″`) — dibuang oleh `/api/jakim/solat`; arah kiblat wajib dikira secara trigonometri sfera ke Kaabah (`21.422487, 39.826206`).
- **Penamatan API Legasi `quran.com` (`2026-12-01`):** `api.quran.com/api/v4/*` dan `api.qurancdn.com/api/qdc/*` menghantar header RFC 9745 `deprecation: @1796083200` (`2026-12-01T00:00:00Z`). Laluan pengganti rasmi ialah **Quran Foundation Content API v4** (`https://apis.quran.foundation/content/api/v4`, OAuth2 `client_credentials`, 300 req/min/IP). Wajib atribusi Quran Foundation; **dilarang** menggunakan kandungan QF untuk melatih, *fine-tune*, atau menilai model ML/AI.
- **Audio Hijaiyah:** `public/audio/hijaiyah/` mempunyai **27 MP3** sahaja — **`sin.mp3` (`س`) tiada** pada cakera di kedua-dua `QURANPULSE-PART2` dan `QuranPulseBeta7` (`HIJAIYAH_MISSING_AUDIO_LETTERS = ['sin']`; jatuh balik selamat ke TTS).
- **Modul PART2 yang di-port (Wave A):** `src/lib/smart-khatam.ts`, `src/lib/quran-vocab.ts`, `src/lib/audio-waveform.ts`, `src/lib/icon-system.ts`, `src/lib/theme-a11y.ts`, `src/lib/quranpulse-edge-studio.ts`, `src/lib/hijaiyah-audio.ts`, serta penggabungan `tahlil-data.ts` (`rumi: ''` bagi ayat al-Quran), `malaysia-seasonal.ts` (Istiwa' A'zam), `musafir-utils.ts` (81 km MKI Ke-118), `dua-collection-data.ts` (+9 entri ASWJ Malaysia).
- **Pangkalan Data & Skema:** `supabase/schema.sql` dikonsolidasi dengan hardening `0021_remediation_v21.sql` (column-level `GRANT`, `add_xp()` atomik, `handle_new_user()` `SECURITY DEFINER`); migrasi baharu `supabase/migrations/0023_part2_features.sql` menambah 6 jadual cloud-sync dengan RLS ketat.

## 7. Gotcha Git & Deploy

- **Vercel CLI + API token rosak** (403) — redeploy hanya melalui `git push gangniaga <branch>:main` (auto-deploy ~1–2 minit).
- **`core.autocrlf=true`, tiada `.gitattributes`** — working tree ada hingar EOL + fail skill terpadam prap sedia ada. **Stage hanya fail task anda sendiri** (`git add <fail>`), jangan `git add -A`.
- Commit ikut Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.

## 8. NOT TESTED (Jangan Dakwa Berfungsi)

- Pautan pengesahan e-mel signup (Supabase `mailer_autoconfirm=false`)
- Iqra cloud sync (UI live) · viewport `360×800` · peranti Android sebenar
- Inference LiteRT-LM natif (`ERR_RUNTIME_UNAVAILABLE`) · pengesahan Playwright live bagi pembetulan React `#418` (`5d86cee`, `623f72b`)
- Panggilan OAuth2 live ke `apis.quran.foundation/content/api/v4` (tiada kelayakan OAuth2 lagi) · status migrasi `0021`/`0022`/`0023` di DB Supabase live
- `next build` & `bun test` penuh selepas gabungan Wave A + Wave B (sedang menunggu pengesahan akhir)
- Account-linking penuh email+Google (provider sama, satu akaun Supabase)

## 9. Rujukan Lanjut

`README.md` (gambaran) · `ARCHITECTURE.md` (seni bina) · `BRAND_GUIDELINES.md` (jenama v2.0) · `ISLAMIC_CONTENT_GUIDELINES.md` (JAKIM 2024) · `WAQF.md` (wakaf/infaq) · `SECURITY.md` · `docs/API.md` · `ROADMAP.md` · `CHANGELOG.md`
