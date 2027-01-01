import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

const SAFE_CLOUD_ERROR = 'Penyegerakan awan tidak tersedia. Data anda disimpan secara tempatan pada peranti ini.'

// GET /api/supabase/tasbih
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const { data, error } = await supabase
      .from('tasbih_sessions')
      .select('id, user_id, count, target, total, dhikr_text, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ session: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/supabase/tasbih — Save tasbih state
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
    const { count, target, total, dhikr_text } = body

    if (!Number.isInteger(count) || count < 0 || count > 100000) {
      return NextResponse.json({ error: 'count must be an integer between 0 and 100000' }, { status: 400 })
    }
    if (!Number.isInteger(target) || target < 1 || target > 10000) {
      return NextResponse.json({ error: 'target must be an integer between 1 and 10000' }, { status: 400 })
    }
    if (!Number.isInteger(total) || total < 0 || total > 10000000) {
      return NextResponse.json({ error: 'total must be an integer between 0 and 10000000' }, { status: 400 })
    }
    if (typeof dhikr_text !== 'string' || dhikr_text.trim().length === 0 || dhikr_text.length > 200) {
      return NextResponse.json({ error: 'dhikr_text must be a non-empty string (max 200 chars)' }, { status: 400 })
    }

    const safeDhikr = dhikr_text.trim()

    const { data: existing } = await supabase
      .from('tasbih_sessions')
      .select('id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (existing) {
      const { data, error } = await supabase
        .from('tasbih_sessions')
        .update({ count, target, total, dhikr_text: safeDhikr })
        .eq('id', existing.id)
        .select()
        .single()

      if (error) {
        return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
      }
      return NextResponse.json({ session: data })
    }

    const { data, error } = await supabase
      .from('tasbih_sessions')
      .insert({ user_id: user.id, count, target, total, dhikr_text: safeDhikr })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }
    return NextResponse.json({ session: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
