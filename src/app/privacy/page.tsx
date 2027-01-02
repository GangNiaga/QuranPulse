import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Mic,
  HardDrive,
  EyeOff,
  ExternalLink,
  Scale,
  Lock,
} from 'lucide-react'
import {
  MALAYSIA_HIJRI_DISCLAIMER,
  QF_ATTRIBUTION_TEXT,
  QF_NO_AI_TRAINING_NOTE,
} from '@/lib/malaysia-compliance'
import { PrivacyThemeSync } from './PrivacyThemeSync'

export const metadata: Metadata = {
  title: 'Polisi Privasi, PDPA 2024 & Penafian Rasmi — QuranPulse Malaysia',
  description:
    'Polisi privasi Bahasa Melayu QuranPulse Malaysia mematuhi perisai PDPA 2024 (Akta A1727): 100% local-first, sifar simpanan awan biometrik suara & profil anak, 0 iklan, 0 penjejakan, 0 AD_ID, 0 heatmap sesi.',
}

const OFFICIAL_PORTALS = [
  {
    name: 'e-Solat JAKIM',
    description: 'Portal rasmi waktu solat dan takwim Islam Malaysia.',
    href: 'https://www.e-solat.gov.my',
  },
  {
    name: 'MyHadith JAKIM',
    description: 'Semakan status kesahihan hadis dan rujukan sahih.',
    href: 'https://myhadith.islam.gov.my',
  },
  {
    name: 'Pejabat Mufti Wilayah Persekutuan',
    description: 'Irsyad Al-Fatwa, Bayan Linnas, dan Al-Kafi li al-Fatawi.',
    href: 'https://muftiwp.gov.my',
  },
  {
    name: 'e-SMAF JAKIM',
    description: 'Sistem Pengurusan Fatwa Malaysia dan himpunan keputusan Muzakarah MKI.',
    href: 'https://e-smaf.islam.gov.my',
  },
  {
    name: 'e-Khutbah JAKIM',
    description: 'Himpunan teks khutbah Jumaat rasmi peringkat kebangsaan.',
    href: 'https://www.islam.gov.my/ms/e-khutbah',
  },
] as const

const CARD_STYLE = {
  background: 'var(--qp-card-bg)',
  borderColor: 'var(--qp-border)',
  boxShadow: 'var(--qp-shadow-card)',
} as const

const CODE_STYLE = {
  background: 'var(--qp-surface-subtle)',
  borderColor: 'var(--qp-border)',
  color: 'var(--qp-text)',
} as const

export default function PrivacyPage() {
  return (
    <main
      className="min-h-screen px-4 py-6 sm:px-6 sm:py-10 transition-colors duration-200"
      style={{
        background: 'var(--qp-bg-deep)',
        color: 'var(--qp-text)',
      }}
    >
      <PrivacyThemeSync />

      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* Top navigation */}
        <nav aria-label="Navigasi kembali">
          <Link
            href="/"
            className="qp-press qp-focus-ring qp-link-card inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium"
            style={{
              background: 'var(--qp-card-bg)',
              borderColor: 'var(--qp-border)',
              color: 'var(--qp-text)',
            }}
          >
            <ArrowLeft
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--qp-accent)' }}
              aria-hidden="true"
            />
            <span>Kembali ke QuranPulse</span>
          </Link>
        </nav>

        {/* Header */}
        <header className="rounded-2xl border p-5 sm:p-6" style={CARD_STYLE}>
          <div
            className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--qp-text)' }}
          >
            <ShieldCheck
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--qp-accent)' }}
              aria-hidden="true"
            />
            <span>Privasi, Ketelusan &amp; Perisai PDPA 2024 (Akta A1727)</span>
          </div>
          <h1
            className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
            style={{ color: 'var(--qp-text)' }}
          >
            Polisi Privasi QuranPulse Malaysia
          </h1>
          <p
            className="mt-2 text-sm leading-relaxed"
            style={{ color: 'var(--qp-text-secondary)' }}
          >
            QuranPulse dibina dengan seni bina{' '}
            <strong style={{ color: 'var(--qp-text)' }}>100% Local-First</strong> yang melindungi
            privasi keluarga Malaysia sepenuhnya:{' '}
            <strong style={{ color: 'var(--qp-text)' }}>0 Iklan</strong>,{' '}
            <strong style={{ color: 'var(--qp-text)' }}>0 Penjejakan</strong>,{' '}
            <strong style={{ color: 'var(--qp-text)' }}>0 AD_ID</strong>,{' '}
            <strong style={{ color: 'var(--qp-text)' }}>0 Heatmap Sesi</strong>, dan{' '}
            <strong style={{ color: 'var(--qp-text)' }}>0 Log Masuk Wajib</strong>.
          </p>
        </header>

        {/* Official Independent Disclaimer */}
        <section
          aria-labelledby="penafian-jakim"
          className="rounded-2xl border p-5"
          style={{
            background: 'var(--qp-warn-bg)',
            borderColor: 'var(--qp-warn-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <Scale
              className="mt-0.5 h-5 w-5 shrink-0"
              style={{ color: 'var(--qp-warn-text)' }}
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2
                id="penafian-jakim"
                className="text-sm font-bold"
                style={{ color: 'var(--qp-warn-text)' }}
              >
                Penafian Rasmi Bebas
              </h2>
              <p
                className="text-sm font-semibold leading-relaxed"
                style={{ color: 'var(--qp-text)' }}
              >
                QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.
              </p>
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--qp-text-secondary)' }}
              >
                Semua panduan ibadah disediakan berpandukan manhaj Ahli Sunnah Wal Jamaah Malaysia
                (Al-Asya&apos;irah &amp; Al-Maturidiyah) dan Fiqh Mazhab Al-Syafi&apos;i untuk
                tujuan pendidikan serta kemudahan harian. Bagi isu hukum sensitif (talak, faraid,
                akidah), sila rujuk terus portal rasmi pihak berkuasa agama di bawah.
              </p>
            </div>
          </div>
        </section>

        {/* PDPA 2024 (Akta A1727) Shield */}
        <section
          aria-labelledby="perisai-pdpa-2024"
          className="rounded-2xl border p-5 space-y-2.5"
          style={{
            background: 'var(--qp-emerald-soft)',
            borderColor: 'var(--qp-emerald-border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <Lock
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--qp-emerald-text)' }}
              aria-hidden="true"
            />
            <h2
              id="perisai-pdpa-2024"
              className="text-base font-semibold"
              style={{ color: 'var(--qp-text)' }}
            >
              Perisai PDPA 2024 (Akta A1727) — Perlindungan Data Biometrik &amp; Kanak-Kanak
            </h2>
          </div>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--qp-text-secondary)' }}
          >
            Selaras dengan pindaan{' '}
            <strong style={{ color: 'var(--qp-text)' }}>
              Akta Perlindungan Data Peribadi (Pindaan) 2024 (PDPA 2024 / Akta A1727)
            </strong>{' '}
            di Malaysia yang mengklasifikasikan data biometrik sebagai data peribadi sensitif:
          </p>
          <ul
            className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed"
            style={{ color: 'var(--qp-text-secondary)' }}
          >
            <li>
              <strong style={{ color: 'var(--qp-text)' }}>
                Sifar simpanan awan biometrik suara:
              </strong>{' '}
              Rakaman bacaan suara tidak disimpan pada pelayan awan, tidak dijadikan profil suara
              pengguna, dan hanya diproses secara sementara apabila pengguna menekan butang rakam.
            </li>
            <li>
              <strong style={{ color: 'var(--qp-text)' }}>
                Sifar simpanan awan profil anak / murid:
              </strong>{' '}
              Rekod Kelas Mengaji, nama murid/anak, nota tasmik, dan senarai Rumah Arwah Keluarga
              kekal 100% dalam storan lokal peranti anda sahaja.
            </li>
            <li>
              <strong style={{ color: 'var(--qp-text)' }}>
                Sifar iklan, sifar penjejakan, sifar AD_ID &amp; sifar heatmap sesi:
              </strong>{' '}
              Tiada SDK analitik sesi, tiada rakaman skrin (session replay / heatmaps), dan izin{' '}
              <code className="rounded border px-1.5 py-0.5 font-mono text-xs" style={CODE_STYLE}>
                AD_ID
              </code>{' '}
              disekat secara eksplisit pada binaan Android.
            </li>
          </ul>
        </section>

        {/* Core Commitments */}
        <div className="grid grid-cols-1 gap-4">
          <section
            aria-labelledby="dasar-sifar"
            className="rounded-2xl border p-5 space-y-2"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-2.5">
              <EyeOff
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--qp-emerald-text)' }}
                aria-hidden="true"
              />
              <h2
                id="dasar-sifar"
                className="text-base font-semibold"
                style={{ color: 'var(--qp-text)' }}
              >
                1. Sifar Iklan, Sifar Penjejakan &amp; Sifar Log Masuk Wajib
              </h2>
            </div>
            <ul
              className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed"
              style={{ color: 'var(--qp-text-secondary)' }}
            >
              <li>
                Tiada iklan paparan, tiada SDK pengiklanan pihak ketiga, tiada heatmap sesi, dan
                tiada pengumpulan ID pengiklanan peranti (AD_ID).
              </li>
              <li>
                Tiada penjejakan tingkah laku rentas aplikasi atau jualan data pengguna kepada
                mana-mana pihak.
              </li>
              <li>
                Semua ciri utama ibadah dan bacaan Al-Quran boleh digunakan serta-merta tanpa
                pendaftaran akaun atau log masuk wajib.
              </li>
            </ul>
          </section>

          <section
            aria-labelledby="simpanan-lokal"
            className="rounded-2xl border p-5 space-y-2"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-2.5">
              <HardDrive
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--qp-gold)' }}
                aria-hidden="true"
              />
              <h2
                id="simpanan-lokal"
                className="text-base font-semibold"
                style={{ color: 'var(--qp-text)' }}
              >
                2. Simpanan Lokal Dahulu (100% Local-First)
              </h2>
            </div>
            <p
              className="text-sm leading-relaxed"
              style={{ color: 'var(--qp-text-secondary)' }}
            >
              Kemajuan bacaan Al-Quran, penanda buku ayat, kiraan tasbih, tetapan saiz fon Arab,
              pilihan zon solat, profil anak Kelas Mengaji, dan rekod Rumah Arwah Keluarga disimpan
              secara terus di dalam storan peranti anda (seperti{' '}
              <code className="rounded border px-1.5 py-0.5 font-mono text-xs" style={CODE_STYLE}>
                localStorage
              </code>{' '}
              dan{' '}
              <code className="rounded border px-1.5 py-0.5 font-mono text-xs" style={CODE_STYLE}>
                IndexedDB
              </code>
              ). Anda memegang kawalan penuh untuk mengeksport, mengimport, atau memadam data
              tempatan pada bila-bila masa melalui halaman Tetapan.
            </p>
          </section>

          <section
            aria-labelledby="penggunaan-gps"
            className="rounded-2xl border p-5 space-y-2"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-2.5">
              <MapPin
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--qp-accent)' }}
                aria-hidden="true"
              />
              <h2
                id="penggunaan-gps"
                className="text-base font-semibold"
                style={{ color: 'var(--qp-text)' }}
              >
                3. Penggunaan Lokasi (GPS)
              </h2>
            </div>
            <p
              className="text-sm leading-relaxed"
              style={{ color: 'var(--qp-text-secondary)' }}
            >
              Izin lokasi GPS adalah sukarela sepenuhnya dan hanya digunakan atas tindakan anda
              untuk mencadangkan zon waktu solat JAKIM terdekat serta mengira arah Kiblat yang
              tepat. Anda juga boleh memilih zon solat secara manual tanpa mengaktifkan GPS.
              Koordinat GPS tidak pernah dijual, tidak dipautkan kepada identiti peribadi, dan
              tidak digunakan untuk pemprofilan pengiklanan.
            </p>
          </section>

          <section
            aria-labelledby="penggunaan-mikrofon"
            className="rounded-2xl border p-5 space-y-2"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-2.5">
              <Mic
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--qp-warn-text)' }}
                aria-hidden="true"
              />
              <h2
                id="penggunaan-mikrofon"
                className="text-base font-semibold"
                style={{ color: 'var(--qp-text)' }}
              >
                4. Penggunaan Mikrofon
              </h2>
            </div>
            <p
              className="text-sm leading-relaxed"
              style={{ color: 'var(--qp-text-secondary)' }}
            >
              Akses mikrofon hanya diminta apabila anda menekan butang rakaman bagi ciri Semakan
              Padanan Teks Bacaan (bukan penilaian tajwid akustik). Rakaman audio hanya diproses
              sementara untuk transkripsi teks bacaan, tidak dirakam di latar belakang, dan
              mempunyai sifar simpanan awan biometrik suara.
            </p>
          </section>
        </div>

        {/* Quran Foundation Attribution & AI Training Prohibition */}
        <section
          aria-labelledby="atribusi-quran-foundation"
          className="rounded-2xl border p-5 space-y-2.5"
          style={CARD_STYLE}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--qp-accent)' }}
              aria-hidden="true"
            />
            <h2
              id="atribusi-quran-foundation"
              className="text-base font-semibold"
              style={{ color: 'var(--qp-text)' }}
            >
              Atribusi Sumber Al-Quran &amp; Takwim JAKIM
            </h2>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-text-secondary)' }}>
            {QF_ATTRIBUTION_TEXT}
          </p>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-text-secondary)' }}>
            {QF_NO_AI_TRAINING_NOTE}
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-muted)' }}>
            {MALAYSIA_HIJRI_DISCLAIMER}
          </p>
        </section>

        {/* Official Malaysian HTTPS Links */}
        <section
          aria-labelledby="pautan-rasmi"
          className="rounded-2xl border p-5 space-y-3"
          style={CARD_STYLE}
        >
          <h2
            id="pautan-rasmi"
            className="text-base font-semibold"
            style={{ color: 'var(--qp-text)' }}
          >
            Pautan Rujukan Rasmi Institusi Agama Malaysia (HTTPS)
          </h2>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--qp-text-secondary)' }}
          >
            Untuk pengesahan fatwa, semakan hadis, jadual solat rasmi, dan khutbah, sila rujuk
            portal rasmi berikut:
          </p>
          <ul className="space-y-2">
            {OFFICIAL_PORTALS.map((portal) => (
              <li key={portal.href}>
                <a
                  href={portal.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="qp-press qp-focus-ring qp-link-card flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                  style={{
                    background: 'var(--qp-bg-medium)',
                    borderColor: 'var(--qp-border)',
                    color: 'var(--qp-text)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="font-semibold" style={{ color: 'var(--qp-text)' }}>
                      {portal.name}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                      {portal.description}
                    </p>
                  </div>
                  <ExternalLink
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--qp-accent)' }}
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* Footer */}
        <footer
          className="border-t pt-4 text-center text-xs"
          style={{
            borderColor: 'var(--qp-border)',
            color: 'var(--qp-text-secondary)',
          }}
        >
          <p>
            QuranPulse Malaysia · Inisiatif Bebas Patuh PDPA 2024 (Akta A1727) · 0 Iklan · 0
            Penjejakan · 0 AD_ID
          </p>
        </footer>
      </div>
    </main>
  )
}
