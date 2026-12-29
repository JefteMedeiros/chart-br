import { GithubIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from '@/lib/utils'

const GITHUB_REPO_URL = 'https://github.com/JefteMedeiros/chart-br'

interface AppFooterProps {
  maxWidth?: '5xl' | '6xl'
}

export function AppFooter({ maxWidth = '5xl' }: AppFooterProps) {
  return (
    <footer className="relative z-10 border-t border-subtle bg-surface transition-colors">
      <div
        className={cn(
          'mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 text-xs leading-relaxed text-muted sm:px-8 sm:py-4',
          maxWidth === '6xl' ? 'max-w-6xl' : 'max-w-5xl',
        )}
      >
        <span>Chart BR · Uso não comercial para simuladores de voo</span>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="-ml-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-secondary transition-colors hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:shadow-focus-ring sm:ml-0"
        >
          <HugeiconsIcon
            icon={GithubIcon}
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>GitHub</span>
        </a>
      </div>
    </footer>
  )
}
