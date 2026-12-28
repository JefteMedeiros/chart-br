import { Link } from '@tanstack/react-router'
import { ThemeToggle } from '@/components/ThemeToggle'

const WORDMARK_GROUPS = [
  ['C', 'H', 'A', 'R', 'T'],
  ['B', 'R'],
] as const

export function AppHeader() {
  return (
    <header className="h-14 border-b border-subtle bg-surface transition-colors">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          to="/"
          aria-label="Chart BR"
          className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:shadow-focus-ring"
        >
          <span aria-hidden="true" className="inline-flex items-center gap-1.5">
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

        <ThemeToggle />
      </div>
    </header>
  )
}
