# 📚 QuranPulse API Documentation

**Base URL**: `https://quranpulse.gangniaga.my` (production — *dikemas kini 2027-01-02; sebelum ini tercatat `https://api.quranpulse.gangniaga.my`*) or `http://localhost:3001` (development)

**Version**: Beta 7  
**Last Updated**: 2 January 2027 *(kontrak asal 31 Disember 2026 dikekalkan; perubahan Wave A ditambah dengan nota tarikh)*

## Table of Contents

1. [Authentication](#authentication)
2. [Rate Limits](#rate-limits)
3. [Error Handling](#error-handling)
4. [Quran API](#quran-api)
5. [JAKIM API](#jakim-api)
6. [Supabase API](#supabase-api)
7. [AI Services](#ai-services)

---

## Authentication

Most endpoints require authentication via Supabase session cookies. Unauthenticated requests to protected routes return `401 Unauthorized`.

**Public Endpoints** (no auth required):
- `/api/quran/*`
- `/api/jakim/*`
- `/api/` (health check)

**Protected Endpoints** (auth required):
- `/api/supabase/*`

---

## Rate Limits

All endpoints are rate-limited per IP address using a sliding window algorithm.

### Limits by Category

| Category | Requests/Minute | Daily Quota | Auth Required |
|----------|----------------|-------------|---------------|
| Quran API | 40-60 | None | No |
| JAKIM API | 30-60 | None | No |
| Supabase API | 30 | None | Yes |
| Ustaz AI | 15 | 50/day | No |
| TTS | 20 | 50/day | No |
| ASR | 15 | 30/day | No |

### Rate Limit Headers

Every response includes:
- `X-RateLimit-Remaining`: Requests remaining in current window
- `X-RateLimit-Reset`: Unix timestamp when window resets
- `X-RateLimit-Backend`: `upstash` or `memory`

When rate limited (429):
- `Retry-After`: Seconds until retry recommended

### Example: Rate Limit Exceeded

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 45
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1735689600
X-RateLimit-Backend: upstash

{
  "success": false,
  "error": "Terlalu banyak permintaan. Sila cuba sebentar lagi."
}
```

---

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "error": "Descriptive error message in Bahasa Melayu"
}
```

### HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Request completed |
| 400 | Bad Request | Invalid input, missing fields |
| 401 | Unauthorized | Authentication required |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource |
| 413 | Payload Too Large | Request body > 1MB |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected error |
| 502 | Bad Gateway | Upstream service error |
| 503 | Service Unavailable | Service temporarily down |

---

## Quran API

### GET /api/quran/surah

Get list of all surahs or specific surah details.

**Parameters**:
- `number` (optional): Surah number (1-114)
- `edition` (optional): Quran edition (see allowed editions)

**Example**:
```bash
# Get all surahs
curl https://api.quranpulse.gangniaga.my/api/quran/surah

# Get Surah Al-Fatihah
curl https://api.quranpulse.gangniaga.my/api/quran/surah?number=1
```

**Response**:
```json
{
  "success": true,
  "data": {
    "surah": {
      "number": 1,
      "name": "الفاتحة",
      "englishName": "Al-Fatihah",
      "malayName": "Al-Fatihah",
      "numberOfAyahs": 7,
      "revelationType": "Meccan"
    },
    "ayahs": [...]
  },
  "isFallback": false
}
```

**Rate Limit**: 60 requests/minute

---

### GET /api/quran/tafsir

Get tafsir (exegesis) for a specific ayah. *(Dikemas kini `2027-01-02`)*

**Parameters**:
- `surah` (required): Surah number (`1`–`114`)
- `ayah` (required): Ayah number (`≥ 1`)
- `tafsirId` (optional): Positive integer validated strictly against **`TAFSIR_ALLOWLIST_IDS`** (`[926, 14, 169, 15, 90, 94, 925, 168]`). Invalid or denylisted IDs return HTTP **`400`** with `allowedTafsirIds`.

**Upstream & Fallback Behaviour**:
- When `QF_CLIENT_ID` and `QF_CLIENT_SECRET` are configured (plus optional `QF_OAUTH_TOKEN_URL`), the route obtains a cached OAuth2 `client_credentials` token and queries **Quran Foundation Content API v4** (`https://apis.quran.foundation/content/api/v4/tafsirs/{tafsirId}/by_ayah/{surah}:{ayah}`).
- Otherwise (or if QF v4 fails), it falls back cleanly to `ar.muyassar` (`api.alquran.cloud`), returning HTTP `200` on success or `503` (`Cache-Control: no-store`) when upstream is unreachable.
- **Honest Malay Tafsir Flag**: Every response includes `noMalayTafsirInUpstream: true`, `languageNoteMs` (stating public upstream APIs currently provide no Malay tafsir), and `attribution: QF_ATTRIBUTION_TEXT`.

**Example**:
```bash
curl "https://quranpulse.gangniaga.my/api/quran/tafsir?surah=1&ayah=1&tafsirId=926"
```

**Rate Limit**: 40 requests/minute

---

### GET /api/quran/search

Search for Quranic text.

**Parameters**:
- `q` (required): Search query (max 200 chars)
- `language` (optional): `ar`, `ms`, or `en` (default: `ar`)

**Example**:
```bash
curl "https://api.quranpulse.gangniaga.my/api/quran/search?q=bismillah&language=ms"
```

**Rate Limit**: 40 requests/minute

---

### GET /api/quran/juz

Get list of all 30 unique juz or a specific juz details. *(Dikemas kini `2027-01-02`)*

**Parameters**:
- `number` (optional): Juz number (`1`–`30`; non-numeric or out-of-bounds returns HTTP `400`)

**Behaviour**:
- Deduplicates upstream `juz_number` entries via `dedupJuzs()` (guarding against the known Quran.com `v4/juzs` bug that returns 60 duplicate entries instead of 30), returns `totalJuz` (`30`), and includes `attribution: QF_ATTRIBUTION_TEXT`.

**Example**:
```bash
curl https://quranpulse.gangniaga.my/api/quran/juz?number=1
```

**Rate Limit**: 60 requests/minute

---

## JAKIM API

### GET /api/jakim/zones

Get list of prayer time zones in Malaysia (**69 live active zones** verified `2027-01-02`, including `SGR01–SGR09`, `SWK01–SWK12`, `PHG07`).

**Parameters**:
- `refresh` (optional): Set to `1` to force refresh (rate limited to 5/min)

**Error Safety (`2027-01-02`)**: Unhandled internal errors return a generic Bahasa Melayu message (`500`) without exposing raw `error.message`; details are logged internally via `logger.error` + `sanitizeErrorMessage`.

**Example**:
```bash
curl https://quranpulse.gangniaga.my/api/jakim/zones
```

**Rate Limit**: 60 requests/minute

---

### GET /api/jakim/solat

Get prayer times for a specific zone. *(Dikemas kini `2027-01-02`)*

**Parameters**:
- `zone` (required): Valid JAKIM zone code (e.g., `WLY01`, `SGR09`, `SWK12`). Deprecated `NO_RECORD` zones **`KTN03`** and **`PNG02`** return HTTP **`400`** with `deprecatedZone: true` and `suggestedZones` (`["KTN01", "KTN02"]` / `["PNG01"]`).
- `date` (optional): Date in `YYYY-MM-DD` format
- `period` (optional): `day`, `today` (default), `week`, `month`, or `year`. Bulk periods (`week`/`month`/`year`) fetch directly from official `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat` (`period=year` uses `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`).

**Bearing Stripping & Disclaimers (`2027-01-02`)**:
- The route explicitly **strips the broken upstream `bearing` field** (`KDH05=219`, empty strings, generic `292° 0′ 0″`) from all responses and includes `qiblaNoteMs` directing clients to spherical trigonometry.
- Includes `hijriDisclaimer: MALAYSIA_HIJRI_DISCLAIMER` on responses.

**Example**:
```bash
curl "https://quranpulse.gangniaga.my/api/jakim/solat?zone=WLY01&period=year"
```

**Response (`period=today`)**:
```json
{
  "success": true,
  "data": {
    "fajr": "06:05:00",
    "syuruk": "07:18:00",
    "dhuha": "07:43:00",
    "dhuhr": "13:20:00",
    "asr": "16:43:00",
    "maghrib": "19:17:00",
    "isha": "20:32:00"
  },
  "source": "jakim-api",
  "isFallback": false,
  "unavailable": false,
  "hijriDisclaimer": "...",
  "qiblaNoteMs": "..."
}
```

**Rate Limit**: 60 requests/minute

---

### GET /api/jakim/halal

Check halal certification status.

**Parameters**:
- `code` (required): Halal certification code

**Example**:
```bash
curl "https://api.quranpulse.gangniaga.my/api/jakim/halal?code=MY01-2301-0101"
```

**Rate Limit**: 30 requests/minute

---

### GET /api/jakim/khutbah

Get khutbah (sermon) content.

**Parameters**:
- `date` (optional): Date in YYYY-MM-DD format

**Example**:
```bash
curl "https://api.quranpulse.gangniaga.my/api/jakim/khutbah?date=2026-12-31"
```

**Rate Limit**: 30 requests/minute

---

## Supabase API

**All endpoints require authentication** via Supabase session cookie.

### GET /api/supabase/profile

Get user profile.

**Example**:
```bash
curl https://api.quranpulse.gangniaga.my/api/supabase/profile \
  -H "Cookie: sb-access-token=..."
```

**Response**:
```json
{
  "profile": {
    "id": "uuid",
    "user_id": "uuid",
    "username": "Pengguna",
    "font_size": "medium",
    "xp": 1500,
    "level": 4,
    "streak": 7
  }
}
```

---

### POST /api/supabase/profile

Create or update user profile.

**Body**:
```json
{
  "username": "Ahmad",
  "font_size": "large"
}
```

**Note**: `xp`, `level`, and `streak` cannot be set by clients.

**Rate Limit**: 30 requests/minute

---

### POST /api/supabase/xp

Add XP to user profile.

**Body**:
```json
{
  "amount": 50,
  "source": "reading_completion"
}
```

**Validation**:
- `amount`: Integer 1-100
- `source`: String 1-100 chars

**Response**:
```json
{
  "profile": {...},
  "xpAdded": 50,
  "newLevel": 4,
  "leveledUp": true
}
```

**Error Safety (`2027-01-02`)**: Raw Supabase `error.message` / `logError.message` strings are **never** returned to clients; safe Bahasa Melayu error messages (e.g., `Gagal mengemas kini XP.`, `logWarning`, `409` on concurrent update conflict, generic `500`) are returned while sanitized errors are logged internally via `logger.error` + `sanitizeErrorMessage`.

**Rate Limit**: 30 requests/minute

---

### GET /api/supabase/tasbih

Get latest tasbih session.

**Example**:
```bash
curl https://api.quranpulse.gangniaga.my/api/supabase/tasbih
```

---

### POST /api/supabase/tasbih

Save tasbih session.

**Body**:
```json
{
  "count": 33,
  "target": 100,
  "total": 1500,
  "dhikr_text": "Subhanallah"
}
```

**Validation**:
- `count`: Integer 0-100000
- `target`: Integer 1-10000
- `total`: Integer 0-10000000
- `dhikr_text`: String 1-200 chars

**Rate Limit**: 30 requests/minute

---

### GET /api/supabase/reading

Get reading progress.

**Example**:
```bash
curl https://api.quranpulse.gangniaga.my/api/supabase/reading
```

---

### POST /api/supabase/reading

Save reading progress.

**Body**:
```json
{
  "surah_id": 1,
  "verse_number": 7,
  "surah_name": "Al-Fatihah"
}
```

**Validation**:
- `surah_id`: Integer 1-114
- `verse_number`: Integer 1-286
- `surah_name`: String 1-80 chars

**Rate Limit**: 30 requests/minute

---

### GET /api/supabase/chat

Get chat history.

**Parameters**:
- `limit` (optional): Number of messages (1-200, default: 50)

**Example**:
```bash
curl "https://api.quranpulse.gangniaga.my/api/supabase/chat?limit=100"
```

---

### POST /api/supabase/chat

Save chat message.

**Body**:
```json
{
  "role": "user",
  "content": "Assalamualaikum"
}
```

**Validation**:
- `role`: `user` or `assistant`
- `content`: String 1-8000 chars

**Rate Limit**: 30 requests/minute

---

### DELETE /api/supabase/chat

Clear all chat history.

**Example**:
```bash
curl -X DELETE https://api.quranpulse.gangniaga.my/api/supabase/chat
```

---

### GET /api/supabase/bookmarks

Get bookmarks.

**Parameters**:
- `type` (optional): `verses` or `surahs` (default: `verses`)

**Example**:
```bash
curl "https://api.quranpulse.gangniaga.my/api/supabase/bookmarks?type=surahs"
```

---

### POST /api/supabase/bookmarks

Add bookmark.

**Body**:
```json
{
  "type": "verses",
  "surah_id": 1,
  "verse_number": 5
}
```

**Validation**:
- `type`: `verses` or `surahs`
- `surah_id`: Integer 1-114
- `verse_number`: Integer 1-286 (required if type=verses)

**Rate Limit**: 30 requests/minute

---

### DELETE /api/supabase/bookmarks

Remove bookmark.

**Body**: Same as POST

---

### GET /api/supabase/iqra

Get Iqra reading progress.

**Example**:
```bash
curl https://api.quranpulse.gangniaga.my/api/supabase/iqra
```

---

### POST /api/supabase/iqra

Update Iqra progress.

**Body**:
```json
{
  "book_number": 1,
  "page_number": 15,
  "completed": true
}
```

**Validation**:
- `book_number`: Integer 1-6
- `page_number`: Integer 1-50
- `completed`: Boolean

**Rate Limit**: 30 requests/minute

---

## AI Services

### POST /api/ustaz-ai

Get AI-powered Islamic guidance. *(Dikemas kini `2027-01-02`)*

**Body**:
```json
{
  "message": "Apa hukum puasa sunnah?",
  "persona": "ustaz",
  "depth": "konteks",
  "history": [
    {"role": "user", "content": "..."},
    {"role": "assistant", "content": "..."}
  ],
  "enableFatwaDB": true
}
```

**Validation & Hardening (`2027-01-02`)**:
- **Bounded 1 MB Stream Reader**: Reads the raw request stream with a hard `1,000,000`-byte cap independent of the `Content-Length` header (chunked bodies > 1 MB return HTTP **`413`**).
- **Split Provider Model Env Vars**: Uses `OPENAI_MODEL` (fallback `LLM_MODEL`, default `gpt-4o-mini`) for OpenAI-compatible endpoints and `GROQ_MODEL` (fallback `LLM_MODEL`, default `openai/gpt-oss-120b`) for Groq.
- **Offline / Unconfigured Fallback**: When no LLM key is configured (`llmConfig === null`) and `matchedFatwas.length > 0`, returns HTTP **`200`** with `provider: "local-fatwa-db"` and `isFallback: true`. Returns HTTP **`503`** with official Malaysia portals when no fatwa matches.
- **Compliance & Disclaimer**: Every response attaches `disclaimer: MALAYSIA_AI_DISCLAIMER`. System prompt enforces ASWJ (`Al-Asya'irah`/`Al-Maturidiyah`), `Mazhab Al-Syafi'i`, `Imam Al-Ghazali`/`Imam Al-Junaid`, MKI Kali Ke-74/Ke-24, JAKIM 2024 guardrails, and forbids fabricated fatwa numbers.
- `message`: String 1-4000 chars (required)
- `persona`: `ustaz`, `ustazah`, or `ustaz-zak` (default: `ustaz`)
- `depth`: `ringkas`, `konteks`, or `mendalam` (default: `konteks`)
- `history`: Array of max 8 messages
- `enableFatwaDB`: Boolean (default: true)

**Response**:
```json
{
  "success": true,
  "response": "Jawapan AI...",
  "persona": "ustaz",
  "depth": "konteks",
  "provider": "groq",
  "disclaimer": "Penjelasan ini ialah ringkasan rujukan umum...",
  "citations": [...],
  "fatwaReferences": [...],
  "isFallback": false
}
```

**Rate Limit**: 15 requests/minute + 50/day

**Timeout**: 15 seconds (`maxDuration = 30`)

---

### POST /api/tts

Convert text to speech.

**Body**:
```json
{
  "text": "Selamat datang ke QuranPulse",
  "voice": "alloy",
  "speed": 1.0
}
```

**Validation**:
- `text`: String 1-1024 chars (required)
- `voice`: String 1-40 chars (optional)
- `speed`: Number 0.5-2.0 (optional, clamped)

**Response**: MP3 audio binary

**Rate Limit**: 20 requests/minute + 50/day

**Timeout**: 20 seconds

---

### POST /api/asr

Transcribe audio to text.

**Content-Type**: `multipart/form-data` or `application/json`

**Multipart Form Data**:
- `file` or `audio`: Audio file (max 3.5MB)
- `expectedText` (optional): Expected text for comparison
- `language` (optional): Language code (e.g., `ar`, `ms`)

**JSON Body**:
```json
{
  "audioBase64": "base64_encoded_audio",
  "expectedText": "optional expected text",
  "language": "ar"
}
```

**Response**:
```json
{
  "success": true,
  "transcribedText": "Teks transkripsi...",
  "expectedText": "Teks dijangka...",
  "overallScore": 85,
  "wordEvaluations": [...],
  "model": "whisper-large-v3-turbo",
  "scoringNote": "..."
}
```

**Note (`2027-01-02`)**: Fixed regex typo in `detectTajweedRules()` from `/[ءهعحغkh]/` to `/[ءهعحغخ]/` so Makhraj Al-Halq detection no longer matches Latin `k`/`h`.

**Rate Limit**: 15 requests/minute + 30/day

**Timeout**: 30 seconds

---

## Health Check

### GET /api/

Check API status.

**Example**:
```bash
curl https://api.quranpulse.gangniaga.my/api/
```

**Response**:
```json
{
  "status": "ok",
  "service": "QuranPulse API",
  "timestamp": "2026-12-31T12:00:00.000Z"
}
```

---

## Best Practices

1. **Always check `success` field** before using data
2. **Handle 429 gracefully** — respect `Retry-After` header
3. **Use HTTPS in production** — never send requests over HTTP
4. **Cache public data** — respect `Cache-Control` headers
5. **Validate responses** — don't trust client-side validation alone
6. **Monitor rate limits** — implement exponential backoff
7. **Report bugs** — include request/response details (redact sensitive data)

---

## Support

For API questions: api@quranpulse.gangniaga.my  
For security issues: security@quranpulse.gangniaga.my  
For general support: support@quranpulse.gangniaga.my

---

**Document Version**: 1.1  
**Last Updated**: 2 January 2027
