export type PosterAspectRatio = 'story' | 'square' | 'portrait'

export type PosterThemeId =
  | 'obsidian-gold'
  | 'raudhah-emerald'
  | 'kaabah-kiswah'
  | 'makkah-parchment'
  | 'fajr-horizon'
  | 'royal-sapphire'

export type PosterFontScale = 'sm' | 'md' | 'lg'

export interface PosterAspectConfig {
  id: PosterAspectRatio
  label: string
  platformHint: string
  width: number
  height: number
  topSafePx: number
  bottomSafePx: number
}

export interface PosterThemeConfig {
  id: PosterThemeId
  name: string
  bgStart: string
  bgMid: string
  bgEnd: string
  accent: string
  accentSoft: string
  arabicColor: string
  textColor: string
  mutedColor: string
  panelBg: string
  patternColor: string
  isLight?: boolean
}

export interface VersePosterOptions {
  /** Primary Arabic text (one or more verses joined cleanly) */
  arabic: string
  /** Malay translation */
  translationMs?: string
  /** Optional English translation */
  translationEn?: string
  /** Reference label e.g. "Surah Al-Fatihah (1:1-3)" or "Doa Arwah & Tahlil" */
  reference: string
  /** Optional top eyebrow badge e.g. "AYAT AL-QURAN" or "AL-FATIHAH & DOA ARWAH" */
  eyebrow?: string
  /** Optional personal dedication line */
  dedication?: string
  aspect: PosterAspectRatio
  themeId: PosterThemeId
  fontScale: PosterFontScale
  showTranslationMs: boolean
  showTranslationEn: boolean
  /** Optional user-uploaded photo data URL / object URL */
  customBackgroundUrl?: string | null
  /** Watermark brand domain displayed at bottom (always rendered) */
  watermarkDomain?: string
}

export const POSTER_ASPECTS: Record<PosterAspectRatio, PosterAspectConfig> = {
  story: {
    id: 'story',
    label: '9:16 Story',
    platformHint: 'WhatsApp Status · IG Story · TikTok',
    width: 1080,
    height: 1920,
    topSafePx: 230,
    bottomSafePx: 290,
  },
  square: {
    id: 'square',
    label: '1:1 Feed',
    platformHint: 'WhatsApp Chat · IG · Facebook',
    width: 1080,
    height: 1080,
    topSafePx: 92,
    bottomSafePx: 148,
  },
  portrait: {
    id: 'portrait',
    label: '4:5 Portrait',
    platformHint: 'IG Feed · Threads · X',
    width: 1080,
    height: 1350,
    topSafePx: 112,
    bottomSafePx: 172,
  },
}

export const POSTER_THEMES: PosterThemeConfig[] = [
  {
    id: 'obsidian-gold',
    name: 'Calm OLED',
    bgStart: '#000000',
    bgMid: '#0A0908',
    bgEnd: '#14110B',
    accent: '#D4AF37',
    accentSoft: 'rgba(212, 175, 55, 0.28)',
    arabicColor: '#FAF6EB',
    textColor: '#E4E4E7',
    mutedColor: '#A1A1AA',
    panelBg: 'rgba(10, 10, 12, 0.56)',
    patternColor: 'rgba(212, 175, 55, 0.08)',
  },
  {
    id: 'raudhah-emerald',
    name: 'Raudhah',
    bgStart: '#021711',
    bgMid: '#052E23',
    bgEnd: '#094435',
    accent: '#EAB308',
    accentSoft: 'rgba(234, 179, 8, 0.30)',
    arabicColor: '#F8FAFC',
    textColor: '#ECFDF5',
    mutedColor: '#A7F3D0',
    panelBg: 'rgba(2, 24, 18, 0.52)',
    patternColor: 'rgba(52, 211, 153, 0.09)',
  },
  {
    id: 'kaabah-kiswah',
    name: 'Kiswah',
    bgStart: '#050505',
    bgMid: '#110E08',
    bgEnd: '#1C160A',
    accent: '#F5D061',
    accentSoft: 'rgba(245, 208, 97, 0.34)',
    arabicColor: '#FFFBEB',
    textColor: '#F4F4F5',
    mutedColor: '#D6C7A1',
    panelBg: 'rgba(12, 10, 6, 0.62)',
    patternColor: 'rgba(245, 208, 97, 0.11)',
  },
  {
    id: 'makkah-parchment',
    name: 'Mushaf',
    bgStart: '#FBF7EE',
    bgMid: '#F4ECDC',
    bgEnd: '#EAE0CA',
    accent: '#9A6700',
    accentSoft: 'rgba(154, 103, 0, 0.28)',
    arabicColor: '#18181B',
    textColor: '#27272A',
    mutedColor: '#57534E',
    panelBg: 'rgba(255, 252, 245, 0.72)',
    patternColor: 'rgba(154, 103, 0, 0.09)',
    isLight: true,
  },
  {
    id: 'fajr-horizon',
    name: 'Fajar',
    bgStart: '#081024',
    bgMid: '#182447',
    bgEnd: '#3B2848',
    accent: '#F5C451',
    accentSoft: 'rgba(245, 196, 81, 0.32)',
    arabicColor: '#FFFDF7',
    textColor: '#E2E8F0',
    mutedColor: '#CBD5E1',
    panelBg: 'rgba(8, 14, 32, 0.48)',
    patternColor: 'rgba(245, 196, 81, 0.08)',
  },
  {
    id: 'royal-sapphire',
    name: 'Nilam',
    bgStart: '#050B1E',
    bgMid: '#0C1838',
    bgEnd: '#162756',
    accent: '#E5C454',
    accentSoft: 'rgba(229, 196, 84, 0.28)',
    arabicColor: '#FFFFFF',
    textColor: '#E0E7FF',
    mutedColor: '#A5B4FC',
    panelBg: 'rgba(6, 12, 30, 0.52)',
    patternColor: 'rgba(165, 180, 252, 0.09)',
  },
]

export const OFFICIAL_WATERMARK_BRAND = 'QURAN PULSE'
export const DEFAULT_WATERMARK_DOMAIN = 'quranpulse.gangniaga.my'

export function getPosterTheme(themeId: PosterThemeId): PosterThemeConfig {
  return POSTER_THEMES.find((t) => t.id === themeId) || POSTER_THEMES[0]
}

/**
 * Pure word-wrap utility usable both in unit tests and as fallback when Canvas text metrics are unavailable.
 */
export function wrapTextByChars(text: string, maxCharsPerLine: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const limit = Math.max(8, Math.floor(maxCharsPerLine))
  const words = clean.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (!current) {
      current = word
      continue
    }
    if (current.length + 1 + word.length <= limit) {
      current = `${current} ${word}`
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

/**
 * Measure-aware canvas line wrapper supporting RTL Arabic and Latin scripts cleanly.
 */
function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const words = clean.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
    } else {
      lines.push(current)
      current = word
      if (lines.length >= maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  // If truncated, append ellipsis cleanly on last line
  const consumedWords = lines.join(' ').split(' ').length
  if (consumedWords < words.length && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]}…`
  }
  return lines
}

export function buildPosterShareCaption(options: Pick<VersePosterOptions, 'arabic' | 'translationMs' | 'reference' | 'dedication'>): string {
  const parts: string[] = [options.arabic.trim()]
  if (options.translationMs?.trim()) {
    parts.push(`"${options.translationMs.trim()}"`)
  }
  parts.push(`— ${options.reference.trim()}`)
  if (options.dedication?.trim()) {
    parts.push(options.dedication.trim())
  }
  parts.push(`Dikongsi melalui QuranPulse (${DEFAULT_WATERMARK_DOMAIN})`)
  return parts.join('\n\n')
}

export function buildWhatsAppShareUrl(caption: string): string {
  return `https://wa.me/?text=${encodeURIComponent(caption)}`
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !src) {
      resolve(null)
      return
    }
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawIslamicGeometricBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeColor: string
) {
  ctx.save()
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 1.4
  const step = 136
  for (let x = -step / 2; x <= width + step; x += step) {
    for (let y = -step / 2; y <= height + step; y += step) {
      const r = 34
      // 8-point Rub el Hizb inspired geometric star (two rotated squares)
      ctx.save()
      ctx.translate(x, y)
      ctx.strokeRect(-r / 2, -r / 2, r, r)
      ctx.rotate(Math.PI / 4)
      ctx.strokeRect(-r / 2, -r / 2, r, r)
      ctx.restore()
    }
  }
  ctx.restore()
}

function drawFallbackBrandMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  accent: string
) {
  const r = size / 2
  ctx.save()
  ctx.translate(cx, cy)
  // Outer octagonal Rub el Hizb frame
  ctx.strokeStyle = accent
  ctx.lineWidth = Math.max(2, size * 0.065)
  ctx.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36)
  ctx.save()
  ctx.rotate(Math.PI / 4)
  ctx.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36)
  ctx.restore()
  // Inner Nadi 60 heartbeat pulse line
  ctx.beginPath()
  ctx.moveTo(-r * 0.42, 0)
  ctx.lineTo(-r * 0.18, 0)
  ctx.lineTo(-r * 0.06, -r * 0.28)
  ctx.lineTo(r * 0.08, r * 0.24)
  ctx.lineTo(r * 0.2, 0)
  ctx.lineTo(r * 0.42, 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

function drawPulseDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfWidth: number,
  accent: string
) {
  ctx.save()
  ctx.strokeStyle = accent
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.72
  ctx.beginPath()
  ctx.moveTo(cx - halfWidth, y)
  ctx.lineTo(cx - 28, y)
  ctx.lineTo(cx - 14, y - 12)
  ctx.lineTo(cx, y + 12)
  ctx.lineTo(cx + 14, y - 8)
  ctx.lineTo(cx + 26, y)
  ctx.lineTo(cx + halfWidth, y)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.restore()
}

/**
 * Renders a high-resolution QuranPulse branded poster onto an HTML5 Canvas.
 * Always embeds the official QURANPULSE watermark (logo mark + wordmark + domain).
 */
export async function renderVersePosterToCanvas(
  canvas: HTMLCanvasElement,
  options: VersePosterOptions
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      // Proceed with fallback fonts if font loading throws
    }
  }

  const aspect = POSTER_ASPECTS[options.aspect]
  const theme = getPosterTheme(options.themeId)
  const { width, height, topSafePx, bottomSafePx } = aspect

  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, theme.bgStart)
  grad.addColorStop(0.52, theme.bgMid)
  grad.addColorStop(1, theme.bgEnd)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // 2. Optional user background image with automatic contrast scrim
  if (options.customBackgroundUrl) {
    const bgImg = await loadImageSafe(options.customBackgroundUrl)
    if (bgImg) {
      const scale = Math.max(width / bgImg.width, height / bgImg.height)
      const drawW = bgImg.width * scale
      const drawH = bgImg.height * scale
      const dx = (width - drawW) / 2
      const dy = (height - drawH) / 2
      ctx.drawImage(bgImg, dx, dy, drawW, drawH)

      // Dark readability overlay (48% -> 62% gradient scrim)
      const scrim = ctx.createLinearGradient(0, 0, 0, height)
      scrim.addColorStop(0, 'rgba(0, 0, 0, 0.56)')
      scrim.addColorStop(0.5, 'rgba(0, 0, 0, 0.46)')
      scrim.addColorStop(1, 'rgba(0, 0, 0, 0.68)')
      ctx.fillStyle = scrim
      ctx.fillRect(0, 0, width, height)
    }
  } else {
    // Radial warm accent glow in center
    const glow = ctx.createRadialGradient(width / 2, height * 0.44, 20, width / 2, height * 0.44, width * 0.68)
    glow.addColorStop(0, theme.accentSoft)
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.save()
    ctx.globalAlpha = theme.isLight ? 0.22 : 0.34
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)
    ctx.restore()

    drawIslamicGeometricBackdrop(ctx, width, height, theme.patternColor)
  }

  // Subtle background center watermark emblem (very low opacity for elegance)
  const logoImg = await loadImageSafe('/brand/qp-mark.svg')
  ctx.save()
  ctx.globalAlpha = options.customBackgroundUrl ? 0.06 : 0.055
  if (logoImg) {
    const wmSize = Math.round(width * 0.52)
    ctx.drawImage(logoImg, (width - wmSize) / 2, (height - wmSize) / 2, wmSize, wmSize)
  } else {
    drawFallbackBrandMark(ctx, width / 2, height / 2, Math.round(width * 0.46), theme.accent)
  }
  ctx.restore()

  // 3. Double architectural frame inside canvas margin
  const frameInset = 44
  ctx.save()
  ctx.strokeStyle = options.customBackgroundUrl ? 'rgba(212, 175, 55, 0.48)' : theme.accentSoft
  ctx.lineWidth = 2
  drawRoundedRect(ctx, frameInset, frameInset, width - frameInset * 2, height - frameInset * 2, 34)
  ctx.stroke()

  ctx.globalAlpha = 0.45
  ctx.lineWidth = 1
  drawRoundedRect(ctx, frameInset + 12, frameInset + 12, width - (frameInset + 12) * 2, height - (frameInset + 12) * 2, 26)
  ctx.stroke()
  ctx.restore()

  // Effective colors when user uploads a custom photo (force light readable text on dark scrim)
  const useLightText = Boolean(options.customBackgroundUrl) || !theme.isLight
  const arabicColor = useLightText ? '#FAF6EB' : theme.arabicColor
  const bodyColor = useLightText ? '#F4F4F5' : theme.textColor
  const mutedColor = useLightText ? '#D4D4D8' : theme.mutedColor
  const accentColor = options.customBackgroundUrl ? '#D4AF37' : theme.accent
  const panelFill = options.customBackgroundUrl ? 'rgba(8, 8, 10, 0.56)' : theme.panelBg

  // 4. Safe content box
  const contentTop = topSafePx
  const contentBottom = height - bottomSafePx
  const contentHeight = Math.max(420, contentBottom - contentTop)
  const contentLeft = 96
  const contentWidth = width - contentLeft * 2

  // Frosted card container behind verse text
  ctx.save()
  ctx.fillStyle = panelFill
  drawRoundedRect(ctx, contentLeft - 24, contentTop, contentWidth + 48, contentHeight, 32)
  ctx.fill()
  ctx.strokeStyle = options.customBackgroundUrl ? 'rgba(212, 175, 55, 0.34)' : theme.accentSoft
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()

  // 5. Eyebrow pill at top of card
  const eyebrowText = (options.eyebrow || 'AYAT AL-QURAN').toUpperCase()
  ctx.save()
  ctx.font = '700 22px Outfit, Geist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const pillW = Math.min(contentWidth - 40, ctx.measureText(eyebrowText).width + 64)
  const pillY = contentTop + 56
  ctx.fillStyle = useLightText ? 'rgba(212, 175, 55, 0.14)' : 'rgba(154, 103, 0, 0.12)'
  drawRoundedRect(ctx, (width - pillW) / 2, pillY - 22, pillW, 44, 22)
  ctx.fill()
  ctx.strokeStyle = accentColor
  ctx.globalAlpha = 0.5
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = accentColor
  ctx.fillText(eyebrowText, width / 2, pillY + 1)
  ctx.restore()

  // 6. Auto-scale Arabic & translation fonts to fit safely inside card
  const scaleFactor = options.fontScale === 'sm' ? 0.86 : options.fontScale === 'lg' ? 1.14 : 1
  const textLen = options.arabic.trim().length
  const lengthAdjust = textLen > 260 ? 0.72 : textLen > 160 ? 0.84 : textLen > 95 ? 0.92 : 1
  const baseArabicSize = (options.aspect === 'story' ? 60 : options.aspect === 'portrait' ? 54 : 48) * scaleFactor * lengthAdjust
  const arabicFontSize = Math.max(30, Math.min(72, Math.round(baseArabicSize)))
  const arabicLineHeight = Math.round(arabicFontSize * 1.95)

  const msFontSize = Math.max(22, Math.min(34, Math.round((options.aspect === 'story' ? 30 : 26) * scaleFactor * (lengthAdjust < 0.85 ? 0.9 : 1))))
  const msLineHeight = Math.round(msFontSize * 1.52)

  const enFontSize = Math.max(19, Math.min(26, Math.round(msFontSize * 0.82)))
  const enLineHeight = Math.round(enFontSize * 1.48)

  const innerTextWidth = contentWidth - 44

  // Measure lines
  ctx.save()
  ctx.direction = 'rtl'
  ctx.font = `700 ${arabicFontSize}px Amiri, "Noto Naskh Arabic", "Traditional Arabic", serif`
  const arabicLines = wrapCanvasLines(ctx, options.arabic, innerTextWidth, options.aspect === 'story' ? 9 : 6)
  ctx.restore()

  let msLines: string[] = []
  if (options.showTranslationMs && options.translationMs?.trim()) {
    ctx.save()
    ctx.direction = 'ltr'
    ctx.font = `500 ${msFontSize}px Geist, Outfit, system-ui, sans-serif`
    msLines = wrapCanvasLines(ctx, `“${options.translationMs.trim()}”`, innerTextWidth, options.aspect === 'story' ? 7 : 4)
    ctx.restore()
  }

  let enLines: string[] = []
  if (options.showTranslationEn && options.translationEn?.trim()) {
    ctx.save()
    ctx.direction = 'ltr'
    ctx.font = `italic 400 ${enFontSize}px Geist, Outfit, system-ui, sans-serif`
    enLines = wrapCanvasLines(ctx, options.translationEn.trim(), innerTextWidth, 3)
    ctx.restore()
  }

  // Compute total vertical stack height and center vertically inside card safe region
  const blockTopLimit = pillY + 56
  const refBlockHeight = options.dedication?.trim() ? 104 : 64
  const blockBottomLimit = contentBottom - refBlockHeight - 28
  const availableStackH = Math.max(200, blockBottomLimit - blockTopLimit)

  const arabicBlockH = arabicLines.length * arabicLineHeight
  const dividerH = msLines.length > 0 || enLines.length > 0 ? 44 : 0
  const msBlockH = msLines.length * msLineHeight
  const enGap = msLines.length > 0 && enLines.length > 0 ? 18 : 0
  const enBlockH = enLines.length * enLineHeight
  const totalStackH = arabicBlockH + dividerH + msBlockH + enGap + enBlockH

  let cursorY = blockTopLimit + Math.max(0, (availableStackH - totalStackH) / 2)

  // Draw Arabic text (RTL centered with generous line-height for tashkeel)
  ctx.save()
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = arabicColor
  ctx.font = `700 ${arabicFontSize}px Amiri, "Noto Naskh Arabic", "Traditional Arabic", serif`
  for (const line of arabicLines) {
    cursorY += arabicLineHeight / 2
    ctx.fillText(line, width / 2, cursorY)
    cursorY += arabicLineHeight / 2
  }
  ctx.restore()

  // Pulse divider between Arabic and translation
  if (dividerH > 0) {
    drawPulseDivider(ctx, width / 2, cursorY + dividerH / 2, 130, accentColor)
    cursorY += dividerH
  }

  // Draw Malay translation
  if (msLines.length > 0) {
    ctx.save()
    ctx.direction = 'ltr'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = bodyColor
    ctx.font = `500 ${msFontSize}px Geist, Outfit, system-ui, sans-serif`
    for (const line of msLines) {
      cursorY += msLineHeight / 2
      ctx.fillText(line, width / 2, cursorY)
      cursorY += msLineHeight / 2
    }
    ctx.restore()
  }

  // Draw optional English translation
  if (enLines.length > 0) {
    cursorY += enGap
    ctx.save()
    ctx.direction = 'ltr'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = mutedColor
    ctx.font = `italic 400 ${enFontSize}px Geist, Outfit, system-ui, sans-serif`
    for (const line of enLines) {
      cursorY += enLineHeight / 2
      ctx.fillText(line, width / 2, cursorY)
      cursorY += enLineHeight / 2
    }
    ctx.restore()
  }

  // 7. Reference & Optional Dedication inside bottom of card
  const refY = contentBottom - (options.dedication?.trim() ? 78 : 44)
  ctx.save()
  ctx.direction = 'ltr'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = accentColor
  ctx.font = '700 25px Outfit, Geist, system-ui, sans-serif'
  ctx.fillText(`— ${options.reference.trim()} —`, width / 2, refY)

  if (options.dedication?.trim()) {
    ctx.fillStyle = mutedColor
    ctx.font = '500 21px Geist, Outfit, system-ui, sans-serif'
    const ded = options.dedication.trim().slice(0, 72)
    ctx.fillText(ded, width / 2, refY + 36)
  }
  ctx.restore()

  // 8. MANDATORY OFFICIAL QURANPULSE WATERMARK BAR (Always Rendered)
  const wmCenterY =
    options.aspect === 'story'
      ? Math.min(height - 155, contentBottom + 108)
      : height - 86

  ctx.save()
  const pillWidth = 540
  const pillHeight = 82
  ctx.fillStyle = useLightText ? 'rgba(0, 0, 0, 0.52)' : 'rgba(255, 252, 245, 0.82)'
  drawRoundedRect(ctx, (width - pillWidth) / 2, wmCenterY - pillHeight / 2, pillWidth, pillHeight, 41)
  ctx.fill()
  ctx.strokeStyle = accentColor
  ctx.globalAlpha = 0.45
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.globalAlpha = 1

  const logoSize = 48
  const logoX = (width - pillWidth) / 2 + 26
  const logoY = wmCenterY - logoSize / 2
  if (logoImg) {
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize)
  } else {
    drawFallbackBrandMark(ctx, logoX + logoSize / 2, wmCenterY, logoSize, accentColor)
  }

  // Brand lockup text: QURAN PULSE · نبض القرآن + domain
  const textX = logoX + logoSize + 18
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '800 24px Outfit, Geist, system-ui, sans-serif'
  ctx.fillStyle = useLightText ? '#F4F4F5' : '#18181B'
  const quranWord = 'QURAN '
  ctx.fillText(quranWord, textX, wmCenterY - 2)
  const quranW = ctx.measureText(quranWord).width
  ctx.fillStyle = accentColor
  ctx.fillText('PULSE', textX + quranW, wmCenterY - 2)

  // Arabic brand subtitle
  const pulseW = ctx.measureText('PULSE').width
  ctx.font = '600 20px "Reem Kufi", Amiri, serif'
  ctx.fillStyle = mutedColor
  ctx.fillText('·  نبض القرآن', textX + quranW + pulseW + 12, wmCenterY - 2)

  // Domain watermark line
  ctx.font = '500 17px "Geist Mono", ui-monospace, monospace'
  ctx.fillStyle = mutedColor
  ctx.fillText(options.watermarkDomain || DEFAULT_WATERMARK_DOMAIN, textX, wmCenterY + 23)
  ctx.restore()
}

export async function exportCanvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0)
  })
}
