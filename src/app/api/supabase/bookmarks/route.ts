import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

const SAFE_CLOUD_ERROR = 'Penyegerakan awan tidak tersedia. Data anda disimpan secara tempatan pada peranti ini.'

function isValidBookmarkType(value: unknown): value is 'verses' | 'surahs' {
  return value === 'verses' || value === 'surahs'
}

// GET /api/supabase/bookmarks?type=verses|surahs
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const rawType = request.nextUrl.searchParams.get('type') || 'verses'
    if (!isValidBookmarkType(rawType)) {
      return NextResponse.json({ error: 'type must be "verses" or "surahs"' }, { status: 400 })
    }

    const table = rawType === 'surahs' ? 'bookmarked_surahs' : 'bookmarked_verses'
    const columns = rawType === 'surahs' ? 'id, user_id, surah_id, created_at' : 'id, user_id, surah_id, verse_number, created_at'
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq('user_id', user.id)

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ bookmarks: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/supabase/bookmarks — Add bookmark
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
    const { type, surah_id, verse_number } = body

    if (!isValidBookmarkType(type)) {
      return NextResponse.json({ error: 'type must be "verses" or "surahs"' }, { status: 400 })
    }
    if (!Number.isInteger(surah_id) || surah_id < 1 || surah_id > 114) {
      return NextResponse.json({ error: 'surah_id must be an integer between 1 and 114' }, { status: 400 })
    }

    if (type === 'verses') {
      if (!Number.isInteger(verse_number) || verse_number < 1 || verse_number > 286) {
        return NextResponse.json({ error: 'verse_number must be an integer between 1 and 286' }, { status: 400 })
      }
      const { data, error } = await supabase
        .from('bookmarked_verses')
        .insert({ user_id: user.id, surah_id, verse_number })
        .select()
        .single()

      if (error) {
        if (error.code === '23505') {
          return NextResponse.json({ error: 'Sudah di-bookmark' }, { status: 409 })
        }
        return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
      }
      return NextResponse.json({ bookmark: data })
    }

    const { data, error } = await supabase
      .from('bookmarked_surahs')
      .insert({ user_id: user.id, surah_id })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Sudah di-bookmark' }, { status: 409 })
      }
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }
    return NextResponse.json({ bookmark: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// DELETE /api/supabase/bookmarks — Remove bookmark
export async function DELETE(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const body = await request.json()
    const { type, surah_id, verse_number } = body

    if (!isValidBookmarkType(type)) {
      return NextResponse.json({ error: 'type must be "verses" or "surahs"' }, { status: 400 })
    }
    if (!Number.isInteger(surah_id) || surah_id < 1 || surah_id > 114) {
      return NextResponse.json({ error: 'surah_id must be an integer between 1 and 114' }, { status: 400 })
    }

    if (type === 'verses') {
      if (!Number.isInteger(verse_number) || verse_number < 1 || verse_number > 286) {
        return NextResponse.json({ error: 'verse_number must be an integer between 1 and 286' }, { status: 400 })
      }
      const { error } = await supabase
        .from('bookmarked_verses')
        .delete()
        .eq('user_id', user.id)
        .eq('surah_id', surah_id)
        .eq('verse_number', verse_number)

      if (error) {
        return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
      }
    } else {
      const { error } = await supabase
        .from('bookmarked_surahs')
        .delete()
        .eq('user_id', user.id)
        .eq('surah_id', surah_id)

      if (error) {
        return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
