import Image from 'next/image'
import { cn } from '@/lib/utils'

export interface BrandMarkProps {
  size?: number
  variant?: 'mark' | 'icon'
  showWordmark?: boolean
  showArabic?: boolean
  className?: string
  priority?: boolean
}

export function BrandMark({
  size = 36,
  variant = 'mark',
  showWordmark = false,
  showArabic = false,
  className,
  priority = false,
}: BrandMarkProps) {
  const src = variant === 'icon' ? '/brand/qp-icon.svg' : '/brand/qp-mark.svg'

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <Image
        src={src}
        alt="QuranPulse"
        width={size}
        height={size}
        priority={priority}
        unoptimized
        className="shrink-0 object-contain"
        style={{ width: size, height: size }}
      />
      {(showWordmark || showArabic) && (
        <span className="flex flex-col leading-none">
          {showWordmark && (
            <span className="font-logo text-base font-bold tracking-[-0.02em] text-[#F4F4F5]">
              QURAN<span className="text-[var(--qp-gold)]">PULSE</span>
            </span>
          )}
          {showArabic && (
            <span
              dir="rtl"
              className="font-kufi mt-0.5 text-[11px] font-semibold text-[#F3E5AB]/80"
            >
              نبض القرآن
            </span>
          )}
        </span>
      )}
    </span>
  )
}
