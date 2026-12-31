/**
 * Dependency-free AI output sanitization for QuranPulse.
 *
 * Purpose: ensure LLM-generated text returned to the client can never carry
 * HTML injection, executable markdown links, or oversized payloads.
 *
 * Zero external dependencies — no DOMPurify, no rehype-sanitize.
 */

export const MAX_AI_OUTPUT_LENGTH = 4000

/**
 * Strip all HTML tags from a string.
 */
function stripHtmlTags(text: string): string {
  return text.replace(/<[^>]*>/g, '')
}

/**
 * Neutralize <script> blocks to prevent XSS via AI output.
 */
function escapeScriptTags(text: string): string {
  return text
    .replace(
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      '&lt;script&gt;[SKRIP-DIHAPUS]&lt;/script&gt;'
    )
    .replace(/<script\b[^>]*>/gi, '&lt;script&gt;')
    .replace(/<\/script>/gi, '&lt;/script&gt;')
}

/**
 * Remove executable markdown link/image patterns with dangerous URL schemes:
 * javascript:, vbscript:, data:, file:, ms-:, about:.
 *
 * Examples neutralized:
 *   [klik sini](javascript:alert(1))  ->  klik sini
 *   ![gambar](data:text/html,...)     ->  (removed)
 *   javascript:alert(1) (bare)        ->  (removed)
 */
function stripExecutableMarkdown(text: string): string {
  return text
    // [teks](skema:...) and ![alt](skema:...) -> keep teks/alt, drop the link
    .replace(
      /!?\[([^\]]*)\]\((?:javascript|vbscript|data|file|ms-|about):[^)]*\)/gi,
      '$1'
    )
    // Bare dangerous URLs with no surrounding markdown
    .replace(/\b(?:javascript|vbscript|data|file|ms-|about):[^\s<>"')]+/gi, '')
}

/**
 * Sanitize AI-generated output before returning to the client.
 *
 * Steps:
 *   1. Strip HTML tags
 *   2. Escape <script> blocks
 *   3. Remove executable markdown (javascript:/vbscript:/data: links)
 *   4. Collapse whitespace and cap length
 *
 * @param text Raw LLM output
 * @returns Sanitized safe string
 */
export function sanitizeAiOutput(text: string): string {
  if (typeof text !== 'string' || text.length === 0) return ''

  let out = text
  out = stripHtmlTags(out)
  out = escapeScriptTags(out)
  out = stripExecutableMarkdown(out)

  // Collapse whitespace left behind by stripping
  out = out.replace(/\s+/g, ' ').trim()

  if (out.length > MAX_AI_OUTPUT_LENGTH) {
    out = out.slice(0, MAX_AI_OUTPUT_LENGTH).trim() + '…'
  }

  return out
}

/**
 * Sanitize error messages before logging — strip URLs and authorization
 * patterns so connection strings, proxy headers, and internal URLs never
 * leak into server logs.
 *
 * Strips:
 *   - http:// and https:// URLs            -> [URL-DIHAPUS]
 *   - Authorization: Bearer/Basic tokens  -> [DIHAPUS]
 *   - x-forwarded-* proxy headers         -> [DIHAPUS]
 *
 * @param err Error object or arbitrary value
 * @returns Sanitized message safe for logging
 */
export function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)

  return raw
    // Internal / proxy URLs
    .replace(/https?:\/\/[^\s<>"')]+/gi, '[URL-DIHAPUS]')
    // Authorization header values
    .replace(/authorization\s*:\s*[^\s,}]+/gi, 'authorization:[DIHAPUS]')
    .replace(/bearer\s+[^\s,}]+/gi, 'bearer [DIHAPUS]')
    .replace(/basic\s+[^\s,}]+/gi, 'basic [DIHAPUS]')
    // Proxy headers that may carry internal hosts
    .replace(
      /(?:x-forwarded-host|x-forwarded-proto|x-real-ip|x-forwarded-for)\s*:\s*[^\s,}]+/gi,
      '$1:[DIHAPUS]'
    )
}

