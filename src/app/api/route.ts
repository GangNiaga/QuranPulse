import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function isRealSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return !!(url && key && url !== 'your-supabase-url' && url.startsWith('https://'))
}

export async function GET() {
  const groqConfigured = !!process.env.GROQ_API_KEY
  const openaiConfigured = !!process.env.OPENAI_API_KEY
  const ttsConfigured = !!(process.env.TTS_API_KEY || process.env.OPENAI_API_KEY)
  const llmConfigured = openaiConfigured || groqConfigured
  const supabaseConfigured = isRealSupabaseConfig()
  const openclawGatewayUrlSet = !!process.env.OPENCLAW_GATEWAY_URL

  return NextResponse.json({
    status: 'ok',
    service: 'QuranPulse API',
    timestamp: new Date().toISOString(),
    capabilities: {
      groqConfigured,
      llmConfigured,
      ttsConfigured,
      supabaseConfigured,
      openclawGatewayUrlSet,
    },
  })
}
