import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith('/api/openclaw/') &&
    process.env.NODE_ENV === 'production' &&
    !process.env.OPENCLAW_GATEWAY_URL
  ) {
    return NextResponse.json(
      { error: 'OpenClaw gateway is disabled in production' },
      { status: 404 }
    )
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
