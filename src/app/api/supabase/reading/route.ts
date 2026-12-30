import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

// GET /api/supabase/reading
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const { data, error } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error && error.code !== 'PGRST116') {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ progress: data || null })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/supabase/reading — Save reading progress
export async function POST(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const body = await request.json()
    const { surah_id, verse_number, surah_name } = body

    if (!Number.isInteger(surah_id) || surah_id < 1 || surah_id > 114) {
      return NextResponse.json({ error: 'surah_id must be an integer between 1 and 114' }, { status: 400 })
    }
    if (!Number.isInteger(verse_number) || verse_number < 1 || verse_number > 286) {
      return NextResponse.json({ error: 'verse_number must be an integer between 1 and 286' }, { status: 400 })
    }
    if (typeof surah_name !== 'string' || surah_name.trim().length === 0 || surah_name.length > 80) {
      return NextResponse.json({ error: 'surah_name must be a non-empty string (max 80 chars)' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('reading_progress')
      .upsert(
        {
          user_id: user.id,
          surah_id,
          verse_number,
          surah_name: surah_name.trim(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ progress: data })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
