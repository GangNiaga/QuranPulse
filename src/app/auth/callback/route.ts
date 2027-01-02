import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

/**
 * OAuth / email-confirmation callback — exchanges the authorization `code` for a session.
 *
 * Supabase redirects here after a successful Google sign-in or after the user
 * clicks the signup confirmation link (PKCE):
 *   https://quranpulse.gangniaga.my/auth/callback?code=...&next=/
 *
 * On success the user is redirected to `next` (default `/`).
 * On failure the user is redirected to `/?auth_error=1`.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  // Sanitize `next` — only allow relative paths within this origin
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'

  if (!code) {
    return NextResponse.redirect(`${origin}/?auth_error=missing_code`)
  }

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      // Log the error server-side but don't leak details to the client
      logger.error('[auth/callback] code exchange failed:', error.message)
      return NextResponse.redirect(`${origin}/?auth_error=exchange_failed`)
    }

    return NextResponse.redirect(`${origin}${safeNext}`)
  } catch {
    return NextResponse.redirect(`${origin}/?auth_error=unexpected`)
  }
}