import { GithubIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'

const GITHUB_REPO_URL = 'https://github.com/JefteMedeiros/chart-br'

export function AppFooter() {
  return (
    <footer className="border-t border-subtle bg-surface/60 transition-colors">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-muted sm:px-8">
        <span>Chart BR · Uso não comercial para simuladores de voo</span>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-secondary transition-colors hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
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
