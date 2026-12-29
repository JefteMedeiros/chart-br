import { Input as InputPrimitive } from '@base-ui/react/input'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'w-full min-w-0 rounded-md border border-strong bg-surface px-3 py-2 text-sm leading-5 text-primary transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring aria-invalid:border-status-danger disabled:cursor-not-allowed disabled:border-subtle disabled:bg-surface-subtle/60 disabled:text-muted disabled:opacity-60',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
