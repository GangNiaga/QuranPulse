import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

const SAFE_CLOUD_ERROR = 'Penyegerakan awan tidak tersedia. Data anda disimpan secara tempatan pada peranti ini.'

// GET /api/supabase/iqra
export async function GET(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const { data, error } = await supabase
      .from('iqra_progress')
      .select('id, user_id, book_number, page_number, completed, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ progress: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// POST /api/supabase/iqra — Update iqra progress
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
    const { book_number, page_number, completed } = body

    if (!Number.isInteger(book_number) || book_number < 1 || book_number > 6) {
      return NextResponse.json({ error: 'book_number must be an integer between 1 and 6' }, { status: 400 })
    }
    if (!Number.isInteger(page_number) || page_number < 1 || page_number > 50) {
      return NextResponse.json({ error: 'page_number must be an integer between 1 and 50' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('iqra_progress')
      .upsert(
        {
          user_id: user.id,
          book_number,
          page_number,
          completed: completed === true,
        },
        { onConflict: 'user_id,book_number,page_number' }
      )
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: SAFE_CLOUD_ERROR }, { status: 500 })
    }

    return NextResponse.json({ progress: data })
  } catch (error: unknown) {
    logger.error('api:supabase:unhandled', error instanceof Error ? error.message : String(error))
    const message = SAFE_CLOUD_ERROR
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
