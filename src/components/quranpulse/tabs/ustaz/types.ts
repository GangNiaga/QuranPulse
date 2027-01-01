// ─── Types ───────────────────────────────────────────────────────────────────

export type ChatDepth = 'ringkas' | 'konteks' | 'mendalam'
export type ChatMode = 'classic'

export interface FatwaCitation {
  id: string
  title: string
  authority: string
  year: number
  citation_badge: string
  status: string
  sourceUrl?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  persona?: string
  depth?: ChatDepth
  isVoice?: boolean
  imageUrl?: string
  isSearching?: boolean
  reactions?: string[]
  audioUrl?: string
  citations?: FatwaCitation[]
  matchedReferences?: FatwaCitation[]
  isError?: boolean
  isLocalFallback?: boolean
}

// ─── Constants ───────────────────────────────────────────────────────────────

export const DEPTH_OPTIONS: Array<{ id: ChatDepth; label: string; desc: string }> = [
  { id: 'ringkas', label: 'Ringkas', desc: 'Jawapan padat & terus' },
  { id: 'konteks', label: 'Konteks & Asbab', desc: 'Latar belakang & dalil' },
  { id: 'mendalam', label: 'Mendalam', desc: 'Analisis fiqh & perbandingan' },
]

export const PERSONAS = [
  {
    id: 'ustaz',
    label: 'Ustaz Azhar',
    emoji: '👳🏻‍♂️',
    desc: 'Fiqh & Hukum',
    color: 'var(--qp-gold)',
    specialization: 'Pakar dalam fiqh mazhab Syafie, hukum halal/haram, dan ibadah',
  },
  {
    id: 'ustazah',
    label: 'Ustazah Aishah',
    emoji: '🧕🏻',
    desc: 'Akidah & Akhlak',
    color: '#6a6ab6',
    specialization: 'Pakar dalam akidah, akhlak, pendidikan Islam, dan muamalah',
  },
  {
    id: 'ustaz-zak',
    label: 'Ustaz Zak',
    emoji: '🧢',
    desc: 'Sirah & Sejarah',
    color: '#8a8ac6',
    specialization: 'Pakar dalam sirah Nabi, sejarah peradaban Islam, dan kisah para nabi',
  },
]

export const SUGGESTION_CHIPS = [
  { text: 'Apakah hukum solat berjemaah?', icon: '🕌' },
  { text: 'Bagaimana cara bertaubat?', icon: '🤲' },
  { text: 'Ceritakan kisah Nabi Yusuf', icon: '📖' },
  { text: 'Apakah rukun iman?', icon: '⭐' },
  { text: 'Hukum puasa Ramadhan', icon: '🌙' },
  { text: 'Cara mendidik anak dalam Islam', icon: '👨‍👩‍👧' },
]

export const REACTION_EMOJIS = ['👍', '❤️', '🤲', '✨', '🕌']
