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

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={
        isDark ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro'
      }
      className={cn(
        'border-subtle tracking-[0.2px] text-secondary hover:text-primary',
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
    </Button>
  )
}
