import { useId } from 'react'
import { cn } from '@/lib/utils'

interface BrandIconProps {
  className?: string
}

export function BrandIcon({ className }: BrandIconProps) {
  const clipId = useId()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="512" height="512" rx="112" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="512" height="512" fill="#1D2026" />
        <rect width="512" height="256" fill="#FFFFFF" fillOpacity="0.045" />
        <rect x="72" y="56" width="260" height="20" rx="10" fill="#1EA855" />
        <rect x="352" y="56" width="88" height="20" rx="10" fill="#FACC15" />
        <g fill="#F6F5F0" transform="translate(-21 0)">
          <path d="M98 136h90c42 0 68 22 68 58 0 24-12 42-34 50 26 8 40 28 40 56 0 40-30 66-76 66H98V136zm46 40v54h40c18 0 28-10 28-27s-10-27-28-27h-40zm0 92v58h44c20 0 32-11 32-29s-12-29-32-29h-44z" />
          <path d="M286 136h92c44 0 72 25 72 66 0 29-15 51-40 60l46 104h-50l-40-96h-34v96h-46V136zm46 40v62h42c20 0 32-12 32-31s-12-31-32-31h-42z" />
        </g>
        <rect y="252" width="512" height="8" fill="#0D0F13" />
        <rect x="20" y="232" width="16" height="48" rx="6" fill="#323742" />
        <rect x="476" y="232" width="16" height="48" rx="6" fill="#323742" />
        <rect x="72" y="424" width="112" height="12" rx="6" fill="#323742" />
        <rect x="200" y="424" width="56" height="12" rx="6" fill="#323742" />
        <polygon points="440,402 382,422 407,435 420,460" fill="#5B9BF5" />
      </g>
      <rect
        x="6"
        y="6"
        width="500"
        height="500"
        rx="106"
        stroke="#323742"
        strokeWidth="12"
      />
    </svg>
  )
}
