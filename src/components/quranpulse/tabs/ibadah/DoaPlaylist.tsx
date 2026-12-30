'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  Repeat,
  ListMusic,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { apiUrl } from '@/lib/api-client'

export interface DoaPlaylistTrack {
  id: string
  category: 'pagi' | 'petang' | 'harian'
  title: string
  arabic: string
  meaningMs: string
}

export const DOA_PLAYLIST_TRACKS: readonly DoaPlaylistTrack[] = [
  {
    id: 'pagi-1',
    category: 'pagi',
    title: 'Zikir Masuk Waktu Pagi',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    meaningMs: 'Kami telah memasuki waktu pagi dan kerajaan hanya milik Allah, segala puji bagi Allah, tiada Tuhan melainkan Allah Yang Maha Esa.',
  },
  {
    id: 'pagi-2',
    category: 'pagi',
    title: 'Doa Ilmu, Rezeki & Amal Diterima',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    meaningMs: 'Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik lagi halal, dan amalan yang diterima.',
  },
  {
    id: 'pagi-3',
    category: 'pagi',
    title: 'Sayyidul Istighfar (Ringkas)',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    meaningMs: 'Ya Allah, Engkaulah Tuhanku, tiada Tuhan melainkan Engkau. Engkau menciptakanku dan aku hamba-Mu, ampunilah dosaku.',
  },
  {
    id: 'petang-1',
    category: 'petang',
    title: 'Zikir Masuk Waktu Petang',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    meaningMs: 'Kami telah memasuki waktu petang dan kerajaan hanya milik Allah, segala puji bagi Allah.',
  },
  {
    id: 'petang-2',
    category: 'petang',
    title: 'Perlindungan Petang Daripada Kejahatan',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    meaningMs: 'Aku berlindung dengan kalimah-kalimah Allah yang sempurna daripada kejahatan makhluk yang diciptakan-Nya.',
  },
  {
    id: 'petang-3',
    category: 'petang',
    title: 'Doa Kesejahteraan Dunia & Akhirat',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    meaningMs: 'Dengan nama Allah yang dengan nama-Nya tiada suatu pun di bumi mahupun di langit dapat memudaratkan, dan Dialah Yang Maha Mendengar lagi Maha Mengetahui.',
  },
  {
    id: 'harian-1',
    category: 'harian',
    title: 'Doa Keluar Rumah',
    arabic: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    meaningMs: 'Dengan nama Allah, aku bertawakal kepada Allah; tiada daya dan tiada kekuatan melainkan dengan pertolongan Allah.',
  },
  {
    id: 'harian-2',
    category: 'harian',
    title: 'Doa Kebaikan Dunia & Akhirat',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    meaningMs: 'Wahai Tuhan kami, kurniakanlah kepada kami kebaikan di dunia dan kebaikan di akhirat, serta peliharalah kami daripada azab neraka.',
  },
  {
    id: 'harian-3',
    category: 'harian',
    title: 'Doa Untuk Ibu Bapa',
    arabic: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    meaningMs: 'Wahai Tuhanku, ampunilah dosaku dan dosa kedua ibu bapaku, dan kasihanilah mereka berdua sebagaimana mereka mendidikku sewaktu kecil.',
  },
]

export function getTracksByCategory(
  category: 'semua' | 'pagi' | 'petang' | 'harian'
): DoaPlaylistTrack[] {
  if (category === 'semua') return [...DOA_PLAYLIST_TRACKS]
  return DOA_PLAYLIST_TRACKS.filter((t) => t.category === category)
}

export function getNextPlaylistIndex(
  currentIndex: number,
  total: number,
  loop: boolean
): number | null {
  if (total <= 0) return null
  if (currentIndex + 1 < total) return currentIndex + 1
  return loop ? 0 : null
}

export function DoaPlaylist() {
  const [category, setCategory] = useState<'semua' | 'pagi' | 'petang' | 'harian'>('semua')
  const [currentIdx, setCurrentIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoadingAudio, setIsLoadingAudio] = useState(false)
  const [loopEnabled, setLoopEnabled] = useState(true)
  const [playbackNote, setPlaybackNote] = useState<string | null>(null)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const playSessionRef = useRef(0)

  const tracks = getTracksByCategory(category)
  const safeIdx = Math.min(currentIdx, Math.max(0, tracks.length - 1))
  const activeTrack = tracks[safeIdx] ?? tracks[0]

  const stopCurrentAudio = useCallback(() => {
    playSessionRef.current += 1
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore speech synthesis errors
      }
    }
    setIsLoadingAudio(false)
  }, [])

  useEffect(() => {
    return () => stopCurrentAudio()
  }, [stopCurrentAudio])

  const playTrackAtRef = useRef<
    (index: number, list: DoaPlaylistTrack[], shouldLoop: boolean) => Promise<void>
  >(async () => {})

  const playTrackAt = useCallback(
    async (index: number, list: DoaPlaylistTrack[], shouldLoop: boolean) => {
      stopCurrentAudio()
      const track = list[index]
      if (!track) {
        setIsPlaying(false)
        return
      }

      const sessionId = playSessionRef.current
      setCurrentIdx(index)
      setIsPlaying(true)
      setPlaybackNote(null)

      const advance = () => {
        if (playSessionRef.current !== sessionId) return
        const nextIdx = getNextPlaylistIndex(index, list.length, shouldLoop)
        if (nextIdx !== null) {
          void playTrackAtRef.current(nextIdx, list, shouldLoop)
        } else {
          setIsPlaying(false)
        }
      }

      // 1. Try server TTS via apiUrl('/api/tts')
      setIsLoadingAudio(true)
      try {
        const res = await fetch(apiUrl('/api/tts'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: track.arabic, lang: 'ar' }),
        })
        if (playSessionRef.current !== sessionId) return
        if (res.ok) {
          const blob = await res.blob()
          if (playSessionRef.current !== sessionId) return
          const blobUrl = URL.createObjectURL(blob)
          const audio = new Audio(blobUrl)
          audioRef.current = audio
          audio.onended = () => {
            URL.revokeObjectURL(blobUrl)
            advance()
          }
          audio.onerror = () => {
            URL.revokeObjectURL(blobUrl)
            advance()
          }
          setIsLoadingAudio(false)
          await audio.play()
          return
        }
      } catch {
        // Fall through cleanly to browser speech synthesis or guided reading auto-advance
      } finally {
        if (playSessionRef.current === sessionId) {
          setIsLoadingAudio(false)
        }
      }

      if (playSessionRef.current !== sessionId) return

      // 2. Fallback to device Web Speech Synthesis (offline-friendly)
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utterance = new SpeechSynthesisUtterance(track.arabic)
          utterance.lang = 'ar-SA'
          utterance.rate = 0.85
          utterance.onend = () => advance()
          utterance.onerror = () => {
            if (playSessionRef.current !== sessionId) return
            setPlaybackNote('Mod bacaan berpandu automatik (audio TTS luar talian — maju setiap 8 saat).')
            fallbackTimerRef.current = setTimeout(advance, 8000)
          }
          window.speechSynthesis.speak(utterance)
          return
        } catch {
          // Fall through to timed guided auto-advance
        }
      }

      // 3. Final offline guided auto-advance so playlist still progresses smoothly
      setPlaybackNote('Mod bacaan berpandu automatik (maju setiap 8 saat).')
      fallbackTimerRef.current = setTimeout(advance, 8000)
    },
    [stopCurrentAudio]
  )

  useEffect(() => {
    playTrackAtRef.current = playTrackAt
  }, [playTrackAt])

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopCurrentAudio()
      setIsPlaying(false)
    } else {
      void playTrackAt(safeIdx, tracks, loopEnabled)
    }
  }

  const handleNext = () => {
    const nextIdx = getNextPlaylistIndex(safeIdx, tracks.length, true) ?? 0
    if (isPlaying) {
      void playTrackAt(nextIdx, tracks, loopEnabled)
    } else {
      setCurrentIdx(nextIdx)
    }
  }

  const handlePrev = () => {
    const prevIdx = (safeIdx - 1 + tracks.length) % tracks.length
    if (isPlaying) {
      void playTrackAt(prevIdx, tracks, loopEnabled)
    } else {
      setCurrentIdx(prevIdx)
    }
  }

  const handleCategoryChange = (nextCat: 'semua' | 'pagi' | 'petang' | 'harian') => {
    stopCurrentAudio()
    setIsPlaying(false)
    setCategory(nextCat)
    setCurrentIdx(0)
    setPlaybackNote(null)
  }

  return (
    <section
      aria-label="Mod Main Berterusan Zikir & Doa Harian"
      className="w-full rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ListMusic className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
          <div className="min-w-0">
            <h4 className="truncate text-xs font-bold text-[var(--qp-text)]">
              Mod Main Berterusan (Zikir &amp; Doa)
            </h4>
            <p className="text-[11px] text-[var(--qp-text-secondary)]">
              Main automatik berturut-turut tanpa perlu tekan satu persatu
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLoopEnabled((v) => !v)}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
            loopEnabled
              ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
              : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)]'
          }`}
          title={loopEnabled ? 'Ulang senarai aktif' : 'Ulang senarai mati'}
          aria-label="Togol ulang senarai doa"
        >
          <Repeat className="h-4 w-4" />
        </button>
      </div>

      {/* Category Pills */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { id: 'semua' as const, label: 'Semua' },
          { id: 'pagi' as const, label: 'Pagi' },
          { id: 'petang' as const, label: 'Petang' },
          { id: 'harian' as const, label: 'Harian' },
        ].map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium transition-colors cursor-pointer ${
              category === cat.id
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Active Track Display */}
      {activeTrack && (
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--qp-gold)] truncate">{activeTrack.title}</span>
            <span className="shrink-0 font-mono text-[11px] text-[var(--qp-text-muted)]">
              {safeIdx + 1}/{tracks.length}
            </span>
          </div>
          <p className="font-arabic text-right text-xl leading-[2.25] text-[var(--qp-text)]" dir="rtl">
            {activeTrack.arabic}
          </p>
          <p className="text-xs leading-relaxed text-[var(--qp-text-secondary)]">{activeTrack.meaningMs}</p>
        </div>
      )}

      {playbackNote && (
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--qp-warn-border)] bg-[var(--qp-warn-bg)] px-3 py-2 text-[11px] text-[var(--qp-warn-text)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--qp-warn-text)]" />
          <span>{playbackNote}</span>
        </div>
      )}

      {/* Playback Controls (>= 44px touch targets) */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handlePrev}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] cursor-pointer"
          aria-label="Doa sebelumnya"
        >
          <SkipBack className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          className="flex min-h-[48px] min-w-[140px] items-center justify-center gap-2 rounded-xl bg-[var(--qp-gold-bright)] px-5 text-xs font-bold text-[#111111] hover:brightness-105 cursor-pointer"
          aria-label={isPlaying ? 'Jeda senarai doa' : 'Main berterusan'}
        >
          {isLoadingAudio ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          <span>{isPlaying ? 'Jeda' : 'Main Berterusan'}</span>
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] cursor-pointer"
          aria-label="Doa seterusnya"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>

      {/* Compact Track Queue */}
      <div className="max-h-40 overflow-y-auto space-y-1 pt-1">
        {tracks.map((track, idx) => {
          const isCurrent = idx === safeIdx
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => void playTrackAt(idx, tracks, loopEnabled)}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                isCurrent
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-text)]'
              }`}
            >
              <span className="truncate font-medium">
                {idx + 1}. {track.title}
              </span>
              <Volume2 className={`h-3.5 w-3.5 shrink-0 ${isCurrent ? 'text-[var(--qp-gold)]' : 'text-[var(--qp-text-muted)]'}`} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
