import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

const SAFE_CLOUD_ERROR = 'Penyegerakan awan tidak tersedia. Data anda disimpan secara tempatan pada peranti ini.'

const ALLOWED_FONT_SIZES = new Set(['small', 'medium', 'large'])

// GET /api/supabase/profile
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, user_id, username, xp, level, streak, last_streak_date, font_size, created_at, updated_at')
      .eq('user_id', user.id)
      .single()

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ profile: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/supabase/profile — Initialize profile (never accepts client-supplied xp/level/streak)
export async function POST(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  // Reject oversized requests early (1MB limit)
  const contentLength = request.headers.get('content-length')
  if (contentLength && parseInt(contentLength, 10) > 1_000_000) {
    return NextResponse.json(
      { success: false, error: 'Request body terlalu besar (maksimum 1MB)' },
      { status: 413 }
    )
  }

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    if ('xp' in body || 'level' in body || 'streak' in body) {
      return NextResponse.json(
        { error: 'xp, level, and streak are server-managed. Use /api/supabase/xp to earn XP.' },
        { status: 400 }
      )
    }

    const username =
      typeof body.username === 'string' && body.username.trim().length > 0
        ? body.username.trim().slice(0, 60)
        : 'Pengguna'
    const font_size =
      typeof body.font_size === 'string' && ALLOWED_FONT_SIZES.has(body.font_size)
        ? body.font_size
        : 'medium'

    // Insert default row if missing; if already exists, only update non-privileged preference fields
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()

    const query = existing
      ? supabase
          .from('profiles')
          .update({ username, font_size })
          .eq('user_id', user.id)
          .select()
          .single()
      : supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            username,
            font_size,
          })
          .select()
          .single()

    const { data, error } = await query
    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ profile: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// PATCH /api/supabase/profile — Update non-privileged preference fields only (`username`, `font_size`)
export async function PATCH(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    if ('xp' in body || 'level' in body || 'streak' in body) {
      return NextResponse.json(
        { error: 'xp, level, and streak cannot be modified directly. Use /api/supabase/xp.' },
        { status: 400 }
      )
    }

    const updates: Record<string, unknown> = {}

    if ('username' in body) {
      if (typeof body.username !== 'string' || body.username.trim().length === 0 || body.username.length > 60) {
        return NextResponse.json({ error: 'username must be a non-empty string (max 60 chars)' }, { status: 400 })
      }
      updates.username = body.username.trim()
    }

    if ('font_size' in body) {
      if (typeof body.font_size !== 'string' || !ALLOWED_FONT_SIZES.has(body.font_size)) {
        return NextResponse.json({ error: 'font_size must be one of: small, medium, large' }, { status: 400 })
      }
      updates.font_size = body.font_size
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ profile: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
