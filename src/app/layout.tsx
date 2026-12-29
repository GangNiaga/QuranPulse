import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Amiri, Outfit, Reem_Kufi } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const reemKufi = Reem_Kufi({
  variable: "--font-reem-kufi",
  subsets: ["arabic", "latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#000000" }
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://quranpulse.gangniaga.my"),
  title: "QuranPulse Malaysia — Al-Quran, Waktu Solat JAKIM & Ibadah Harian",
  description: "Al-Quran 114 surah luar talian, Iqra 1-6, waktu solat e-Solat JAKIM, dan panduan ibadah harian mengikut ASWJ Malaysia & Mazhab Al-Syafi'i.",
  keywords: ["app mengaji", "belajar quran", "iqra online", "waktu solat JAKIM", "AI ustaz", "quran malaysia", "quran pulse", "pwa quran"],
  authors: [{ name: "QuranPulse Malaysia" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuranPulse",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    title: "QuranPulse Malaysia — Al-Quran, Waktu Solat JAKIM & Ibadah Harian",
    description: "Al-Quran 114 surah luar talian, Iqra 1-6, waktu solat e-Solat JAKIM, dan panduan ibadah harian Malaysia.",
    siteName: "QuranPulse Malaysia",
    type: "website",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "QuranPulse Malaysia — Al-Quran, Waktu Solat JAKIM & Ibadah Harian",
    description: "Al-Quran 114 surah luar talian, Iqra 1-6, dan waktu solat e-Solat JAKIM.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${amiri.variable} ${outfit.variable} ${reemKufi.variable} antialiased bg-[#000000] text-[#f4f4f5] theme-oled`}
        data-theme="oled"
      >
        <ServiceWorkerRegister />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
