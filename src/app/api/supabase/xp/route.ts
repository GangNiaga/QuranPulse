import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'

// POST /api/supabase/xp — Add XP and log it
export async function POST(request: NextRequest) {
  const rateLimitResponse = getRateLimitResponse(request, 30, 60000)
  if (rateLimitResponse) return rateLimitResponse

  try {
    const { user, error: authError, supabase } = await getAuthenticatedUser(request)
    if (authError || !user || !supabase) {
      return NextResponse.json({ success: false, error: authError!.message }, { status: authError!.status })
    }

    const body = await request.json()
    const { amount, source } = body

    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > 100) {
      return NextResponse.json(
        { error: 'amount must be an integer between 1 and 100' },
        { status: 400 }
      )
    }

    if (typeof source !== 'string' || source.trim().length === 0 || source.length > 100) {
      return NextResponse.json(
        { error: 'source must be a non-empty string (max 100 characters)' },
        { status: 400 }
      )
    }

    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('xp, level')
      .eq('user_id', user.id)
      .single()

    if (fetchError || !profile) {
      return NextResponse.json({ error: fetchError?.message || 'Profile not found' }, { status: 404 })
    }

    const currentXp = profile.xp || 0
    const currentLevel = profile.level || 1
    const newXp = currentXp + amount
    const newLevel = Math.floor(newXp / 500) + 1

    // Optimistic concurrency guard: only update if xp matches the value just read
    const { data, error } = await supabase
      .from('profiles')
      .update({ xp: newXp, level: newLevel })
      .eq('user_id', user.id)
      .eq('xp', currentXp)
      .select()
      .maybeSingle()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    if (!data) {
      return NextResponse.json({ error: 'Concurrent XP update conflict — please retry' }, { status: 409 })
    }

    const { error: logError } = await supabase
      .from('xp_log')
      .insert({ user_id: user.id, amount, source: source.trim() })

    if (logError) {
      return NextResponse.json(
        {
          profile: data,
          xpAdded: amount,
          newLevel,
          leveledUp: newLevel > currentLevel,
          logWarning: logError.message,
        },
        { status: 200 }
      )
    }

    return NextResponse.json({
      profile: data,
      xpAdded: amount,
      newLevel,
      leveledUp: newLevel > currentLevel,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
