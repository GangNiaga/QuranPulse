# QuranPulse — Architecture Document

> **System Architecture & Technical Design**
> *Malaysia's First AI-Powered Quran Learning App*

**Version:** 7.2 (2027 Suite + Google AI Edge Fasa 1–3)  
**Last Updated:** 30 December 2026 *(nota koreksi kanonikal ditambah 2027-01-02 — rujuk §0 di bawah)*  
**Active Repository:** [GangNiaga/QuranPulse](https://github.com/GangNiaga/QuranPulse) (`main`, latest commit `d68d976` + A/B updates; HEAD disahkan `623f72b` pada `2027-01-02`)  
**Live Production:** [https://quranpulse.gangniaga.my](https://quranpulse.gangniaga.my) (Vercel `sin1`, auto-deploy)

**Status Terkini:** Aplikasi beroperasi pada **Next.js 16** (App Router + Turbopack + `src/proxy.ts`), **React 19**, **TypeScript strict**, **Tailwind CSS v4**, **Zustand 5**, **Capacitor 6** (Android SDK 35 + `LiteRtLmPlugin.java`), dan **Bun test** (`252 pass` across `40` test files). Dilengkapi Dwi-Tema **Raudhah V2027 (Light) + Calm OLED (Dark) + Auto-Solat MYT**, Floating 3D WebP Dock, `HomeTab` modular (`HomePrayerHero`, `HomeQuickCards`, `HomeDailyInspiration`), registri **`IBADAH_MODULES`** (`11` modul termasuk Koleksi Doa 2-lajur: `20` kategori / `44` doa), **`AsyncStateView`**, `.qp-elderly`, **`Ctrl+K`** di `AppShell` (`/` di `QuranTab`), `QuranAudioBar` terapung `fixed`, **`sw.js v1.4.0`** (SWR `/quran/*.json`), CSP ketat (`https://api.aladhan.com`), sanitasi ralat `/api/supabase/*` & `/api/ustaz-ai`, serta **`16` modul Google AI Edge** di `src/lib/ai-edge/` (model `.litertlm`/`.tflite` bersifat opt-in/luaran, tidak dibundel dalam APK/JS).

---

## 0. Kemas Kini Arkitektur & Peta Modul Sebenar (`2027-01-02` — Provenance Wave A)

> [!NOTE]
> Seksyen sejarah di bawah (v7.2, 30 Disember 2026) dikekalkan untuk provenance. Angka lama seperti `52 JAKIM zones`, `12` entri fatwa, `16` modul AI Edge, dan `48 pass / 9 test files` telah **digantikan** oleh fakta `OBSERVED` di bawah.

- **Statistik Sebenar (`2027-01-02`):** `69` zon live JAKIM 2027 (`SGR01–SGR09`, `SWK01–SWK12`, `PHG07`; `SGR10–SGR12`/`KTN03`/`PNG02` = `NO_RECORD!`), `11` entri `src/lib/fatwa-db.json`, `18` modul `src/lib/ai-edge/`, dan **`48` fail ujian** dalam `tests/` (korpus Al-Quran offline penuh: 114 surah / 6,236 ayat / 604 halaman di `public/quran/quran-uthmani-ms.json`).
- **Peta Modul Baharu & Gabungan (Wave A):**

| Fail / Laluan | Tanggungjawab |
|---|---|
| `src/lib/malaysia-compliance.ts` | Sumber kebenaran tunggal pematuhan Malaysia: `ASWJ_FRAMEWORK`, `SYAFII_SAJDAH_AYAHS` (14 tepat termasuk `22:77`), `SUJUD_SYUKUR_AYAHS` (`['38:24']`), `TAFSIR_ALLOWLIST_IDS` (8 ID) & `TAFSIR_CATALOG` (24 entri), `QURAN_COM_LEGACY_DEPRECATION_DATE` (`2026-12-01`), `QF_CONTENT_API_BASE`, `QF_ATTRIBUTION_TEXT`, `QF_NO_AI_TRAINING_NOTE`, `dedupJuzs`, `normalizeReciterAudioUrl`, `sanitizeTimingSegments`, `MALAYSIA_PRAYER_CALC_PARAMS`/sudut `18°`/`18°`/`81 km`, `MABIMS_CRITERIA`, `ISTIWA_AZAM_DATES`, `QURANCOM_TAJWID_CLASS_MAP` (17 kelas termasuk `ikhafa`, `qalaqah`, `idgham_wo_ghunnah`), dan penafian wajib `ms-MY` |
| `src/lib/wakaf-data.ts` | Logik domain Wakaf/Fidyah/Infaq & portal rasmi Malaysia (`gowakaf.ywm.gov.my`, `yayasanrestu.com`, `maiwp.gov.my`, `zakatselangor.com.my`) — sifar QR palsu atau fallback akaun peribadi |
| `src/lib/smart-khatam.ts` | Perancang Khatam 5 waktu (Mod Uzur), `OFFLINE_SURAH_PACKS`, Halaqah 30 Juzuk (`ms-MY`), dan carian palet arahan sejagat |
| `src/lib/quran-vocab.ts` | Kamus kosa kata al-Quran (berpasangan Arab; transliterasi pilihan sahaja) |
| `src/lib/audio-waveform.ts` | Matematik gelombang audio FNV-1a dan format masa deterministik |
| `src/lib/icon-system.ts` | Katalog 21 ikon Nadi Wahyu dengan jenis TypeScript kendiri |
| `src/lib/theme-a11y.ts` | Semakan kontras WCAG 2.1, palet langit 6 waktu solat, `resolveActivePrayerSchedule`, `getTasbihMilestoneAnnouncement` |
| `src/lib/quranpulse-edge-studio.ts` | Pembantu tambahan Edge Studio (`DEFAULT_ISLAMIC_VOCABULARY` 69 zon, `synthesizeKuliahNotes`, `USTAZ_AGENT_SKILLS`, `evaluateIqraDecision`, `UMRAH_OFFLINE_PACKS` 81 km & 0 Rumi, `buildDefaultLocalKnowledgeDocs`) |
| `src/lib/hijaiyah-audio.ts` | Peta 27 fail MP3 natif (`public/audio/hijaiyah/`) + `HIJAIYAH_MISSING_AUDIO_LETTERS = ['sin']` (`sin.mp3` tiada pada cakera → fallback TTS) |
| `public/assets/aistudio/*` | 6 emblem PNG mampat (`~145.9 KB`) |
| `supabase/schema.sql` | Dikonsolidasi dengan hardening `0021_remediation_v21.sql` (column-level `GRANT`, `profiles` RLS ketat, `xp_log` read-only klien, RPC atomik `add_xp()`, `handle_new_user()` `SECURITY DEFINER`) |
| `supabase/migrations/0023_part2_features.sql` | Migrasi idempotent bagi 6 jadual baharu (`srs_records`, `halaqah_circles`, `halaqah_claims`, `arwah_entries`, `qadha_logs`, `kuliah_notes`) dengan RLS `auth.uid() = user_id`, geran `authenticated`-sahaja, indeks `user_id`, dan trigger `updated_at` |

- **Pematuhan Atribusi & Terma Quran Foundation (QF):**
  - API legasi `api.quran.com/api/v4/*` dan `api.qurancdn.com/api/qdc/*` telah **deprecated sejak `2026-12-01`** (`deprecation: @1796083200`). Pengganti rasmi: **Quran Foundation Content API v4** (`https://apis.quran.foundation/content/api/v4`, OAuth2 `client_credentials` via `https://oauth2.quran.foundation/oauth2/token`, header `x-client-id` & `x-auth-token`, had kadar rasmi **300 req/min setiap IP**).
  - `/api/quran/tafsir` menyokong panggilan berotentikasi QF v4 secara pilihan (apabila `QF_CLIENT_ID` & `QF_CLIENT_SECRET` ditetapkan) dengan fallback `ar.muyassar` (`api.alquran.cloud`), serta memulangkan `attribution: QF_ATTRIBUTION_TEXT`.
  - **Terma Wajib QF:** Atribusi jelas kepada Quran Foundation dalam aplikasi/kredit; **larangan keras** menggunakan kandungan QF untuk melatih, *fine-tune*, atau menilai model ML/AI (`QF_NO_AI_TRAINING_NOTE`); larangan edaran semula data mentah sebagai dataset/API; nyahaktifkan auto-translate pelayar pada terjemahan al-Quran.
- **Keselamatan Pelayan Statik & Env (`2027-01-02`):** `mini-services/quranpulse/index.ts` dilengkapi `resolveSafeStaticPath` (sekatan *path traversal*, decode guard, null-byte/backslash/sibling-prefix) dan `import.meta.main` guard. `ANDROID` `versionName` diselaraskan ke `"0.2.0-beta.7"`.

---

---

## 1. System Overview

### High-Level Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                          │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    Next.js 16 App Router                     │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │ │
│  │  │ HomeTab  │ │ QuranTab │ │UstazAITab│ │ IbadahTab│      │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │ │
│  │  ┌──────────┐                                               │ │
│  │  │ IqraTab  │     AppShell (Tab Navigation)                 │ │
│  │  └──────────┘                                               │ │
│  │  ┌─────────────────────────────────────────────────────┐    │ │
│  │  │          Zustand Store + localStorage Persist        │    │ │
│  │  └─────────────────────────────────────────────────────┘    │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   Caddy Gateway    │
                    │   (Port 443/80)    │
                    └─────────┬─────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                     │
    ┌────▼─────┐      ┌──────▼──────┐      ┌──────▼──────┐
    │ Next.js   │      │ External    │      │  External   │
    │ API       │      │ APIs        │      │  APIs       │
    │ (Port     │      │             │      │             │
    │  3000)    │      │             │      │  • alquran  │
    │           │      │             │      │  • waktusolat│
    │ /api/*    │      │             │      │  • aladhan  │
    │           │      │             │      │  • halal    │
    └────┬──────┘      └──────┬──────┘      └─────────────┘
         │                    │
    ┌────▼──────┐
    │ Supabase  │
    │ (Cloud    │
    │  PG+RLS)  │
    └───────────┘
```

---

## 2. Frontend Architecture

### 2.1 Next.js 16.2.11 App Router & `src/proxy.ts`

QuranPulse uses a **single-page, mobile-first tab architecture** powered by **Next.js 16.2.11** (App Router + Turbopack) and **React 19**. Navigation occurs client-side inside `AppShell` with deep-link support via `/?tab=quran|iqra|ibadah|ustaz-ai|home` and `/?tab=ibadah&view=<subtab>`.

```
src/
├── proxy.ts            → Next.js 16 request proxy (production guard for Supabase session refresh)
└── app/
    ├── layout.tsx      → Root layout (5 next/font/google fonts, metadataBase, OG, PWA ServiceWorkerRegister, Toaster)
    ├── page.tsx        → Entry point (SplashScreen → AppShell)
    ├── globals.css     → Tailwind v4 + 5 theme token sets (oled default, navy, raudhah, parchment, sapphire)
    └── api/            → Server-side Route Handlers
```

**Key decisions:**
- **Adaptive output mode (`next.config.ts`):** `undefined` on Vercel (`process.env.VERCEL`), `'export'` for Capacitor mobile static builds (`NEXT_PUBLIC_BUILD_TARGET=mobile`), and `'standalone'` for Docker/Bun self-hosting.
- **No SSR for tab content:** All interactive tab components use `'use client'` with hydration-safe state (`useSyncExternalStore` / deferred effects).
- **Zero-Overlap Mobile-First Viewport:** `max-w-lg sm:max-w-xl md:max-w-2xl mx-auto` with `100dvh` viewport lock on `ustaz-ai` so the chat composer stays pinned above mobile keyboards.
- **Strict TypeScript:** `ignoreBuildErrors: false` enforced in `next.config.ts`.

### 2.2 Component Hierarchy & 5 Main Tabs

```
RootLayout (layout.tsx — Geist, Geist Mono, Amiri, Outfit, Reem Kufi)
  └── Page (page.tsx)
      ├── SplashScreen (Calm OLED #000000 + #D4AF37, qp-mark.svg, prefers-reduced-motion)
      └── AppShell (Zero-Overlap Mobile-First Shell)
          ├── Sticky Top Bar (safe-area-inset-top, z-40)
          │   ├── BrandMark + QURAN PULSE wordmark (+ Fokus badge)
          │   └── AzanNotifier (inlineTrigger) · Mod Fokus · ThemeSwitcherModal (5 themes)
          ├── PwaInstallBanner
          ├── Main Content Area (single safe-area-inset-bottom clearance + Ctrl+K palette)
          │   └── [ActiveTab Component]
          │       ├── HomeTab (HomePrayerHero [aria-live="off"], HomeQuickCards, HomeDailyInspiration, QuickActionsBar)
          │       ├── QuranTab (Surah/Mushaf 604/Juz, / search, ShazamQuranCard, MushafScannerModal, QuranAudioBar fixed, VersePosterModal)
          │       ├── IbadahTab (IBADAH_MODULES unified registry: 11 modules incl. Koleksi Doa 2-col [20 kat / 44 doa, DuaCardArtwork], TahlilView + EloquentDictatePanel, KhutbahView + TadabburForesightCard)
          │       ├── IqraTab (Iqra 1–6, Makhraj, Tajwid, Mod Kelas Mengaji)
          │       └── TetapanTab (JAKIM Zone, AzanHealthCard, AiEdgeSettingsView [WebGPU/WebNN/RAM + 4 opt-in models], .qp-elderly)
          └── Floating 3D WebP Dock (5 tabs: Utama, Quran, Ibadah, Belajar, Tetapan; hidden in Focus Mode)
```

### 2.2.1 Client-Side Studio Poster Canvas Engine (`src/lib/verse-poster-canvas.ts` + `VersePosterModal.tsx`)

Both `QuranTab` (ayah sharing) and `TahlilView` (Doa Arwah sharing) invoke `VersePosterModal`, which renders high-resolution PNG posters **100% client-side on HTML5 Canvas** with zero server uploads:
- **3 Aspect Ratios (`POSTER_ASPECTS`):** `story` (`1080×1920`, `topSafePx: 230`, `bottomSafePx: 290`), `square` (`1080×1080`, `topSafePx: 92`, `bottomSafePx: 148`), `portrait` (`1080×1350`, `topSafePx: 112`, `bottomSafePx: 172`).
- **6 Built-in Themes (`POSTER_THEMES`) + Custom Photo:** `obsidian-gold` (Calm OLED), `raudhah-emerald` (Raudhah), `kaabah-kiswah` (Kiswah), `makkah-parchment` (Mushaf light mode), `fajr-horizon` (Fajar), `royal-sapphire` (Nilam), plus local `URL.createObjectURL` photo upload with automatic dark readability gradient scrim (`rgba(0,0,0,0.56)` → `0.46` → `0.68`).
- **Multi-Verse Combining:** Combines 1–3 consecutive verses (`verseSpan: 1 | 2 | 3`) with RTL Arabic line wrapping, font scale (`sm`/`md`/`lg`), Malay/English translation toggles, and optional dedication (`<= 72` chars).
- **Mandatory Permanent Official Watermark:** Subtle center `/brand/qp-mark.svg` emblem (`5.5%–6%` opacity) + bottom pill bar (`540×82px`) displaying `qp-mark.svg`, **`QURAN PULSE · نبض القرآن`**, and `quranpulse.gangniaga.my` (with vector Rub el Hizb + Nadi 60 fallback if SVG fails).
- **Share Pipeline:** `exportCanvasToPngBlob()` → Web Share API (`navigator.share({ files })` when `navigator.canShare({ files })` returns true), automatic desktop fallback (download PNG + copy caption), plus WhatsApp text share (`https://wa.me/?text=...`) and clipboard copy.

### 2.2.2 Tahlil & Doa Arwah Module (`src/lib/tahlil-data.ts` + `TahlilView.tsx`)

Accessible under `IbadahTab` → `tahlil` (subtab 2 of 9):
- **2 Guided Modes:** `ringkas` & `lengkap` structured according to Malaysian tahlil practice with per-step repeat counters and XP tracking.
- **Dynamic Arabic Pronouns:** `male` (`لَهُ / وَارْحَمْهُ`), `female` (`لَهَا / وَارْحَمْهَا`), and `plural` (`لَهُمْ / وَارْحَمْهُمْ`) across Arabic, Rumi, and Malay translation.
- **Local-First Privacy:** Personal arwah names and pronoun preference persist strictly in browser `localStorage` (`qp-tahlil-arwah-list`, `qp-tahlil-pronoun`) — never transmitted to backend APIs.
- **Session Helpers:** Screen Wake Lock (`useWakeLock`), direct jump to Surah Yasin (`Surah 36`), and one-tap **Studio Poster Doa Arwah** export.

### 2.3 State Management

**Zustand 5 + persist middleware** is the sole state management solution:

```typescript
// Store: /src/stores/quranpulse-store.ts
useQuranPulseStore (Zustand + persist)
  ├── Navigation: activeTab, setActiveTab
  ├── Profile: userName, xp, level, streak, addXp, incrementStreak
  ├── Bookmarks: bookmarkedVerses, bookmarkedSurahs, toggleVerseBookmark, toggleSurahBookmark
  ├── Reading: lastReadSurah, lastReadVerse, lastReadAyah, lastReadSurahName, fontSize, setLastRead
  ├── Tasbih: tasbihCount, tasbihTarget, tasbihTotal, incrementTasbih, resetTasbih
  ├── Tasbih Settings: tasbihVibration, tasbihSound, tasbihVibrationPattern, tasbihSessions
  ├── Iqra: iqraBook, iqraPage, setIqraBook, setIqraPage
  ├── Prayer Zone: selectedZone, prayerZone, setPrayerZone
  └── Hafazan: hafazanProgress, updateHafazanVerse, getHafazanVerse, getWeakVerses, getDailyReviewVerses
```

**Persistence strategy:**
- **localStorage** via Zustand `persist` + `createJSONStorage`
- **Partialize** — only essential fields persisted (not functions or transient state)
- **SSR-safe** — in-memory fallback when `window` is undefined
- **Storage key:** `quranpulse-storage`

### 2.4 Routing

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `page.tsx` → `AppShell` | Single entry point, tab-based navigation |

**Tab navigation** is handled entirely client-side:

```typescript
// Tab switching via Zustand store
const { activeTab, setActiveTab } = useQuranPulseStore()

// Available tabs
type TabId = 'home' | 'quran' | 'ustaz-ai' | 'ibadah' | 'iqra' | 'more'
```

### 2.5 Theme & Typography System

**Calm OLED (`oled`)** is the 2027 default theme (`#000000` + `#D4AF37`), with 4 additional selectable themes (`navy`, `raudhah`, `parchment` light mode, `sapphire`) managed via `data-theme` in `src/app/globals.css` and `ThemeSwitcherModal.tsx`:

```css
/* Default Calm OLED Tokens (:root & [data-theme="oled"]) */
--qp-bg-deep: #000000        /* Pure OLED canvas */
--qp-bg-medium: #0a0a0a      /* Sticky bars & Bento card surfaces */
--qp-bg-light: #141417       /* Hover states & secondary controls */
--qp-border: rgba(255, 255, 255, 0.08)
--qp-accent: #d4af37         /* Gold primary accent */
--qp-gold: #d4af37           /* Gold highlights & active states */
--qp-text: #f4f4f5           /* Primary text */
--qp-text-secondary: #a1a1aa /* Secondary text */
--qp-text-muted: #71717a     /* Meta captions */

/* Typography (self-hosted via next/font/google in layout.tsx) */
--font-logo: var(--font-outfit)     /* QURAN PULSE wordmark */
--font-kufi: var(--font-reem-kufi)  /* نبض القرآن Arabic accent */
--font-sans: var(--font-geist-sans) /* Primary UI */
--font-mono: var(--font-geist-mono) /* Counters, prayer times, codes */
--font-amiri                        /* Quran & Doa Arabic RTL script */
```

Full color/theme token tables and poster layout specs live in [DESIGN.md](./DESIGN.md) and [BRAND_GUIDELINES.md](./BRAND_GUIDELINES.md).

---

## 3. Backend Architecture

### 3.1 API Routes (Next.js API Handlers)

All API routes follow the Next.js 16 Route Handler pattern:

```
src/app/api/
├── quran/
│   ├── surah/route.ts       GET  — Surah list or specific surah with ayahs
│   ├── search/route.ts      GET  — Search Quran text (ar/ms/en)
│   ├── juz/route.ts         GET  — Juz list or specific juz with ayahs
│   └── tafsir/route.ts      GET  — Tafsir for a specific ayah
├── jakim/
│   ├── solat/route.ts       GET  — JAKIM prayer times by zone
│   ├── zones/route.ts       GET  — List all 52 JAKIM zones
│   ├── khutbah/route.ts     GET  — JAKIM khutbah entries
│   └── halal/route.ts       GET  — JAKIM halal certification lookup
├── ustaz-ai/route.ts        POST — Classic / Fatwa-RAG AI Islamic chatbot (rate-limited)
├── tts/route.ts             POST — Text-to-speech synthesis
├── asr/route.ts             POST — Speech-to-text transcription
├── supabase/
│   ├── profile/route.ts     GET/POST — User profile sync
│   ├── bookmarks/route.ts   GET/POST — Bookmarks sync
│   ├── reading/route.ts     GET/POST — Reading progress sync
│   ├── xp/route.ts          GET/POST — XP/level sync
│   ├── tasbih/route.ts      GET/POST — Tasbih sessions sync
│   ├── iqra/route.ts        GET/POST — Iqra progress sync
│   └── chat/route.ts        GET/POST — Chat messages sync
```

### 3.2 External API Integrations

#### alquran.cloud (Quran Data)
```
Base URL: https://api.alquran.cloud/v1
Endpoints used:
  GET /surah                    → All 114 surahs metadata
  GET /surah/{number}/quran-uthmani  → Arabic text
  GET /surah/{number}/ms.basmeih     → Malay translation
  GET /surah/{number}/en.sahih       → English translation
  GET /ayah/{number}/{edition}       → Single ayah
  GET /search/{query}/{edition}      → Text search
Cache: In-memory Map with 1-hour TTL
Fallback: Local SURAH_DATA array (114 surahs)
```

#### waktusolat.app (JAKIM Prayer Times)
```
Base URL: https://api.waktusolat.app
Endpoints used:
  GET /solat/{zone}/{year}/{month}/{day}  → Prayer times for zone+date
Cache: In-memory Map with 1-hour TTL (10min for fallback data)
Fallback: Hardcoded KL default times
```

#### aladhan.com (Islamic Calendar)
```
Base URL: https://api.aladhan.com/v1
Endpoints used:
  GET /hpiCalendarByHijriYear/{year}  → Full Hijri year calendar
Cache: In-memory Map with 30-day TTL
Fallback: Local calendar generation with notable days
```

#### halal.gov.my (JAKIM Halal)
```
Base URL: https://halal.gov.my/v2/api/v1
Endpoints used:
  GET /products/{code}  → Halal certification status
Cache: In-memory Map with 1-hour TTL (5min for unknown status)
Fallback: Return "unknown" status
```

### 3.3 AI Integration (Classic / Fatwa-RAG & Voice)

Primary production AI capabilities run server-side in Route Handlers with rate limiting (`src/lib/api-auth.ts`, `src/lib/rate-limit.ts`) and `Cache-Control: no-store`:

| Capability | API Route | Implementation | Use Case |
|-----------|-----------|----------------|----------|
| **Ustaz AI (Classic + Fatwa-RAG)** | `/api/ustaz-ai` | Local e-Fatwa search (`src/lib/fatwa-db.json`, 12 entries) + OpenAI-compatible (`OPENAI_API_KEY`) / Groq (`GROQ_API_KEY`) LLM; depth tiers `ringkas`/`konteks`/`mendalam` | Primary Malaysian Islamic Q&A with structured citation badges & mandatory JAKIM disclaimer |
| **TTS** | `/api/tts` | Server-side text-to-speech synthesis | Iqra audio, Ustaz AI voice playback |
| **ASR** | `/api/asr` | Multipart audio transcription (Groq Whisper / compatible) | Recitation check (`QuranTab`), voice input (`UstazAITab`) |

---

## 4. Data Architecture

### 4.1 Supabase (PostgreSQL with RLS)

9 database tables for cloud persistence:

```sql
-- User Profile
profiles (id, user_id, username, xp, level, streak, last_streak_date, font_size, created_at, updated_at)

-- Bookmarks
bookmarked_verses (id, user_id, surah_id, verse_number, created_at)
bookmarked_surahs (id, user_id, surah_id, created_at)

-- Reading Progress
reading_progress (id, user_id, surah_id, verse_number, surah_name, created_at, updated_at)

-- Tasbih
tasbih_sessions (id, user_id, count, target, total, dhikr_text, created_at, updated_at)

-- Iqra
iqra_progress (id, user_id, book_number, page_number, completed, created_at, updated_at)

-- Chat
chat_messages (id, user_id, role, content, created_at)

-- Gamification
xp_log (id, user_id, amount, source, created_at)

-- Anonymous Users
anonymous_sessions (id, session_id, data, created_at, updated_at)
```

**RLS Policies:**
- Users can only read/write their own data (`user_id = auth.uid()`)
- Anonymous sessions identified by `session_id` cookie
- Service role key used for API routes that need cross-user access

### 4.2 Local Persistence (Zustand persist → localStorage)

All user state is persisted locally for offline-first operation:

```typescript
// Persisted fields (quranpulse-storage key in localStorage)
{
  userName: string,
  xp: number,
  level: number,
  streak: number,
  bookmarkedVerses: BookmarkedVerse[],
  bookmarkedSurahs: BookmarkedSurah[],
  bookmarkedIds: string[],
  lastReadSurah: number | null,
  lastReadVerse: number | null,
  lastReadAyah: number,
  lastReadSurahName: string,
  fontSize: 'small' | 'medium' | 'large',
  tasbihTotal: number,
  tasbihVibration: boolean,
  tasbihSound: boolean,
  tasbihVibrationPattern: 'short' | 'medium' | 'long',
  tasbihSessions: TasbihSession[],
  iqraBook: number,
  iqraPage: number,
  selectedZone: string,
  prayerZone: string,
  hafazanProgress: HafazanVerseProgress[],
}
```

### 4.3 In-Memory Caching (TTL-based Map)

Both `QuranService` and `JakimService` use identical caching patterns:

```typescript
interface CacheEntry<T> {
  data: T
  expiry: number
}

const cache = new Map<string, CacheEntry<unknown>>()

// Cache TTLs
QuranService:   1 hour (3,600,000ms) for all data
JakimService:   1 hour for prayer times, 24h for khutbah, 30 days for calendar
                10 min for fallback prayer times, 5 min for unknown halal status
```

### 4.4 Penyimpanan Data (Kemas Kini v2.1 & `2027-01-02`)

Stack Prisma/SQLite telah dibuang daripada repositori (`prisma/`, `src/lib/db.ts`, deps `prisma`/`@prisma/client`, skrip `db:*`). Aplikasi menggunakan **Supabase** untuk penyegerakan awan (RLS + RPC `add_xp` atomik daripada `supabase/migrations/0021_remediation_v21.sql`, kini dikonsolidasikan ke dalam `supabase/schema.sql`, serta 6 jadual PART2 dalam `supabase/migrations/0023_part2_features.sql`) dan **Zustand + IndexedDB/localStorage** untuk storan tempatan luar talian.

---

## 5. Security Architecture

### 5.1 Supabase Row-Level Security (RLS)

All Supabase tables enforce RLS policies:
- **Authenticated users:** Can only access rows where `user_id` matches their auth ID
- **Anonymous users:** Identified by `session_id` cookie, can only access their own session data
- **Service role:** Used in API routes for administrative operations

### 5.2 Request Proxy, HTTP Security Headers & API Protection

- **Next.js 16 `src/proxy.ts`:**
  - Refreshes Supabase auth sessions via `updateSession(request)` while excluding static assets (`_next/static`, `_next/image`, images).
- **Security & Cache Headers (`next.config.ts`):**
  - Global headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 1; mode=block`, `Permissions-Policy: camera=(), microphone=(self), geolocation=(self)`.
  - Sensitive/dynamic APIs (`/api/asr`, `/api/tts`, `/api/ustaz-ai`, `/api/supabase/*`): `Cache-Control: no-store`.
  - Public read-only reference APIs (`/api/jakim/*`, `/api/quran/*`): Edge CDN `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`.
- **Rate Limiting:** In-memory sliding window rate limits (`src/lib/rate-limit.ts`, `src/lib/api-auth.ts`) protect `/api/ustaz-ai` (e.g., 15 req/min) and voice routes.
- **Server-Only Secrets:** LLM and Supabase service keys (`OPENAI_API_KEY`, `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are read strictly in server Route Handlers — never exposed to client bundles.

### 5.3 JAKIM Disclaimer for AI Responses

All AI-generated religious content includes a mandatory disclaimer:
- Visible at all times in the Ustaz AI chat interface
- Shield icon with text indicating AI-generated content
- Encourages users to consult certified scholars for important rulings
- Cannot be dismissed or hidden by the user

### 5.4 Input Sanitization

- All user text inputs are sanitized before being sent to AI APIs
- Prayer zone codes validated against the 52 known JAKIM zones
- Surah numbers validated (1-114) before API calls
- Search queries limited to reasonable length

---

## 6. Performance Architecture

### 6.1 API Response Caching

```
┌────────────────────────────────────────────────┐
│                Cache Strategy                   │
├──────────────────┬──────────┬──────────────────┤
│ Data Type        │ TTL      │ Fallback         │
├──────────────────┼──────────┼──────────────────┤
│ Surah list       │ 1 hour   │ Local 114 surahs │
│ Surah + ayahs    │ 1 hour   │ Surah info only  │
│ Quran search     │ 1 hour   │ Empty results    │
│ Prayer times     │ 1 hour   │ KL defaults      │
│ Zones list       │ No cache │ Local 52 zones   │
│ Khutbah          │ 24 hours │ Sample entries   │
│ Calendar         │ 30 days  │ Local generation │
│ Halal status     │ 1 hour   │ Unknown status   │
└──────────────────┴──────────┴──────────────────┘
```

### 6.2 Verse Data Caching

- **alquran.cloud** responses cached in-memory with 1-hour TTL
- **Triple-fetch** for surah reading (Arabic + Malay + English) done in parallel
- **Local fallback** data embedded in `quran-service.ts` — 114 surahs always available
- **Audio URLs** constructed client-side (no API call needed): `cdn.islamic.network/quran/audio/128/{reciter}/{number}.mp3`

### 6.3 Audio Streaming from CDN

- Audio is streamed directly from `cdn.islamic.network` — no server proxy
- 128kbps MP3 format for mobile-optimized streaming
- Each ayah is a separate file enabling seek-by-ayah navigation
- 12 reciters available with pre-configured edition IDs

### 6.4 PWA Support

- **Service worker** pattern available (configured in next.config.ts)
- **Offline capability:** All static data (114 surahs, hadiths, tajwid rules) works offline
- **Cache-first strategy:** Previously loaded surahs available without network
- **Manifest:** PWA manifest with QuranPulse branding

---

## 7. Deployment & Testing Architecture

### 7.1 Vercel Production Deployment

```
GitHub (GangNiaga/QuranPulse · main)
  → Vercel auto-deploy (region: sin1 Singapore, vercel.json)
    → Next.js 16.2.11 (Turbopack, native Vercel output)
      → Edge Proxy (src/proxy.ts) + Serverless Route Handlers (/api/*)
        → Live URL: https://quranpulse.gangniaga.my
```

**Adaptive `next.config.ts` Output Modes:**
- **Vercel (`process.env.VERCEL`):** `output: undefined` (native Vercel Next.js adapter).
- **Capacitor Mobile (`bun run build:mobile`):** `output: 'export'` (`out/` static SPA synced via `npx cap sync` for Android/iOS; requires external API base URL for `/api/*`).
- **Docker / Self-Host Default:** `output: 'standalone'` (`bun .next/standalone/server.js`).

### 7.2 GitHub Repository & Verification Suite

- **Active Repository:** `https://github.com/GangNiaga/QuranPulse` (branch `main`, commit `e083dfe`)
- **Automated Unit Tests (`bun test`):** **48 pass** across **9 test files** (`tests/asr-multipart.test.ts`, `tests/media-recorder-utils.test.ts`, `tests/qibla.test.ts`, `tests/rate-limit.test.ts`, `tests/recitation.test.ts`, `tests/srs-engine.test.ts`, `tests/tahlil-data.test.ts`, `tests/verse-poster.test.ts`, `tests/wakaf-fatwa.test.ts`).
- **CI/CD:** Vercel auto-deployment on push to `main`.

### 7.3 Environment Variables Management (Placeholders Only)

```env
# Public app origin (metadataBase & OpenGraph)
NEXT_PUBLIC_APP_URL=https://quranpulse.gangniaga.my

# Server-side LLM / ASR / TTS (configure at least one LLM provider)
OPENAI_API_KEY=                  # OpenAI-compatible API key
OPENAI_BASE_URL=                 # Optional custom OpenAI-compatible base URL
GROQ_API_KEY=                    # Groq API key (LLM & Whisper ASR)
LLM_MODEL=                       # Optional model override

# Optional for cloud sync (app runs local-first without Supabase)
NEXT_PUBLIC_SUPABASE_URL=        # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # Supabase anonymous key
SUPABASE_SERVICE_ROLE_KEY=       # Supabase service role key (server-only)

```

### 7.4 Mini Services

| Service | Port | Description |
|---------|------|-------------|

| `quranpulse` | — | Additional QuranPulse service |

Mini services are independent Bun projects with `bun --hot` for auto-restart.

---

## 8. Data Flow Diagrams

### 8.1 Quran Reading Flow

```
User taps surah in QuranTab
  │
  ├── Check Zustand store for cached surah
  │     └── If cached → Render immediately
  │
  └── Fetch from API
        │
        ├── GET /api/quran/surah?number={id}
        │     │
        │     ├── Check in-memory cache (1h TTL)
        │     │     └── If cached → Return cached data
        │     │
        │     └── Fetch from alquran.cloud
        │           ├── GET /v1/surah/{id}/quran-uthmani   (Arabic)
        │           ├── GET /v1/surah/{id}/ms.basmeih      (Malay)
        │           └── GET /v1/surah/{id}/en.sahih        (English)
        │
        │     Merge translations → Cache → Return JSON
        │
        └── QuranTab renders:
              ├── Surah header (name, ayah count, revelation type)
              ├── Bismillah (if applicable)
              ├── Ayah list (Arabic + Malay + English)
              ├── Audio button per ayah → CDN stream
              └── Bookmark/share buttons
```

### 8.2 Prayer Times Flow

```
User opens IbadahTab / HomeTab
  │
  ├── Read selectedZone from Zustand store
  │     (default: WPKL01 for Kuala Lumpur)
  │
  └── Fetch from API
        │
        ├── GET /api/jakim/solat?zone={zone}
        │     │
        │     ├── Check in-memory cache (1h TTL)
        │     │     └── If cached → Return cached data
        │     │
        │     └── Fetch from waktusolat.app
        │           │
        │           └── GET /solat/{zone}/{year}/{month}/{day}
        │                 │
        │                 ├── Success → Cache & return
        │                 └── Failure → Return KL defaults (cache 10min)
        │
        └── Component renders:
              ├── Current/next prayer highlight
              ├── Countdown timer (updates every 1s)
              ├── Circular progress ring
              └── Zone selector dropdown
```

### 8.3 AI Chat Flow (Classic / Fatwa-RAG)

```
User sends message in UstazAITab (UstazAIChat.tsx)
  │
  └── Mode = 'classic' (local Fatwa-RAG, no agent network polling)
        │
        └── POST /api/ustaz-ai
              ├── Rate limit check (15 req/min)
              ├── Local Fatwa-RAG lookup (src/lib/fatwa-db.json, 12 entries)
              ├── LLM completion (OPENAI_API_KEY or GROQ_API_KEY)
              └── Response with structured citation badges + mandatory JAKIM disclaimer
```

### 8.4 Iqra Learning Flow

```
User opens IqraTab
  │
  ├── Read iqraBook & iqraPage from Zustand store
  │
  ├── Render content based on book number:
  │     ├── Iqra 1: Hijaiyah letters (29 per page)
  │     ├── Iqra 2: Harakat combinations
  │     ├── Iqra 3: Tanwin & Mad rules
  │     ├── Iqra 4: Advanced tajwid
  │     ├── Iqra 5: Waqaf & Ibtida
  │     └── Iqra 6: Complete surah reading
  │
  ├── Practice modes:
  │     ├── Flashcard: Flip cards → +5 XP per navigation
  │     ├── Quiz: 4-option MCQ → +10 XP per correct answer
  │     └── Matching: 6-pair grid → +15 XP on completion
  │
  ├── AI Tutor ("Tanya Cikgu"):
  │     ├── Bottom sheet chat interface
  │     ├── POST /api/ustaz-ai (iqra-teacher persona)
  │     └── Suggestion chips for quick questions
  │
  ├── Hafazan (Juz 30):
  │     ├── 20 short surahs with progress tracking
  │     ├── Spaced repetition: new → learning(4h) → review(1d) → mastered(7d)
  │     ├── Audio playback button
  │     ├── "Semak dengan AI" button
  │     └── +100 XP on surah completion
  │
  └── Progress Dashboard:
        ├── Overall progress across 6 books
        ├── Tajwid mastery (X/14 rules)
        └── Hafazan verse tracking
```

---

## 9. API Reference

### 9.1 Quran API Routes

#### `GET /api/quran/surah`
Fetch the list of all 114 surahs or a specific surah with complete ayahs.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `number` | integer | No | Surah number (1-114). If omitted, returns full list. |
| `edition` | string | No | Quran edition (default: `quran-uthmani`) |

**Response (list):**
```json
{
  "success": true,
  "data": [
    {
      "number": 1,
      "name": "الفاتحة",
      "englishName": "Al-Fatihah",
      "malayName": "Al-Fatihah",
      "numberOfAyahs": 7,
      "revelationType": "Meccan",
      "juz": [1]
    }
  ]
}
```

**Response (specific surah):**
```json
{
  "success": true,
  "data": {
    "surah": { "number": 1, "name": "الفاتحة", ... },
    "ayahs": [
      {
        "number": 1,
        "numberInSurah": 1,
        "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
        "translationMs": "Dengan nama Allah...",
        "translationEn": "In the name of Allah...",
        "audioUrl": "https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3",
        "sajda": false
      }
    ]
  }
}
```

---

#### `GET /api/quran/search`
Search Quran text across Arabic, Malay, and English.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | Yes | Search query |
| `language` | string | No | `ar`, `ms`, or `en` (default: `ms`) |

---

#### `GET /api/quran/juz`
Fetch the list of all 30 juz or a specific juz.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `number` | integer | No | Juz number (1-30). If omitted, returns full list. |

---

#### `GET /api/quran/tafsir`
Get tafsir for a specific ayah.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `surah` | integer | Yes | Surah number (1-114) |
| `ayah` | integer | Yes | Ayah number in surah |

---

### 9.2 JAKIM API Routes

#### `GET /api/jakim/solat`
Fetch JAKIM prayer times for a specific zone and date.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `zone` | string | Yes | JAKIM zone code (e.g., `WPKL01`) |
| `date` | string | No | Date in YYYY-MM-DD format (default: today) |

**Response:**
```json
{
  "success": true,
  "data": {
    "zone": "WPKL01",
    "date": "2026-03-05",
    "hijriDate": "1447-08-04",
    "fajr": "05:48",
    "syuruk": "07:10",
    "dhuhr": "13:18",
    "asr": "16:32",
    "maghrib": "19:22",
    "isha": "20:35"
  }
}
```

---

#### `GET /api/jakim/zones`
List all 52 JAKIM zones grouped by state.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "code": "WPKL01",
      "name": "Kuala Lumpur",
      "nameMs": "Kuala Lumpur",
      "state": "Wilayah Persekutuan",
      "stateMs": "Wilayah Persekutuan"
    }
  ]
}
```

---

#### `GET /api/jakim/khutbah`
Fetch JAKIM Friday/Eid khutbah entries.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "sample-1",
      "title": "Keistimewaan Bulan Ramadan",
      "titleMs": "Keistimewaan Bulan Ramadan",
      "date": "2026-03-05",
      "type": "friday",
      "contentUrl": "https://www.islam.gov.my/khutbah",
      "source": "JAKIM e-Khutbah"
    }
  ]
}
```

---

### 9.3 Ustaz AI Route

#### `POST /api/ustaz-ai`
AI-powered Islamic chatbot endpoint.

**Request:**
```json
{
  "message": "Apakah hukum solat Dhuha?",
  "persona": "ustaz-azhar",
  "history": [
    { "role": "user", "content": "Assalamualaikum" },
    { "role": "assistant", "content": "Waalaikumussalam..." }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "response": "Solat Dhuha adalah sunnat muakkad...",
  "persona": "ustaz-azhar",
  "disclaimer": "Jawapan ini dihasilkan oleh AI..."
}
```

---

### 9.4 ASR & TTS Routes

#### `POST /api/asr`
Speech-to-text transcription.

**Request:** `FormData` with audio file  
**Response:** `{ "success": true, "text": "transcribed text" }`

#### `POST /api/tts`
Text-to-speech synthesis.

**Request:**
```json
{
  "text": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
  "lang": "ar"
}
```

**Response:** Audio stream (MP3)

---

### 9.6 Supabase API Routes

All Supabase routes follow a consistent pattern for syncing local Zustand state to the cloud:

| Route | Method | Description |
|-------|--------|-------------|
| `/api/supabase/profile` | GET/POST | Fetch or update user profile (xp, level, streak, fontSize) |
| `/api/supabase/bookmarks` | GET/POST | Fetch or sync bookmarked verses and surahs |
| `/api/supabase/reading` | GET/POST | Fetch or update reading progress |
| `/api/supabase/xp` | GET/POST | Fetch XP history or log new XP event |
| `/api/supabase/tasbih` | GET/POST | Fetch tasbih history or save new session |
| `/api/supabase/iqra` | GET/POST | Fetch or update Iqra progress |
| `/api/supabase/chat` | GET/POST | Fetch chat history or save new message |

**General pattern:**
```json
// POST request
{
  "user_id": "uuid-or-session-id",
  "data": { /* entity-specific fields */ }
}

// GET response
{
  "success": true,
  "data": { /* entity data */ }
}
```

---

<div align="center">

**QuranPulse Architecture v7.2 (dikemas kini 2027-01-02)** — *Driving the Pulse of Faith in Malaysia* 🇲🇾

</div>

