'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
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

  const copiedTemplateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copiedPayLinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copiedDuitNowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const qrShareStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copiedTemplateTimerRef.current !== null) clearTimeout(copiedTemplateTimerRef.current)
      if (copiedPayLinkTimerRef.current !== null) clearTimeout(copiedPayLinkTimerRef.current)
      if (copiedDuitNowTimerRef.current !== null) clearTimeout(copiedDuitNowTimerRef.current)
      if (qrShareStatusTimerRef.current !== null) clearTimeout(qrShareStatusTimerRef.current)
    }
  }, [])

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
      if (copiedTemplateTimerRef.current !== null) {
        clearTimeout(copiedTemplateTimerRef.current)
      }
      copiedTemplateTimerRef.current = setTimeout(() => {
        copiedTemplateTimerRef.current = null
        setCopiedTemplate(false)
      }, 1800)
    } catch {
      setCopiedTemplate(false)
    }
  }, [intentionTemplate])

  const handleCopyPayLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_PAYMENT_URL)
      setCopiedPayLink(true)
      if (copiedPayLinkTimerRef.current !== null) {
        clearTimeout(copiedPayLinkTimerRef.current)
      }
      copiedPayLinkTimerRef.current = setTimeout(() => {
        copiedPayLinkTimerRef.current = null
        setCopiedPayLink(false)
      }, 1800)
    } catch {
      setCopiedPayLink(false)
    }
  }, [])

  const handleCopyDuitNow = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_DUITNOW_ACCOUNT)
      setCopiedDuitNow(true)
      if (copiedDuitNowTimerRef.current !== null) {
        clearTimeout(copiedDuitNowTimerRef.current)
      }
      copiedDuitNowTimerRef.current = setTimeout(() => {
        copiedDuitNowTimerRef.current = null
        setCopiedDuitNow(false)
      }, 1800)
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
        if (qrShareStatusTimerRef.current !== null) {
          clearTimeout(qrShareStatusTimerRef.current)
        }
        qrShareStatusTimerRef.current = setTimeout(() => {
          qrShareStatusTimerRef.current = null
          setQrShareStatus('')
        }, 2000)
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
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-12 pt-2 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* 1. Dedikasi Ringkas */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-5">
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-15 blur-3xl"
          style={{ background: 'var(--qp-gold)' }}
        />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>Dari Nadi 60 ke Nadi Al-Quran</span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-bold text-[var(--qp-text)] leading-snug">
              Wakaf Manfaat Digital QuranPulse
            </h3>
            <p className="text-xs text-[var(--qp-text-secondary)] leading-relaxed">
              Didedikasikan buat <strong className="text-[var(--qp-gold)]">Allahyarham Ab Shukor bin Nawi</strong>{' '}
              <span className="text-[var(--qp-text-muted)]">(30 Ogos 1941 – 23 Disember 2026)</span> serta arwah bonda tercinta.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 text-center space-y-1">
            <p className="font-arabic text-lg text-[var(--qp-text)]" dir="rtl">
              اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ
            </p>
            <p className="text-[11px] italic text-[var(--qp-text-secondary)]">
              Allahummaghfirlahu warhamhu wa &apos;afihi wa&apos;fu &apos;anhu
            </p>
            <p className="text-[10px] text-[var(--qp-text-muted)]">
              Ya Allah, ampunilah dia, rahmatilah dia, sejahterakanlah dia dan maafkanlah kesalahannya.
            </p>
          </div>

          <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)] border-t border-[var(--qp-border)] pt-3">
            Teras bacaan Al-Quran, Iqra, waktu solat &amp; kiblat dibuka percuma tanpa iklan sebagai wakaf manfaat digital; sebarang sumbangan ikhlas sekali bayar diasingkan untuk kos pelayan &amp; upah kejuruteraan halal.
          </p>
        </div>
      </section>

      {/* 2. QR TNG & DuitNow — Sokong Pembangun (Upah Kejuruteraan Halal & Kos Pelayan — Bukan Wakaf Tunai) */}
      <section className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-4">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] p-2 text-[var(--qp-gold)] shrink-0">
            <QrCode className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h4 className="text-xs font-bold text-[var(--qp-text)]">
              Sokong Pembangun (Upah Kejuruteraan Halal &amp; Kos Pelayan — Bukan Wakaf Tunai)
            </h4>
            <p className="text-xs text-[var(--qp-text-secondary)] leading-relaxed">
              Teras QuranPulse (Al-Quran, Azan, Solat &amp; Tahlil) kekal <strong className="text-[var(--qp-gold)]">100% percuma tanpa iklan</strong> sebagai wakaf manfaat digital. Sumbangan ikhlas sekali bayar di bawah ini ialah <strong className="text-[var(--qp-text)]">upah kejuruteraan halal &amp; kos pelayan</strong> — <strong className="text-[var(--qp-text)]">bukan</strong> kutipan wakaf tunai rasmi di bawah Majlis Agama Islam Negeri (JAWHAR 2026).
            </p>
          </div>
        </div>

        {/* QR Display / Plug-and-play Slot */}
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-4 flex flex-col items-center text-center gap-3">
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
                <p className="text-xs font-semibold text-[var(--qp-text)]">
                  Nama QR: <span className="text-[var(--qp-gold)]">{SUPPORT_RECIPIENT_NAME}</span>
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {SUPPORT_PAYMENT_URL && (
                  <a
                    href={SUPPORT_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--qp-gold-bright)] px-3.5 py-2 text-[11px] font-semibold text-[#111111] hover:brightness-105 transition-colors"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Bayar via TNG ({SUPPORT_MERCHANT_NAME})
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <a
                  href={SUPPORT_QR_PATH}
                  download="quranpulse-tng-qr.jpg"
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3.5 py-2 text-[11px] font-semibold text-[var(--qp-gold)] hover:brightness-105 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Muat Turun QR
                </a>
                <button
                  type="button"
                  onClick={handleShareQr}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3.5 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
                  <span>{qrShareStatus || 'Kongsi QR'}</span>
                </button>
                {SUPPORT_PAYMENT_URL && (
                  <button
                    type="button"
                    onClick={handleCopyPayLink}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3.5 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] transition-colors cursor-pointer"
                  >
                    {copiedPayLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
                        <span className="text-[var(--qp-emerald-text)]">Pautan Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
                        <span>Salin Pautan</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <p className="text-[10px] text-[var(--qp-text-muted)] leading-relaxed max-w-xs">
                Nota penerima: pautan terus TNG eWallet memaparkan nama akaun <strong className="text-[var(--qp-text-secondary)]">{SUPPORT_MERCHANT_NAME}</strong>, manakala kod QR memaparkan <strong className="text-[var(--qp-text-secondary)]">{SUPPORT_RECIPIENT_NAME}</strong>.
              </p>
            </>
          ) : (
            <div className="w-full rounded-xl border border-dashed border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-1.5">
              <QrCode className="h-8 w-8 text-[var(--qp-gold)] mx-auto opacity-80" />
              <p className="text-xs font-semibold text-[var(--qp-text)]">
                Imej QR TNG belum dimuat naik
              </p>
              <p className="text-[10px] text-[var(--qp-text-secondary)] leading-relaxed">
                Letakkan fail QR sebenar di <code className="text-[var(--qp-text)]">public/images/tng-qr.jpg</code>, kemudian tetapkan <code className="text-[var(--qp-text)]">NEXT_PUBLIC_SUPPORT_QR_PATH=/images/tng-qr.jpg</code> &amp; <code className="text-[var(--qp-text)]">NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME</code> dalam <code className="text-[var(--qp-text)]">.env.local</code>.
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
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--qp-emerald-text)] hover:brightness-105 transition-colors"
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
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--qp-accent)] hover:brightness-105 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Saluran / Sokongan Telegram
                </a>
              )}
              {emailProofUrl && (
                <a
                  href={emailProofUrl}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] transition-colors"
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
          <div className="rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-bg-medium)] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                <Building2 className="h-3 w-3 shrink-0" />
                <span>DuitNow · {SUPPORT_DUITNOW_BANK}</span>
              </div>
              <p className="font-mono text-sm font-bold tracking-wider text-[var(--qp-text)] tabular-nums">
                {SUPPORT_DUITNOW_ACCOUNT}
              </p>
              <p className="text-[11px] text-[var(--qp-text-secondary)] truncate">
                {SUPPORT_DUITNOW_NAME}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyDuitNow}
              className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3.5 py-2 text-[11px] font-semibold text-[var(--qp-gold)] hover:brightness-105 transition-colors cursor-pointer"
            >
              {copiedDuitNow ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
                  <span className="text-[var(--qp-emerald-text)]">Disalin</span>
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
          <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5 space-y-1">
            <Server className="h-3.5 w-3.5 text-[var(--qp-gold)] mx-auto" />
            <p className="text-[10px] font-medium text-[var(--qp-text)]">Hosting &amp; Domain</p>
          </div>
          <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5 space-y-1">
            <Cpu className="h-3.5 w-3.5 text-[var(--qp-gold)] mx-auto" />
            <p className="text-[10px] font-medium text-[var(--qp-text)]">API AI &amp; ASR</p>
          </div>
          <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5 space-y-1">
            <Wrench className="h-3.5 w-3.5 text-[var(--qp-gold)] mx-auto" />
            <p className="text-[10px] font-medium text-[var(--qp-text)]">Penyelenggaraan</p>
          </div>
        </div>

        <p className="text-[10px] text-[var(--qp-text-muted)] leading-relaxed flex items-start gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--qp-text-muted)] shrink-0 mt-0.5" />
          <span>
            Nota teknikal jujur: QR statik TNG tidak mengesahkan transaksi secara automatik pada pelayan. Simpan no. rujukan anda di bahagian bawah atau hantar bukti terus kepada pengasas jika memerlukan pengesahan manual.
          </span>
        </p>
      </section>

      {/* 2B. Sokongan Beradab (Amaun Pantas RM5/RM10/RM30/RM50/Bebas, Penyokong Pro & Affiliate Halal) */}
      <SokongBeradab moment="wakaf" />

      {/* 3. Aliran Niat & Rekod Doa Peribadi (3 Langkah, Lokal) */}
      <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-[var(--qp-text)] flex items-center gap-1.5">
              <ScrollText className="h-4 w-4 text-[var(--qp-gold)]" />
              Niat &amp; Rekod Doa Peribadi
            </h4>
            <p className="text-[10px] text-[var(--qp-text-secondary)] mt-0.5">
              3 langkah ringkas untuk menyimpan peringatan doa &amp; lafaz niat.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-2 py-0.5 text-[9px] text-[var(--qp-text-secondary)] shrink-0">
            <Lock className="h-2.5 w-2.5" /> Lokal Sahaja
          </span>
        </div>

        {/* Step 1 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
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
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                      : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 2 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
            Langkah 2 · Nama &amp; Catatan Doa (Pilihan)
          </p>
          <input
            type="text"
            value={recipientName}
            onChange={e => setRecipientName(e.target.value)}
            placeholder="Nama penerima niat (pilihan, disimpan lokal sahaja)"
            className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
            maxLength={80}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={amountRm}
              onChange={e => setAmountRm(e.target.value)}
              placeholder="Jumlah RM (pilihan)"
              className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
              maxLength={16}
            />
            <input
              type="text"
              value={tngRef}
              onChange={e => setTngRef(e.target.value)}
              placeholder="No. rujukan TNG (pilihan)"
              className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
              maxLength={40}
            />
          </div>
          <textarea
            value={prayerNote}
            onChange={e => setPrayerNote(e.target.value)}
            placeholder="Catatan doa peribadi (kosongkan jika ingin simpan templat lafaz niat)"
            rows={2}
            className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)] resize-none"
            maxLength={400}
          />
          <p className="text-[9px] text-[var(--qp-text-muted)]">
            Privasi: Rekod ini disimpan 100% dalam peranti anda (<code className="text-[var(--qp-text-secondary)]">localStorage</code>) dan tidak dihantar ke mana-mana pelayan.
          </p>
        </div>

        {/* Step 3 */}
        <div className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
            Langkah 3 · Templat Lafaz Niat
          </p>
          <div className="rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-bg-medium)] p-3 space-y-2.5">
            <p className="text-xs leading-relaxed text-[var(--qp-text)]">{intentionTemplate}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3.5 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] transition-colors cursor-pointer"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
                    <span className="text-[var(--qp-emerald-text)]">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
                    <span>Salin Lafaz</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSaveIntention}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--qp-gold-bright)] px-3.5 py-2 text-[11px] font-semibold text-[#111111] hover:brightness-105 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Simpan Peringatan Doa</span>
              </button>
            </div>
          </div>
        </div>

        {/* Saved local list */}
        <div className="space-y-2 pt-2 border-t border-[var(--qp-border)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--qp-text)]">Rekod Tersimpan</span>
            <span className="text-[10px] text-[var(--qp-text-muted)] tabular-nums">{savedIntentions.length} catatan</span>
          </div>

          {savedIntentions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 text-center text-[11px] text-[var(--qp-text-muted)]">
              Belum ada peringatan doa disimpan pada peranti ini.
            </p>
          ) : (
            <div className="space-y-2">
              {savedIntentions.map(item => {
                const label = RECIPIENT_OPTIONS.find(r => r.id === item.recipientType)?.label || 'Peringatan Doa'
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold text-[var(--qp-gold)]">
                          {label}
                          {item.recipientName ? ` · ${item.recipientName}` : ''}
                        </span>
                        <span className="block text-[9px] text-[var(--qp-text-muted)]">
                          {item.createdAt}
                          {item.amountRm ? ` · RM ${item.amountRm}` : ''}
                          {item.tngRef ? ` · Ruj: ${item.tngRef}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteIntention(item.id)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--qp-text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors cursor-pointer"
                        aria-label="Padam catatan doa"
                        title="Padam catatan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)] whitespace-pre-wrap">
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
      <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--qp-gold)]" />
          <h4 className="text-xs font-bold text-[var(--qp-text)]">
            Dalil Al-Quran, Hadis Sahih &amp; Takrif Mazhab Syafi&apos;i
          </h4>
        </div>

        <div className="space-y-2">
          {REFERENCES.map(ref => {
            const isOpen = expandedRefId === ref.id
            return (
              <div
                key={ref.id}
                className="overflow-hidden rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedRefId(isOpen ? null : ref.id)}
                  className="min-h-[48px] flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                      {ref.category}
                    </span>
                    <span className="block text-xs font-medium text-[var(--qp-text)] truncate">
                      {ref.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--qp-text-secondary)] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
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
                      <div className="border-t border-[var(--qp-border)] px-3.5 py-3 space-y-2">
                        {ref.arabic && (
                          <p className="font-arabic text-lg leading-loose text-[var(--qp-text)] text-right" dir="rtl">
                            {ref.arabic}
                          </p>
                        )}
                        <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
                          {ref.summaryMs}
                        </p>
                        <p className="text-[10px] text-[var(--qp-text-muted)]">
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
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 space-y-1.5 text-[11px] text-[var(--qp-text-secondary)] leading-relaxed">
          <p>
            <strong className="text-[var(--qp-text)]">Penafian:</strong> Panduan ilmiah untuk pendidikan, bukan fatwa rasmi mana-mana pihak berkuasa agama. Sila rujuk Jabatan Mufti Negeri masing-masing untuk hukum rasmi.
          </p>
          <p className="flex flex-wrap items-center gap-x-1">
            <span>Rujukan:</span>
            <a
              href="https://zulkiflialbakri.com/artikel/wakaf-al-quran-bagi-bapa-yang-telah-meninggal-dunia"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--qp-gold)] hover:underline inline-flex min-h-[40px] items-center gap-1"
            >
              Dr. Zulkifli Mohamad Al-Bakri — Siri #1542 <ExternalLink className="h-3 w-3" />
            </a>
            <span>(17 Mei 2023) &amp; Al-Kafi #647 Pejabat Mufti Wilayah Persekutuan.</span>
          </p>
          <div className="pt-1 border-t border-[var(--qp-border)] text-[var(--qp-text-muted)] flex flex-wrap items-center gap-x-2">
            <span>Saluran wakaf tunai rasmi berdaftar:</span>
            <a
              href="https://wakaf.maidam.gov.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center text-[var(--qp-text-secondary)] hover:text-[var(--qp-gold)] underline"
            >
              wakaf.maidam.gov.my
            </a>
            <span>·</span>
            <a
              href="https://gowakaf.ywm.gov.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center text-[var(--qp-text-secondary)] hover:text-[var(--qp-gold)] underline"
            >
              gowakaf.ywm.gov.my
            </a>
          </div>
        </div>
      </section>
    </motion.div>
  )
}

