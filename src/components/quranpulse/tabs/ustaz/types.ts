import {
  Globe, Image as ImageIcon, Palette, Volume2, Clock, BookOpen, Search,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

export type ChatDepth = 'ringkas' | 'konteks' | 'mendalam'

export interface FatwaCitation {
  id: string
  title: string
  authority: string
  year: number
  citation_badge: string
  status: string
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

export type ChatMode = 'classic' | 'openclaw'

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
    color: '#d4af37',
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

export const OPENCLAW_TOOLS = [
  { id: 'web-search', name: 'Web Search', icon: Globe, desc: 'Search the web for Islamic knowledge', ocTool: 'web_search' },
  { id: 'image-gen', name: 'Islamic Art', icon: ImageIcon, desc: 'Generate Islamic calligraphy & art', ocTool: 'image_generate' },
  { id: 'video-gen', name: 'Video Gen', icon: Palette, desc: 'Generate Islamic video content', ocTool: 'video_generate' },
  { id: 'music-gen', name: 'Nasheed Gen', icon: Volume2, desc: 'Generate nasheed/vocal music', ocTool: 'music_generate' },
  { id: 'cron', name: 'Prayer Reminders', icon: Clock, desc: 'Scheduled prayer notifications', ocTool: 'cron' },
  { id: 'quran-search', name: 'Quran Search', icon: BookOpen, desc: 'Search Quranic verses', ocTool: 'web_fetch' },
  { id: 'pdf-tool', name: 'PDF Tool', icon: Search, desc: 'Read & analyze PDF documents', ocTool: 'pdf' },
  { id: 'browser', name: 'Web Browser', icon: Globe, desc: 'Browse websites for research', ocTool: 'browser' },
  { id: 'tts', name: 'Voice Output', icon: Volume2, desc: 'Text-to-speech for responses', ocTool: 'tts' },
]

export const REACTION_EMOJIS = ['👍', '❤️', '🤲', '✨', '🕌']
