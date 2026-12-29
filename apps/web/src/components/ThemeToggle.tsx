import { Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

interface ThemeToggleProps {
  className?: string
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const label = isDark
    ? 'Alternar para Modo Claro'
    : 'Alternar para Modo Escuro'

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={cn(
        'size-9 border-subtle px-0 tracking-[0.2px] text-secondary hover:text-primary sm:h-auto sm:w-auto sm:px-3 sm:py-1.5',
        className,
      )}
    >
      <HugeiconsIcon
        icon={isDark ? Sun03Icon : Moon02Icon}
        size={16}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">
        {isDark ? 'Modo Claro' : 'Modo Escuro'}
      </span>
    </Button>
  )
}
