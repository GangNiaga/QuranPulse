# 🔒 QuranPulse API Security Documentation

**Version**: Beta 7  
**Last Updated**: 2 January 2027 *(pembetulan audit & Wave A: `2027-01-02`)*  
**Security Posture**: 🟢 STRONG

## Overview

QuranPulse API implements multiple layers of security to protect user data, prevent abuse, and ensure service availability. This document outlines all security measures implemented.

## Security Features

### 1. Rate Limiting

**Implementation**: Sliding window algorithm with distributed support (Upstash Redis)

**Limits by Route**:
- Quran API: 40-60 requests/minute per IP
- JAKIM API: 30-60 requests/minute per IP  
- Supabase API: 30 requests/minute per IP (authenticated)
- AI Services: 15-20 requests/minute + daily quotas

**Daily Quotas** (resets at midnight MYT):
- Ustaz AI: 50 requests/day
- TTS: 50 requests/day
- ASR: 30 requests/day

**Headers**:
- `X-RateLimit-Remaining`: Requests remaining in window
- `X-RateLimit-Reset`: Unix timestamp when window resets
- `Retry-After`: Seconds until retry recommended (on 429)

### 2. IP Address Validation

**Anti-Spoofing Measures**:
- Uses `request.ip` on Vercel (validated by platform)
- Uses `cf-connecting-ip` on Cloudflare
- Takes LAST IP from `x-forwarded-for` chain (closest proxy)
- Fallback to `x-real-ip` or 'unknown'

**Location**: `src/lib/api-auth.ts` → `extractClientIp()`

### 3. Request Size Limits

**Global Limit**: 1MB per JSON request body

**Enforcement**:
- Early rejection with `413` status via `Content-Length` header check
- **`2027-01-02` update:** `/api/ustaz-ai` (`readBoundedJsonBody()`) enforces a **streaming 1MB byte cap** independent of `Content-Length`, preventing chunked-encoding bypasses
- `/api/asr` enforces **`3 MiB` binary multipart** / **`4.2 MB` base64 JSON** caps (safely under Vercel's 4.5MB limit)

**Applied Routes**: All POST endpoints (19 total API route handlers across `src/app/api/`)

**Error Response**:
```json
{
  "success": false,
  "error": "Request body terlalu besar (maksimum 1MB)"
}
```

### 4. Input Validation

**Type Safety**: All inputs validated before processing

**Examples**:
- Surah number: integer 1-114
- Ayah number: integer ≥ 1
- XP amount: integer 1-100
- Text content: string, max 1024-8000 chars (route-dependent)
- Audio files: max `3 MiB` (multipart) or `4.2 MB` (base64)

**Rejection**: 400 status with descriptive error in BM

### 5. Security Headers

**Applied to All Routes** (via `next.config.ts`):

| Header | Value | Purpose |
|--------|-------|---------|
| `Content-Security-Policy` | `default-src 'self'; ...` | Prevent XSS |
| `X-Frame-Options` | `DENY` | Prevent clickjacking |
| `X-Content-Type-Options` | `nosniff` | Prevent MIME sniffing |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` | Force HTTPS |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Privacy |
| `Permissions-Policy` | `camera=(), microphone=(self), geolocation=(self)` | Feature control |

**API-Specific CSP**: `default-src 'none'; frame-ancestors 'none'`

### 6. Cache Control

**Sensitive Routes** (no caching):
- `/api/asr`
- `/api/tts`
- `/api/ustaz-ai`
- `/api/supabase/*`

**Public Routes** (CDN caching):
- `/api/quran/*` — 1 hour cache
- `/api/jakim/*` — 1 hour cache

**Fallback Data**: Always `no-store` (never cache errors)

### 7. Error Handling

**Principles**:
- Never expose internal stack traces
- Never reveal environment variable names
- Generic 500 errors for unexpected failures
- Descriptive 400 errors for validation failures (in BM)
- Log detailed errors server-side only

**`2027-01-02` Remediation Note:**
- `src/app/api/supabase/xp/route.ts` and `src/app/api/jakim/zones/route.ts` were remediated to sanitize upstream/DB errors via `sanitizeErrorMessage()` + `logger.error()` and return generic BM/EN client messages (no raw `error.message` leakage).
- `src/lib/rate-limit.ts`, `src/lib/supabase/server.ts`, and `src/app/auth/callback/route.ts` use the shared `logger` utility instead of raw `console.*` calls.
- `mini-services/quranpulse/index.ts` enforces strict `path.resolve()` containment inside `DIST_DIR` to prevent path traversal.
- `WakafView.tsx` no longer embeds hardcoded personal bank/TNG fallbacks; support channels are strictly env-driven (`NEXT_PUBLIC_SUPPORT_*`) and default to unconfigured (`Belum dikonfigurasi`).
- `.env.example` uses safe placeholders only (no live project URLs or keys).

**Example**:
```typescript
// ❌ BAD - Leaks internals
catch (error) {
  return NextResponse.json({ error: error.message }, { status: 500 })
}

// ✅ GOOD - Safe
catch (error) {
  logger.error('route:internal', error) // Server-side log only
  return NextResponse.json(
    { error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.' },
    { status: 500 }
  )
}
```

### 8. Authentication & Authorization

**Supabase Routes**: Require valid session cookie
- Uses `getAuthenticatedUser()` helper
- Returns 401 if not authenticated
- RLS (Row Level Security) enforced at database level

**Protected Fields**: `xp`, `level`, `streak` cannot be set by clients
- Only server-managed via `/api/supabase/xp` (atomic `add_xp()` RPC)
- Validated and rejected if present in client requests
- **`2027-01-02` DB Consolidation:** `supabase/schema.sql` now consolidates the hardening from `supabase/migrations/0021_remediation_v21.sql` (column-level `GRANT`, atomic `add_xp()`, `handle_new_user()` `SECURITY DEFINER`), and `supabase/migrations/0023_part2_features.sql` adds 6 RLS-protected tables (`auth.uid() = user_id`) for cloud-sync features.

### 9. Timeout Protection

**Serverless Route Ceiling**: `export const maxDuration = 30` on `/api/ustaz-ai`, `/api/tts`, and `/api/asr`

**External API Calls**:
- Ustaz AI (LLM), TTS, ASR, Upstash Redis REST: bounded with `AbortSignal.timeout()` (`1.5s–3s` for Upstash Redis; upstream AI calls bounded within `maxDuration = 30`)

**On Timeout**: Graceful fallback with cached/local data (`local-fatwa-db` with **11** official HTTPS entries for Ustaz AI when matched)

### 10. Content Policy

**Islamic Media Guidelines**: JAKIM 2024 enforcement

**Check**: `checkIslamicMediaPolicy()` validates all AI requests

**Refusal**: Returns policy-compliant message without processing

## Security Testing

**Test Script**: `scripts/security-test.ts` (live HTTP smoke checks) & `tests/api-security-hardening.test.ts` (unit tests via `bun test`)

**Run Tests**:
```bash
# Unit security hardening tests (no live server required)
bun test tests/api-security-hardening.test.ts

# Live HTTP security smoke suite
TEST_BASE_URL=https://staging.quranpulse.gangniaga.my bun scripts/security-test.ts
# or: npx tsx scripts/security-test.ts
```

**Test Coverage**:
- ✅ Request size limits
- ✅ Rate limit headers
- ✅ Security headers
- ✅ Input validation
- ✅ Error message standards

## Monitoring & Alerts

**Recommended Monitoring**:

1. **Rate Limit Violations**: Alert on >100 429s/hour from single IP
2. **Error Rates**: Alert on >5% 5xx errors
3. **Upstream Failures**: Alert on >10% timeout rate
4. **Quota Exhaustion**: Alert when daily quotas hit early

**Log Aggregation**: Use structured logging (already implemented via `logger`)

## Incident Response

**If Compromise Suspected**:

1. **Immediate**: Rotate all API keys (OpenAI, Groq, Supabase, Upstash)
2. **Investigate**: Review logs for unusual patterns
3. **Patch**: Apply security updates
4. **Notify**: Inform affected users if data breach
5. **Document**: Write post-mortem report

**Contact**: security@quranpulse.gangniaga.my (placeholder)

## Security Checklist (Pre-Deployment)

- [ ] All API keys rotated and stored in environment variables
- [ ] `UPSTASH_REDIS_REST_URL` and `TOKEN` set for distributed rate limiting
- [ ] HTTPS enforced (HSTS header active)
- [ ] CSP headers tested with browser DevTools
- [ ] Rate limits tuned for expected traffic
- [ ] Error messages reviewed (no sensitive data leakage)
- [ ] Input validation tested with fuzzing
- [ ] Security test suite passing
- [ ] Monitoring alerts configured
- [ ] Incident response plan documented

## Known Limitations

1. **In-Memory Rate Limiting**: Without Upstash, rate limits are per-instance only
   - **Mitigation**: Configure Upstash in production

2. **IP-Based Limiting**: Users behind same NAT share rate limits
   - **Mitigation**: Acceptable for public API; add user-based limits if needed

3. **No Idempotency Keys**: Duplicate submissions possible
   - **Mitigation**: Foundation added; full implementation requires Redis

4. **Model Names Hidden**: Production responses omit model info
   - **Note**: Intentional security feature

## Future Enhancements

- [ ] Full idempotency key implementation with Redis
- [ ] User-based rate limiting (authenticated users)
- [ ] Advanced anomaly detection
- [ ] Automated security scanning in CI/CD
- [ ] Bug bounty program
- [ ] Security headers audit (securityheaders.com)
- [ ] Penetration testing (quarterly)

## References

- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [Next.js Security Best Practices](https://nextjs.org/docs/app/building-your-application/security)
- [Supabase Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Upstash Rate Limiting](https://upstash.com/blog/rate-limiting)

## Support

For security issues, email: security@quranpulse.gangniaga.my  
For general questions: support@quranpulse.gangniaga.my

---

**Document Owner**: QuranPulse Security Team  
**Review Cycle**: Quarterly  
**Next Review**: 31 March 2027

