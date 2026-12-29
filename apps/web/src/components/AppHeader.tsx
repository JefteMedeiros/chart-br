import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { BrandIcon } from '@/components/BrandIcon'
import { PwaInstallButton } from '@/components/PwaInstallButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'

const WORDMARK_GROUPS = [
  ['C', 'H', 'A', 'R', 'T'],
  ['B', 'R'],
] as const

interface AppHeaderProps {
  maxWidth?: '5xl' | '6xl'
  rightOfThemeToggle?: ReactNode
}

export function AppHeader({
  maxWidth = '5xl',
  rightOfThemeToggle,
}: AppHeaderProps) {
  return (
    <header className="relative z-10 border-b border-subtle bg-surface transition-colors">
      <div aria-hidden="true" className="flex h-[3px] w-full">
        <span className="flex-[58] bg-brand-strip-green" />
        <span className="flex-[20] bg-brand-strip-gold" />
        <span className="flex-[22] bg-brand-strip-blue" />
      </div>
      <div
        className={cn(
          'mx-auto flex min-h-14 flex-nowrap items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-8',
          maxWidth === '6xl' ? 'max-w-6xl' : 'max-w-5xl',
        )}
      >
        <Link
          to="/"
          aria-label="Chart BR"
          className="inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:shadow-focus-ring"
        >
          <BrandIcon className="size-8 sm:hidden" />
          <span
            aria-hidden="true"
            className="hidden items-center gap-1.5 sm:inline-flex"
          >
            {WORDMARK_GROUPS.map((group, groupIndex) => (
              <span
                key={groupIndex}
                className="inline-flex items-center gap-[3px]"
              >
                {group.map((letter, letterIndex) => (
                  <span
                    key={`${groupIndex}-${letterIndex}`}
                    className="font-board relative inline-flex h-7 w-[22px] items-center justify-center overflow-hidden rounded-[4px] border border-flap bg-flap text-[19px] leading-none font-semibold text-flap uppercase select-none"
                  >
                    <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/[0.05]" />
                    <span className="relative">{letter}</span>
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-flap-seam" />
                  </span>
                ))}
              </span>
            ))}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PwaInstallButton />
          <ThemeToggle />
          {rightOfThemeToggle}
        </div>
      </div>
    </header>
  )
}
