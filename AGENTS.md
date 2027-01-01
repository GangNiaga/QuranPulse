# AGENTS.md — Pintu Masuk Ejen Pembangunan QuranPulse

> **Baca fail ini dahulu sebelum menyentuh sebarang fail.**
> Kemas kini terakhir: **2 Januari 2027** · Kepala (HEAD): `7816dcc` · Branch: `fix/remediation-v21` (push ke `main`)

## 1. Fakta Pantas (Semasa)

| Perkara | Nilai |
|---|---|
| **Repositori** | `G:\PROJECT-8\QuranPulseBeta7` — satu-satunya repositori produksi. JANGAN sentuh folder lama (`QuranPulse-v2-AI`, `QURANPULSE-V2027`, `D:/Quranpulsesuperappdevelopment-main`, dll.) |
| **Produksi live** | `https://quranpulse.gangniaga.my` (Vercel `sin1`, auto-deploy dari GitHub `main`) |
| **Domain mati** | `quranpulse.my` **EXPIRED** (21 Dis 2026) — jangan guna dalam sebarang pautan/metadata |
| **GitHub** | `https://github.com/GangNiaga/QuranPulse.git` — remote tempatan **`gangniaga`**, push produksi: `git push gangniaga <branch>:main` |
| **Ujian** | `bun test` → **266 lulus / 42 fail ujian**; `npx tsc --noEmit` bersih; `bun run lint` 0 ralat (±50 amaran sedia ada); `bun run build` lulus |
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
- **Ralat callback:** `/?auth_error=missing_code|exchange_failed|unexpected`. `src/proxy.ts` + `src/lib/supabase/middleware.ts` **tidak** intercept `/auth/callback`.
- **Env produksi (Vercel):** `GROQ_API_KEY` + `LLM_MODEL=openai/gpt-oss-120b` LIVE (live `/api/ustaz-ai` verified `provider:"groq"`, `isFallback:false`); `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` LIVE; `OPENAI_API_KEY` unset; `SUPABASE_SERVICE_ROLE_KEY` unset (tiada call site).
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
| `src/lib/rumi-policy.ts` | Penapis Rumi — **filter sahaja, TIDAK PERNAH edit teks Al-Quran** (sumber `api.alquran.cloud/v1`, edisi `quran-uthmani`) |
| `public/brand/` | `qp-mark.svg`, `qp-icon.svg`, lockup + varian monokrom |
| `docs/API.md` | Rujukan penuh laluan `/api/*` |

## 6. Garis Panduan Kandungan Wajib (Ringkas)

- **JAKIM 2024** dipetakan penuh dalam `ISLAMIC_CONTENT_GUIDELINES.md`. Sifar Rumi pada ayat Al-Quran (Perkara 6(d)); tiada penggambaran Nabi/Malaikat/Sahabat/Syaitan/Ghaibiyyat (Perkara 7, dipaksa dalam kod); tiada muzik latar pada bacaan (Perkara 2(f)).
- **0 iklan · 0 `AD_ID` · 0 penjejakan.** Wakaf tunai = MAIDAM/GoWakaf sahaja; TNG/DuitNow = Infaq Operasi (BUKAN wakaf).
- **Dedikasi Nadi 60 (fakta terkunci):** Allahyarham **Ab Shukor bin Nawi** (30 Ogos 1941 – 23 Disember 2026); pengasas **Megat Shazree Zainal bin Shukor**. Tiada tarikh "8 Disember", tiada harga tetap, tiada PII.
- **Status AI luar talian jujur:** runtime LiteRT-LM natif **TIDAK berfungsi** pada peranti ujian (`ERR_RUNTIME_UNAVAILABLE`) — jangan dakwa sebaliknya.

## 7. Gotcha Git & Deploy

- **Vercel CLI + API token rosak** (403) — redeploy hanya melalui `git push gangniaga <branch>:main` (auto-deploy ~1–2 minit).
- **`core.autocrlf=true`, tiada `.gitattributes`** — working tree ada hingar EOL + fail skill terpadam prap sedia ada. **Stage hanya fail task anda sendiri** (`git add <fail>`), jangan `git add -A`.
- Commit ikut Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.

## 8. NOT TESTED (Jangan Dakwa Berfungsi)

- Pautan pengesahan e-mel signup (Supabase `mailer_autoconfirm=false`)
- Iqra cloud sync (UI live) · viewport `360×800` · peranti Android sebenar
- Inference LiteRT-LM natif (`ERR_RUNTIME_UNAVAILABLE`) · React `#418` hydration mismatch (dilihat di produksi, belum disiasat)
- Account-linking penuh email+Google (provider sama, satu akaun Supabase)

## 9. Rujukan Lanjut

`README.md` (gambaran) · `ARCHITECTURE.md` (seni bina) · `BRAND_GUIDELINES.md` (jenama v2.0) · `ISLAMIC_CONTENT_GUIDELINES.md` (JAKIM 2024) · `WAQF.md` (wakaf/infaq) · `SECURITY.md` · `docs/API.md` · `ROADMAP.md` · `CHANGELOG.md`
