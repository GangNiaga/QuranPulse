import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/supabase/auth'
import { getRateLimitResponse } from '@/lib/api-auth'
import { logger } from '@/lib/logger'
import { sanitizeErrorMessage } from '@/lib/ai-sanitize'

// Kontrak JSON yang dijangka klien: { profile, xpAdded, newLevel, leveledUp }
interface XpResult {
  profile: Record<string, unknown>
  xpAdded: number
  newLevel: number
  leveledUp: boolean
}

function isXpResult(value: unknown): value is XpResult {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    !!candidate.profile &&
    typeof candidate.profile === 'object' &&
    typeof candidate.xpAdded === 'number' &&
    typeof candidate.newLevel === 'number' &&
    typeof candidate.leveledUp === 'boolean'
  )
}

function mapRpcError(message: string): { status: number; error: string } {
  if (message.includes('profile not found') || message.includes('P0002')) {
    return { status: 404, error: 'Profil tidak ditemui' }
  }
  if (message.includes('invalid xp amount') || message.includes('invalid source')) {
    return { status: 400, error: 'Permintaan XP tidak sah' }
  }
  if (message.includes('not authenticated') || message.includes('42501')) {
    return { status: 401, error: 'Pengesahan diperlukan' }
  }
  return { status: 500, error: 'Gagal mengemas kini XP.' }
}

// POST /api/supabase/xp — Add XP atomically and log it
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

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }
    const { amount, source } = body as { amount?: unknown; source?: unknown }

    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > 100) {
      return NextResponse.json(
        { error: 'amount must be an integer between 1 and 100' },
        { status: 400 }
      )
    }

    const trimmedSource = typeof source === 'string' ? source.trim() : ''
    if (trimmedSource.length === 0 || trimmedSource.length > 100) {
      return NextResponse.json(
        { error: 'source must be a non-empty string (max 100 characters)' },
        { status: 400 }
      )
    }

    // Laluan utama: RPC atomik SECURITY DEFINER daripada migrasi 0021_remediation_v21.sql.
    // Fungsi mengunci baris profil, menyemak IF NOT FOUND, menulis xp_log, lalu
    // memulangkan terus kontrak JSON { profile, xpAdded, newLevel, leveledUp }.
    const { data: rpcData, error: rpcError } = await supabase.rpc('add_xp', {
      p_amount: amount,
      p_source: trimmedSource,
    })

    if (!rpcError) {
      if (isXpResult(rpcData)) {
        return NextResponse.json(rpcData)
      }
      return NextResponse.json({ error: 'Invalid XP response from server.' }, { status: 500 })
    }

    // RPC belum dipasang pada DB live (migrasi tertangguh): kekalkan laluan
    // optimistik sedia ada supaya XP tidak terputus, tanpa mendiamkan ralat lain.
    const rpcMissing =
      rpcError.code === '42883' ||
      rpcError.code === 'PGRST202' ||
      rpcError.message.includes('Could not find the function public.add_xp')

    if (!rpcMissing) {
      logger.error('supabase:xp:rpc', sanitizeErrorMessage(rpcError.message))
      const mapped = mapRpcError(rpcError.message)
      return NextResponse.json({ error: mapped.error }, { status: mapped.status })
    }

    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('xp, level')
      .eq('user_id', user.id)
      .single()

    if (fetchError || !profile) {
      if (fetchError) {
        logger.error('supabase:xp:profile-fetch', sanitizeErrorMessage(fetchError.message))
      }
      return NextResponse.json({ error: 'Profil tidak ditemui.' }, { status: 404 })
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
      logger.error('supabase:xp:profile-update', sanitizeErrorMessage(error.message))
      return NextResponse.json({ error: 'Gagal mengemas kini XP.' }, { status: 500 })
    }
    if (!data) {
      return NextResponse.json({ error: 'Konflik kemas kini XP serentak — sila cuba semula.' }, { status: 409 })
    }

    const { error: logError } = await supabase
      .from('xp_log')
      .insert({ user_id: user.id, amount, source: trimmedSource })

    if (logError) {
      logger.error('supabase:xp:log-insert', sanitizeErrorMessage(logError.message))
      return NextResponse.json(
        {
          profile: data,
          xpAdded: amount,
          newLevel,
          leveledUp: newLevel > currentLevel,
          logWarning: 'Log XP gagal disimpan buat sementara waktu.',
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
    logger.error('supabase:xp:unhandled', sanitizeErrorMessage(error))
    return NextResponse.json(
      { error: 'Ralat pelayan dalaman. Sila cuba sebentar lagi.' },
      { status: 500 }
    )
  }
}

