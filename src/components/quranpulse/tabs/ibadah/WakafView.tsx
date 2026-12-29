'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HeartHandshake,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  BookmarkPlus,
  BookOpen,
  ChevronDown,
  Lock,
  ScrollText,
  QrCode,
  Download,
  MessageCircle,
  Mail,
  Server,
  Cpu,
  Wrench,
  Wallet,
  Share2,
  Building2,
} from 'lucide-react'

import { SokongBeradab } from './SokongBeradab'

type RecipientType = 'self' | 'father' | 'mother' | 'family'

interface SavedIntention {
  id: string
  recipientType: RecipientType
  recipientName: string
  amountRm?: string
  tngRef?: string
  note: string
  createdAt: string
}

const SUPPORT_QR_PATH = process.env.NEXT_PUBLIC_SUPPORT_QR_PATH?.trim() || '/images/tng-qr.jpg'
const SUPPORT_RECIPIENT_NAME =
  process.env.NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME?.trim() || 'MEGAT SHAZREE ZAINAL BIN SHUKOR'
const SUPPORT_PAYMENT_URL =
  process.env.NEXT_PUBLIC_SUPPORT_PAYMENT_URL?.trim() || 'https://payment.tngdigital.com.my/sc/bDLnECSaOZ'
const SUPPORT_MERCHANT_NAME =
  process.env.NEXT_PUBLIC_SUPPORT_MERCHANT_NAME?.trim() || 'BombaStix'
const SUPPORT_DUITNOW_ACCOUNT =
  process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_ACCOUNT?.trim() || '9988000561692'
const SUPPORT_DUITNOW_BANK =
  process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_BANK?.trim() || "Touch 'n Go Digital"
const SUPPORT_DUITNOW_NAME =
  process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_NAME?.trim() || 'MEGAT SHAZREE ZAINAL BIN SHUKOR'
const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '').replace(/\D/g, '')
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || ''
const SUPPORT_TELEGRAM = process.env.NEXT_PUBLIC_SUPPORT_TELEGRAM?.trim() || ''

interface ReferenceItem {
  id: string
  category: string
  title: string
  citation: string
  arabic?: string
  summaryMs: string
}

const STORAGE_KEY = 'qp-wakaf-intentions'

const RECIPIENT_OPTIONS: Array<{ id: RecipientType; label: string; defaultTarget: string }> = [
  { id: 'self', label: 'Untuk Diri Sendiri', defaultTarget: 'diri saya' },
  { id: 'father', label: 'Arwah Bapa', defaultTarget: 'Allahyarham bapa saya' },
  { id: 'mother', label: 'Arwah Ibu', defaultTarget: 'Allahyarhamah ibu saya' },
  { id: 'family', label: 'Keluarga & Muslimin', defaultTarget: 'keluarga saya dan seluruh kaum muslimin' },
]

const REFERENCES: ReferenceItem[] = [
  {
    id: 'ali-imran-92',
    category: 'Al-Quran',
    title: 'Surah Ali-Imran (3:92)',
    citation: 'QS Ali-Imran, 3:92',
    arabic: 'لَن تَنَالُوا۟ ٱلْبِرَّ حَتَّىٰ تُنفِقُوا۟ مِمَّا تُحِبُّونَ ۚ وَمَا تُنفِقُوا۟ مِن شَىْءٍ فَإِنَّ ٱللَّهَ بِهِۦ عَلِيمٌ',
    summaryMs:
      'Kamu sekali-kali tidak akan mencapai kebajikan yang sempurna sebelum kamu menafkahkan sebahagian daripada harta yang kamu sayangi. Dan apa jua yang kamu nafkahkan, sesungguhnya Allah Maha Mengetahuinya.',
  },
  {
    id: 'bukhari-2772',
    category: 'Hadis Sahih',
    title: 'Hadis Saidina Umar R.A. — Asas Wakaf',
    citation: 'Riwayat al-Bukhari (2772); ruj. Fath al-Bari 5/401',
    summaryMs:
      'Saidina Umar bin al-Khattab R.A. meminta pandangan Rasulullah SAW tentang tanah di Khaibar. Baginda menyarankan agar harta pokoknya ditahan (tidak dijual, diwarisi, atau dihibahkan) dan hasilnya disedekahkan kepada jalan kebajikan.',
  },
  {
    id: 'ibn-majah-242',
    category: 'Hadis Sahih',
    title: 'Tujuh Amalan Yang Terus Mengalir',
    citation: 'Riwayat Ibn Majah (242) & al-Baihaqi (Syu\'ab al-Iman 3174)',
    summaryMs:
      'Daripada Abu Hurairah R.A., antara pahala yang terus mengalir kepada seorang hamba selepas meninggal dunia ialah ilmu yang diajarkan, sungai yang dialirkan, perigi yang digali, pohon kurma yang ditanam, masjid yang dibina, mushaf Al-Quran yang diwariskan, dan anak yang memohon keampunan untuknya.',
  },
  {
    id: 'ibn-majah-2717',
    category: 'Hadis',
    title: 'Bersedekah & Beramal Bagi Pihak Ibu Bapa',
    citation: 'Riwayat Ibn Majah (2717)',
    summaryMs:
      'Daripada Aisyah R.Anha tentang seorang lelaki yang menyatakan ibunya meninggal dunia secara mengejut dan bertanya sama ada pahala sampai jika beliau bersedekah bagi pihaknya. Rasulullah SAW menjawab bahawa pahala sedekah tersebut bermanfaat buat si ibu.',
  },
  {
    id: 'athar-ibn-mubarak',
    category: 'Athar Ulama',
    title: 'Kepentingan Sanad & Rujukan Sahih',
    citation: 'Muqaddimah Sahih Muslim (1/16)',
    summaryMs:
      'Imam Abdullah bin al-Mubarak menegaskan bahawa sanad dan sumber rujukan yang jelas merupakan sebahagian daripada agama. Tanpa ketelitian sumber, sesiapa sahaja boleh mengatakan apa yang dikehendakinya.',
  },
  {
    id: 'fiqh-syafii',
    category: 'Takrif Mazhab Syafi\'i',
    title: 'Takrif Wakaf Menurut Fuqaha Syafi\'iyyah',
    citation: 'Mughni al-Muhtaj (2/376) & Nihayah al-Muhtaj (6/92)',
    summaryMs:
      'Wakaf ditakrifkan sebagai menahan harta yang boleh dimanfaatkan sambil mengekalkan fizikalnya (ain), memutuskan hak milik dan urus niaga peribadi ke atasnya, serta menyalurkan manfaatnya ke jalan kebajikan yang diharuskan syarak.',
  },
]

function loadSavedIntentions(): SavedIntention[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedIntention =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.recipientType === 'string' &&
        typeof item.note === 'string' &&
        typeof item.createdAt === 'string'
    )
  } catch {
    return []
  }
}

function buildIntentionTemplate(recipientType: RecipientType, recipientName: string): string {
  const cleanName = recipientName.trim()
  if (recipientType === 'self') {
    const label = cleanName ? ` (${cleanName})` : ''
    return `Ya Allah, aku berniat beramal jariah dan memanfaatkan ilmu serta bacaan Al-Quran ini sebagai amal kebajikan untuk diriku${label}. Jadikanlah ia amal yang ikhlas kerana-Mu, diterima di sisi-Mu, dan memberi manfaat berterusan di dunia dan akhirat. Amin.`
  }
  if (recipientType === 'father') {
    const target = cleanName ? `Allahyarham ${cleanName}` : 'Allahyarham bapaku'
    return `Ya Allah, aku niatkan pahala kebaikan dan amalan jariah yang aku laksanakan ini dihadiahkan kepada ${target}. Ampunilah segala dosanya, rahmatilah rohnya, lapangkanlah kuburnya, dan jadikanlah ia cahaya berterusan buatnya. Amin.`
  }
  if (recipientType === 'mother') {
    const target = cleanName ? `Allahyarhamah ${cleanName}` : 'Allahyarhamah ibuku'
    return `Ya Allah, aku niatkan pahala kebaikan dan amalan jariah yang aku laksanakan ini dihadiahkan kepada ${target}. Ampunilah segala dosanya, rahmatilah rohnya, lapangkanlah kuburnya, dan himpunkanlah kami di syurga-Mu. Amin.`
  }
  const target = cleanName ? `${cleanName} serta seluruh kaum muslimin` : 'ahli keluargaku serta seluruh kaum muslimin'
  return `Ya Allah, aku niatkan segala kebaikan dan manfaat amal jariah ini untuk ${target}, sama ada yang masih hidup mahupun yang telah kembali ke rahmatullah. Terimalah amalan ini dengan rahmat-Mu. Amin.`
}

export function WakafView() {
  const [recipientType, setRecipientType] = useState<RecipientType>('father')
  const [recipientName, setRecipientName] = useState('')
  const [amountRm, setAmountRm] = useState('')
  const [tngRef, setTngRef] = useState('')
  const [prayerNote, setPrayerNote] = useState('')
  const [savedIntentions, setSavedIntentions] = useState<SavedIntention[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [copiedTemplate, setCopiedTemplate] = useState(false)
  const [copiedPayLink, setCopiedPayLink] = useState(false)
  const [copiedDuitNow, setCopiedDuitNow] = useState(false)
  const [qrShareStatus, setQrShareStatus] = useState('')
  const [qrUnavailable, setQrUnavailable] = useState(false)
  const [expandedRefId, setExpandedRefId] = useState<string | null>('ali-imran-92')

  useEffect(() => {
    const t = setTimeout(() => {
      setSavedIntentions(loadSavedIntentions())
      setHydrated(true)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIntentions))
    } catch {
      // ignore storage errors
    }
  }, [savedIntentions, hydrated])

  const intentionTemplate = useMemo(
    () => buildIntentionTemplate(recipientType, recipientName),
    [recipientType, recipientName]
  )

  const handleCopyTemplate = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(intentionTemplate)
      setCopiedTemplate(true)
      setTimeout(() => setCopiedTemplate(false), 1800)
    } catch {
      setCopiedTemplate(false)
    }
  }, [intentionTemplate])

  const handleCopyPayLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_PAYMENT_URL)
      setCopiedPayLink(true)
      setTimeout(() => setCopiedPayLink(false), 1800)
    } catch {
      setCopiedPayLink(false)
    }
  }, [])

  const handleCopyDuitNow = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_DUITNOW_ACCOUNT)
      setCopiedDuitNow(true)
      setTimeout(() => setCopiedDuitNow(false), 1800)
    } catch {
      setCopiedDuitNow(false)
    }
  }, [])

  const handleShareQr = useCallback(async () => {
    try {
      setQrShareStatus('')
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
      const shareApi =
        typeof navigator !== 'undefined'
          ? (navigator as Omit<Navigator, 'share' | 'canShare'> & {
              share?: (data?: ShareData) => Promise<void>
              canShare?: (data?: ShareData) => boolean
            })
          : null
      if (shareApi && typeof shareApi.share === 'function') {
        const res = await fetch(SUPPORT_QR_PATH)
        if (res.ok) {
          const blob = await res.blob()
          const file = new File([blob], 'quranpulse-tng-qr.jpg', {
            type: blob.type || 'image/jpeg',
          })
          if (typeof shareApi.canShare === 'function' && shareApi.canShare({ files: [file] })) {
            await shareApi.share({
              title: 'QR Sumbangan Operasi QuranPulse',
              text: `${SUPPORT_DUITNOW_BANK} · ${SUPPORT_DUITNOW_ACCOUNT} (${SUPPORT_DUITNOW_NAME})`,
              files: [file],
            })
            return
          }
        }
        await shareApi.share({
          title: 'Sumbangan Operasi QuranPulse',
          text: `${SUPPORT_DUITNOW_BANK} · ${SUPPORT_DUITNOW_ACCOUNT} (${SUPPORT_DUITNOW_NAME})`,
          url: SUPPORT_PAYMENT_URL || window.location.href,
        })
        return
      }
      if (clipboard) {
        await clipboard.writeText(
          `${SUPPORT_DUITNOW_BANK} | ${SUPPORT_DUITNOW_ACCOUNT} | ${SUPPORT_DUITNOW_NAME}`
        )
        setQrShareStatus('Butiran disalin')
        setTimeout(() => setQrShareStatus(''), 2000)
      }
    } catch {
      setQrShareStatus('')
    }
  }, [])

  const handleSaveIntention = useCallback(() => {
    const noteText = prayerNote.trim() || intentionTemplate
    const entry: SavedIntention = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      recipientType,
      recipientName: recipientName.trim(),
      amountRm: amountRm.trim() || undefined,
      tngRef: tngRef.trim() || undefined,
      note: noteText,
      createdAt: new Date().toLocaleDateString('ms-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    }
    setSavedIntentions(prev => [entry, ...prev])
    setAmountRm('')
    setTngRef('')
    setPrayerNote('')
  }, [recipientType, recipientName, amountRm, tngRef, prayerNote, intentionTemplate])

  const whatsappProofUrl = useMemo(() => {
    if (!SUPPORT_WHATSAPP) return ''
    const label = RECIPIENT_OPTIONS.find(r => r.id === recipientType)?.label || 'Sumbangan QuranPulse'
    const lines = [
      'Assalamualaikum, saya ingin berkongsi rujukan sumbangan operasi QuranPulse.',
      `Niat: ${label}${recipientName.trim() ? ` (${recipientName.trim()})` : ''}`,
      amountRm.trim() ? `Jumlah: RM ${amountRm.trim()}` : '',
      tngRef.trim() ? `No. Rujukan TNG: ${tngRef.trim()}` : '',
    ].filter(Boolean)
    return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`
  }, [recipientType, recipientName, amountRm, tngRef])

  const emailProofUrl = useMemo(() => {
    if (!SUPPORT_EMAIL) return ''
    const label = RECIPIENT_OPTIONS.find(r => r.id === recipientType)?.label || 'Sumbangan QuranPulse'
    const subject = 'Rujukan Sumbangan Operasi QuranPulse'
    const body = [
      'Assalamualaikum,',
      `Niat: ${label}${recipientName.trim() ? ` (${recipientName.trim()})` : ''}`,
      amountRm.trim() ? `Jumlah: RM ${amountRm.trim()}` : '',
      tngRef.trim() ? `No. Rujukan TNG: ${tngRef.trim()}` : '',
    ].filter(Boolean).join('\n')
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }, [recipientType, recipientName, amountRm, tngRef])

  const handleDeleteIntention = useCallback((id: string) => {
    setSavedIntentions(prev => prev.filter(item => item.id !== id))
  }, [])

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-8 pt-2 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* 1. Dedikasi Ringkas */}
      <section className="relative overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-5">
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-15 blur-3xl"
          style={{ background: '#d4af37' }}
        />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>Dari Nadi 60 ke Nadi Al-Quran</span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-bold text-white leading-snug">
              Wakaf Manfaat Digital QuranPulse
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Didedikasikan buat <strong className="text-[#d4af37]">Allahyarham Ab Shukor bin Nawi</strong>{' '}
              <span className="text-zinc-400">(30 Ogos 1941 – 23 Disember 2026)</span> serta arwah bonda tercinta.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/70 p-3 text-center space-y-1">
            <p className="font-arabic text-lg text-[#f3e5ab]" dir="rtl">
              اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ
            </p>
            <p className="text-[11px] italic text-zinc-300">
              Allahummaghfirlahu warhamhu wa &apos;afihi wa&apos;fu &apos;anhu
            </p>
            <p className="text-[10px] text-zinc-500">
              Ya Allah, ampunilah dia, rahmatilah dia, sejahterakanlah dia dan maafkanlah kesalahannya.
            </p>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-400 border-t border-white/5 pt-3">
            Teras bacaan Al-Quran, Iqra, waktu solat &amp; kiblat dibuka percuma tanpa iklan sebagai wakaf manfaat digital; sebarang sumbangan ikhlas sekali bayar diasingkan untuk kos pelayan &amp; upah kejuruteraan halal.
          </p>
        </div>
      </section>

      {/* 2. QR TNG & DuitNow — Sokong Pembangun (Upah Kejuruteraan Halal & Kos Pelayan — Bukan Wakaf Tunai) */}
      <section className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-4 space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 p-2 text-[#d4af37] shrink-0">
            <QrCode className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h4 className="text-xs font-bold text-white">
              Sokong Pembangun (Upah Kejuruteraan Halal &amp; Kos Pelayan — Bukan Wakaf Tunai)
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Teras QuranPulse (Al-Quran, Azan, Solat &amp; Tahlil) kekal <strong className="text-[#d4af37]">100% percuma tanpa iklan</strong> sebagai wakaf manfaat digital. Sumbangan ikhlas sekali bayar di bawah ini ialah <strong className="text-white">upah kejuruteraan halal &amp; kos pelayan</strong> — <strong className="text-zinc-200">bukan</strong> kutipan wakaf tunai rasmi di bawah Majlis Agama Islam Negeri (JAWHAR 2026).
            </p>
          </div>
        </div>

        {/* QR Display / Plug-and-play Slot */}
        <div className="rounded-xl border border-white/10 bg-black p-4 flex flex-col items-center text-center gap-3">
          {SUPPORT_QR_PATH && !qrUnavailable ? (
            <>
              <div className="w-full max-w-[260px] overflow-hidden rounded-xl bg-white p-1.5 shadow-sm">
                <img
                  src={SUPPORT_QR_PATH}
                  alt="Kod QR Touch 'n Go eWallet / Malaysia National QR — MEGAT SHAZREE ZAINAL BIN SHUKOR"
                  className="h-auto w-full rounded-lg object-contain"
                  onError={() => setQrUnavailable(true)}
                />
              </div>
              {SUPPORT_RECIPIENT_NAME && (
                <p className="text-xs font-semibold text-white">
                  Nama QR: <span className="text-[#d4af37]">{SUPPORT_RECIPIENT_NAME}</span>
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {SUPPORT_PAYMENT_URL && (
                  <a
                    href={SUPPORT_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-3.5 py-1.5 text-[11px] font-semibold text-black hover:bg-[#e5c158] transition-colors"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Bayar via TNG ({SUPPORT_MERCHANT_NAME})
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <a
                  href={SUPPORT_QR_PATH}
                  download="quranpulse-tng-qr.jpg"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1.5 text-[11px] font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Muat Turun QR
                </a>
                <button
                  type="button"
                  onClick={handleShareQr}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 transition-colors"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>{qrShareStatus || 'Kongsi QR'}</span>
                </button>
                {SUPPORT_PAYMENT_URL && (
                  <button
                    type="button"
                    onClick={handleCopyPayLink}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 transition-colors"
                  >
                    {copiedPayLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Pautan Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>Salin Pautan</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed max-w-xs">
                Nota penerima: pautan terus TNG eWallet memaparkan nama akaun <strong className="text-zinc-300">{SUPPORT_MERCHANT_NAME}</strong>, manakala kod QR memaparkan <strong className="text-zinc-300">{SUPPORT_RECIPIENT_NAME}</strong>.
              </p>
            </>
          ) : (
            <div className="w-full rounded-xl border border-dashed border-[#d4af37]/35 bg-[#0a0a0c] p-4 space-y-1.5">
              <QrCode className="h-8 w-8 text-[#d4af37]/70 mx-auto" />
              <p className="text-xs font-semibold text-zinc-200">
                Imej QR TNG belum dimuat naik
              </p>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Letakkan fail QR sebenar di <code className="text-zinc-300">public/images/tng-qr.jpg</code>, kemudian tetapkan <code className="text-zinc-300">NEXT_PUBLIC_SUPPORT_QR_PATH=/images/tng-qr.jpg</code> &amp; <code className="text-zinc-300">NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME</code> dalam <code className="text-zinc-300">.env.local</code>.
              </p>
            </div>
          )}

          {/* Optional Proof Links */}
          {(whatsappProofUrl || emailProofUrl || SUPPORT_TELEGRAM) && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {whatsappProofUrl && (
                <a
                  href={whatsappProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Hantar Rujukan WhatsApp
                </a>
              )}
              {SUPPORT_TELEGRAM && (
                <a
                  href={SUPPORT_TELEGRAM}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-[10px] font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Saluran / Sokongan Telegram
                </a>
              )}
              {emailProofUrl && (
                <a
                  href={emailProofUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-[10px] font-semibold text-zinc-200 hover:border-[#d4af37]/40 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Hantar Rujukan Emel
                </a>
              )}
            </div>
          )}
        </div>

        {/* DuitNow Account Number — 1-Tap Copy for any Malaysian Bank / eWallet */}
        {SUPPORT_DUITNOW_ACCOUNT && (
          <div className="rounded-xl border border-[#d4af37]/25 bg-black p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
                <Building2 className="h-3 w-3 shrink-0" />
                <span>DuitNow · {SUPPORT_DUITNOW_BANK}</span>
              </div>
              <p className="font-mono text-sm font-bold tracking-wider text-white tabular-nums">
                {SUPPORT_DUITNOW_ACCOUNT}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {SUPPORT_DUITNOW_NAME}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyDuitNow}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/10 px-3 py-2 text-[11px] font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 transition-colors"
            >
              {copiedDuitNow ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Transparent Use of Funds */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-white/10 bg-black p-2.5 space-y-1">
            <Server className="h-3.5 w-3.5 text-[#d4af37] mx-auto" />
            <p className="text-[10px] font-medium text-zinc-200">Hosting &amp; Domain</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black p-2.5 space-y-1">
            <Cpu className="h-3.5 w-3.5 text-[#d4af37] mx-auto" />
            <p className="text-[10px] font-medium text-zinc-200">API AI &amp; ASR</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black p-2.5 space-y-1">
            <Wrench className="h-3.5 w-3.5 text-[#d4af37] mx-auto" />
            <p className="text-[10px] font-medium text-zinc-200">Penyelenggaraan</p>
          </div>
        </div>

        <p className="text-[10px] text-zinc-500 leading-relaxed flex items-start gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-zinc-500 shrink-0 mt-0.5" />
          <span>
            Nota teknikal jujur: QR statik TNG tidak mengesahkan transaksi secara automatik pada pelayan. Simpan no. rujukan anda di bahagian bawah atau hantar bukti terus kepada pengasas jika memerlukan pengesahan manual.
          </span>
        </p>
      </section>

      {/* 2B. Sokongan Beradab (Amaun Pantas RM5/RM10/RM30/RM50/Bebas, Penyokong Pro & Affiliate Halal) */}
      <SokongBeradab moment="wakaf" />

      {/* 3. Aliran Niat & Rekod Doa Peribadi (3 Langkah, Lokal) */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <ScrollText className="h-4 w-4 text-[#d4af37]" />
              Niat &amp; Rekod Doa Peribadi
            </h4>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              3 langkah ringkas untuk menyimpan peringatan doa &amp; lafaz niat.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black px-2 py-0.5 text-[9px] text-zinc-400 shrink-0">
            <Lock className="h-2.5 w-2.5" /> Lokal Sahaja
          </span>
        </div>

        {/* Step 1 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
            Langkah 1 · Pilih Penerima
          </p>
          <div className="grid grid-cols-2 gap-2">
            {RECIPIENT_OPTIONS.map(opt => {
              const active = recipientType === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRecipientType(opt.id)}
                  className="rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition-colors"
                  style={{
                    background: active ? 'rgba(212,175,55,0.14)' : '#000000',
                    borderColor: active ? 'rgba(212,175,55,0.45)' : 'rgba(255,255,255,0.08)',
                    color: active ? '#f3e5ab' : '#a1a1aa',
                  }}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 2 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
            Langkah 2 · Nama &amp; Catatan Doa (Pilihan)
          </p>
          <input
            type="text"
            value={recipientName}
            onChange={e => setRecipientName(e.target.value)}
            placeholder="Nama penerima niat (pilihan, disimpan lokal sahaja)"
            className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
            maxLength={80}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={amountRm}
              onChange={e => setAmountRm(e.target.value)}
              placeholder="Jumlah RM (pilihan)"
              className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
              maxLength={16}
            />
            <input
              type="text"
              value={tngRef}
              onChange={e => setTngRef(e.target.value)}
              placeholder="No. rujukan TNG (pilihan)"
              className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
              maxLength={40}
            />
          </div>
          <textarea
            value={prayerNote}
            onChange={e => setPrayerNote(e.target.value)}
            placeholder="Catatan doa peribadi (kosongkan jika ingin simpan templat lafaz niat)"
            rows={2}
            className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50 resize-none"
            maxLength={400}
          />
          <p className="text-[9px] text-zinc-500">
            Privasi: Rekod ini disimpan 100% dalam peranti anda (<code className="text-zinc-400">localStorage</code>) dan tidak dihantar ke mana-mana pelayan.
          </p>
        </div>

        {/* Step 3 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
            Langkah 3 · Templat Lafaz Niat
          </p>
          <div className="rounded-xl border border-[#d4af37]/25 bg-black p-3 space-y-2.5">
            <p className="text-xs leading-relaxed text-zinc-200">{intentionTemplate}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 transition-colors"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span>Salin Lafaz</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSaveIntention}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-[#e5c158] transition-colors"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Simpan Peringatan Doa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Saved local list */}
        <div className="space-y-2 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-300">Rekod Tersimpan</span>
            <span className="text-[10px] text-zinc-500 tabular-nums">{savedIntentions.length} catatan</span>
          </div>

          {savedIntentions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/10 bg-black/50 p-3 text-center text-[11px] text-zinc-500">
              Belum ada peringatan doa disimpan pada peranti ini.
            </p>
          ) : (
            <div className="space-y-2">
              {savedIntentions.map(item => {
                const label = RECIPIENT_OPTIONS.find(r => r.id === item.recipientType)?.label || 'Peringatan Doa'
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-black p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold text-[#d4af37]">
                          {label}
                          {item.recipientName ? ` · ${item.recipientName}` : ''}
                        </span>
                        <span className="block text-[9px] text-zinc-500">
                          {item.createdAt}
                          {item.amountRm ? ` · RM ${item.amountRm}` : ''}
                          {item.tngRef ? ` · Ruj: ${item.tngRef}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteIntention(item.id)}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
                        aria-label="Padam catatan doa"
                        title="Padam catatan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap">
                      {item.note}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Dalil Al-Quran, Hadis Sahih & Takrif Mazhab Syafi'i */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#d4af37]" />
          <h4 className="text-xs font-bold text-white">
            Dalil Al-Quran, Hadis Sahih &amp; Takrif Mazhab Syafi&apos;i
          </h4>
        </div>

        <div className="space-y-2">
          {REFERENCES.map(ref => {
            const isOpen = expandedRefId === ref.id
            return (
              <div
                key={ref.id}
                className="overflow-hidden rounded-xl border border-white/10 bg-black"
              >
                <button
                  type="button"
                  onClick={() => setExpandedRefId(isOpen ? null : ref.id)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                >
                  <div className="min-w-0">
                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#d4af37]">
                      {ref.category}
                    </span>
                    <span className="block text-xs font-medium text-white truncate">
                      {ref.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-white/5 px-3.5 py-3 space-y-2">
                        {ref.arabic && (
                          <p className="font-arabic text-lg leading-loose text-[#f3e5ab] text-right" dir="rtl">
                            {ref.arabic}
                          </p>
                        )}
                        <p className="text-[11px] leading-relaxed text-zinc-300">
                          {ref.summaryMs}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          Sumber: {ref.citation}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        {/* Attribution & Educational Disclaimer */}
        <div className="rounded-xl border border-white/10 bg-black/80 p-3 space-y-1.5 text-[10px] text-zinc-400 leading-relaxed">
          <p>
            <strong className="text-zinc-200">Penafian:</strong> Panduan ilmiah untuk pendidikan, bukan fatwa rasmi mana-mana pihak berkuasa agama. Sila rujuk Jabatan Mufti Negeri masing-masing untuk hukum rasmi.
          </p>
          <p>
            Rujukan:{' '}
            <a
              href="https://zulkiflialbakri.com/artikel/wakaf-al-quran-bagi-bapa-yang-telah-meninggal-dunia"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#d4af37] hover:underline inline-flex items-center gap-0.5"
            >
              Dr. Zulkifli Mohamad Al-Bakri — Siri #1542 <ExternalLink className="h-2.5 w-2.5" />
            </a>{' '}
            (17 Mei 2023) &amp; Al-Kafi #647 Pejabat Mufti Wilayah Persekutuan.
          </p>
          <p className="pt-1 border-t border-white/5 text-zinc-500">
            Saluran wakaf tunai rasmi berdaftar:{' '}
            <a
              href="https://wakaf.maidam.gov.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-[#d4af37] underline"
            >
              wakaf.maidam.gov.my
            </a>{' '}
            ·{' '}
            <a
              href="https://gowakaf.ywm.gov.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-[#d4af37] underline"
            >
              gowakaf.ywm.gov.my
            </a>
          </p>
        </div>
      </section>
    </motion.div>
  )
}
