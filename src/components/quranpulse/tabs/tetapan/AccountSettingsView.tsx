'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { toast } from '@/hooks/use-toast'

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
  color: 'var(--qp-text, #f4f4f5)',
} as const

const SUB_SURFACE_STYLE = {
  background: 'var(--qp-bg-medium, #111114)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

const LOCAL_ONLY_MESSAGE =
  'Penyegerakan awan tidak diaktifkan. Data anda disimpan secara tempatan pada peranti ini.'

function mapAuthError(message: string, code?: string): string {
  const m = (message || '').toLowerCase()
  const c = (code || '').toLowerCase()
  if (c === 'invalid_credentials' || m.includes('invalid login credentials')) {
    return 'E-mel atau kata laluan tidak sah.'
  }
  if (c === 'email_not_confirmed' || m.includes('email not confirmed')) {
    return 'E-mel belum disahkan. Sila semak peti e-mel anda untuk pautan pengesahan.'
  }
  if (
    c === 'user_already_exists' ||
    m.includes('already registered') ||
    m.includes('already been registered')
  ) {
    return 'E-mel ini sudah berdaftar. Sila log masuk.'
  }
  if (c === 'weak_password' || m.includes('password should be at least')) {
    return 'Kata laluan terlalu lemah (minimum 6 aksara).'
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Terlalu banyak cubaan. Sila tunggu sebentar sebelum cuba lagi.'
  }
  if (m.includes('invalid email') || m.includes('unable to validate email')) {
    return 'Format e-mel tidak sah.'
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'Tiada sambungan internet. Cuba lagi kemudian.'
  }
  return 'Permintaan akaun tidak berjaya. Sila cuba lagi.'
}

export function AccountSettingsView() {
  const configured = typeof window !== 'undefined' && isSupabaseConfigured()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [checkingSession, setCheckingSession] = useState(configured)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!configured) return
    let cancelled = false
    const supabase = createClient()

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (cancelled) return
        setUserEmail(data.user?.email ?? null)
        setCheckingSession(false)
      })
      .catch(() => {
        if (!cancelled) setCheckingSession(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null)
      setCheckingSession(false)
    })

    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [configured])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (submitting) return
      setError(null)
      setNotice(null)

      const cleanEmail = email.trim().toLowerCase()
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Sila masukkan alamat e-mel yang sah.')
        return
      }
      if (password.length < 6) {
        setError('Kata laluan mesti sekurang-kurangnya 6 aksara.')
        return
      }

      setSubmitting(true)
      try {
        const supabase = createClient()
        if (mode === 'login') {
          const { data, error: authError } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          })
          if (authError) {
            setError(mapAuthError(authError.message, authError.code))
            return
          }
          setUserEmail(data.user?.email ?? cleanEmail)
          setPassword('')
          toast({
            title: 'Log masuk berjaya',
            description: 'Penyegerakan akaun diaktifkan untuk data pilihan.',
          })
        } else {
          const username = cleanEmail.split('@')[0]?.slice(0, 60) || 'Pengguna'
          const { data, error: authError } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              emailRedirectTo:
                typeof window !== 'undefined'
                  ? `${window.location.origin}/auth/callback`
                  : undefined,
              data: { username },
            },
          })
          if (authError) {
            setError(mapAuthError(authError.message, authError.code))
            return
          }
          if (data.session) {
            setUserEmail(data.user?.email ?? cleanEmail)
            setPassword('')
            toast({ title: 'Akaun dicipta', description: 'Anda kini log masuk.' })
          } else {
            setPassword('')
            setMode('login')
            setNotice(
              'Pendaftaran berjaya. Sila semak peti e-mel anda dan klik pautan pengesahan sebelum log masuk.'
            )
          }
        }
      } catch (err) {
        setError(mapAuthError(err instanceof Error ? err.message : ''))
      } finally {
        setSubmitting(false)
      }
    },
    [email, password, mode, submitting]
  )

  const handleLogout = useCallback(async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.signOut()
      if (authError) {
        setError(mapAuthError(authError.message, authError.code))
        return
      }
      setUserEmail(null)
      setNotice('Anda telah log keluar. Data tempatan kekal di peranti ini.')
      toast({ title: 'Log keluar berjaya', description: 'Data tempatan anda masih selamat.' })
    } catch {
      setError('Log keluar tidak berjaya. Sila cuba lagi.')
    } finally {
      setSubmitting(false)
    }
  }, [submitting])

  const handleGoogleLogin = useCallback(async () => {
    if (googleLoading || submitting) return
    setGoogleLoading(true)
    setError(null)
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}/auth/callback`
              : undefined,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (authError) {
        setError(mapAuthError(authError.message, authError.code))
        setGoogleLoading(false)
      }
      // On success the browser redirects to Google — no need to reset loading
    } catch {
      setError('Log masuk Google tidak berjaya. Sila cuba lagi.')
      setGoogleLoading(false)
    }
  }, [googleLoading, submitting])

  if (!configured) {
    return (
      <section
        aria-label="Akaun dan Penyegerakan Awan"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <div className="flex items-center gap-2">
          <CloudOff className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <h3 className="text-sm font-bold">Akaun &amp; Penyegerakan Awan</h3>
        </div>
        <div className="rounded-xl border p-3" style={SUB_SURFACE_STYLE}>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {LOCAL_ONLY_MESSAGE}
          </p>
        </div>
      </section>
    )
  }

  if (checkingSession) {
    return (
      <section
        aria-label="Akaun dan Penyegerakan Awan"
        className="glass-v7 rounded-2xl border p-4"
        style={CARD_STYLE}
      >
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          <Loader2 className="h-4 w-4 animate-spin" />
          Menyemak status akaun...
        </div>
      </section>
    )
  }

  if (userEmail) {
    return (
      <section
        aria-label="Akaun dan Penyegerakan Awan"
        className="glass-v7 rounded-2xl border p-4 space-y-3"
        style={CARD_STYLE}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Cloud className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <h3 className="text-sm font-bold truncate">Akaun &amp; Penyegerakan Awan</h3>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-500">
            Log masuk
          </span>
        </div>

        <div className="rounded-xl border p-3 space-y-2" style={SUB_SURFACE_STYLE}>
          <div className="flex items-center gap-2 text-xs">
            <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <span className="truncate font-semibold">{userEmail}</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Akaun aktif. Data pilihan seperti profil, penanda buku, bacaan terakhir, tasbih, Iqra,
            XP dan sejarah perbualan Ustaz AI disegerakkan ke akaun anda. Data tempatan kekal di
            peranti ini.
          </p>
        </div>

        <div
          className="flex items-start gap-2 rounded-xl border p-3"
          style={{
            background: 'color-mix(in srgb, #10b981 10%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #10b981 35%, transparent)',
          }}
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Semua data dilindungi peraturan Row Level Security (RLS) Supabase — hanya akaun anda
            boleh membaca dan menulis data anda sendiri.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border p-3"
            style={{
              background: 'color-mix(in srgb, #ef4444 12%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, #ef4444 40%, transparent)',
            }}
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
            <p className="text-xs leading-relaxed">{error}</p>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border p-3"
            style={{
              background: 'color-mix(in srgb, #10b981 10%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, #10b981 35%, transparent)',
            }}
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <p className="text-xs leading-relaxed">{notice}</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={submitting}
          className="qp-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold cursor-pointer disabled:opacity-60"
          style={{
            background: 'color-mix(in srgb, #ef4444 10%, transparent)',
            borderColor: 'color-mix(in srgb, #ef4444 35%, transparent)',
            color: '#f87171',
          }}
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          {submitting ? 'Sedang log keluar...' : 'Log Keluar'}
        </button>
      </section>
    )
  }

  return (
    <section
      aria-label="Akaun dan Penyegerakan Awan"
      className="glass-v7 rounded-2xl border p-4 space-y-4"
      style={CARD_STYLE}
    >
      <div className="flex items-center gap-2">
        <Cloud className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <h3 className="text-sm font-bold">Akaun &amp; Penyegerakan Awan</h3>
      </div>

      <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
        Akaun pilihan. Tanpa akaun, semua data tetap disimpan secara tempatan di peranti ini.
        Log masuk untuk menyandarkan data pilihan ke awan supaya boleh diakses di peranti lain.
      </p>

      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Mod akaun">
        {(
          [
            { id: 'login' as const, label: 'Log Masuk', icon: <LogIn className="h-3.5 w-3.5" /> },
            { id: 'signup' as const, label: 'Daftar Baharu', icon: <UserPlus className="h-3.5 w-3.5" /> },
          ]
        ).map((tab) => {
          const active = mode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(tab.id)
                setError(null)
                setNotice(null)
              }}
              className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
              style={{
                background: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                  : 'var(--qp-bg-medium, #111114)',
                borderColor: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                color: active
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border p-3"
          style={{
            background: 'color-mix(in srgb, #10b981 10%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #10b981 35%, transparent)',
          }}
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <p className="text-xs leading-relaxed">{notice}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="account-email"
            className="block text-xs font-semibold"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            E-mel
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            />
            <input
              id="account-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@contoh.com"
              disabled={submitting}
              className="min-h-[44px] w-full rounded-xl border pl-9 pr-3 text-sm outline-none"
              style={{
                background: 'var(--qp-bg-medium, #111114)',
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.1))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="account-password"
            className="block text-xs font-semibold"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            Kata Laluan
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            />
            <input
              id="account-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Kata laluan anda' : 'Minimum 6 aksara'}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-xl border pl-9 pr-3 text-sm outline-none"
              style={{
                background: 'var(--qp-bg-medium, #111114)',
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.1))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            />
          </div>
          {mode === 'signup' && (
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              E-mel pengesahan akan dihantar. Sila sahkan e-mel sebelum log masuk.
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border p-3"
            style={{
              background: 'color-mix(in srgb, #ef4444 12%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, #ef4444 40%, transparent)',
            }}
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
            <p className="text-xs leading-relaxed">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="qp-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-black cursor-pointer disabled:opacity-60"
          style={{ background: 'var(--qp-gold, #d4af37)' }}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === 'login' ? (
            <LogIn className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {submitting
            ? mode === 'login'
              ? 'Sedang log masuk...'
              : 'Sedang mendaftar...'
            : mode === 'login'
              ? 'Log Masuk'
              : 'Daftar Akaun'}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1" style={{ background: 'var(--qp-border, rgba(255,255,255,0.08))' }} />
        <span className="text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          atau
        </span>
        <div className="h-px flex-1" style={{ background: 'var(--qp-border, rgba(255,255,255,0.08))' }} />
      </div>

      {/* Google Sign-In */}
      <button
        type="button"
        onClick={() => void handleGoogleLogin()}
        disabled={googleLoading || submitting}
        aria-label="Log masuk dengan akaun Google"
        className="qp-press flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border px-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
        style={{
          background: 'var(--qp-bg-medium, #111114)',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.1))',
          color: 'var(--qp-text, #f4f4f5)',
        }}
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
        )}
        {googleLoading ? 'Menyambung ke Google...' : 'Log masuk dengan Google'}
      </button>

      <div className="rounded-xl border p-3 space-y-1" style={SUB_SURFACE_STYLE}>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          Privasi &amp; Kawalan Data
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Data lokal tidak dipadam semasa log masuk atau log keluar. Penyegerakan hanya merangkumi
          data pilihan dan dilindungi RLS Supabase. Aplikasi ini 0 iklan dan 0 penjejakan.
        </p>
      </div>
    </section>
  )
}
