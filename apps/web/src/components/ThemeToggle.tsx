import { Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

interface ThemeToggleProps {
  className?: string
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={
        isDark ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'
      }
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-subtle bg-surface px-3 py-1.5 text-xs font-medium tracking-[0.2px] text-secondary transition-colors hover:bg-surface-subtle hover:text-primary focus-visible:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring',
        className,
      )}
    >
      <HugeiconsIcon
        icon={isDark ? Sun03Icon : Moon02Icon}
        size={16}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span>{isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
    </button>
  )
}
