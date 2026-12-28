import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type NativeSelectProps = Omit<ComponentProps<'select'>, 'size'> & {
  size?: 'sm' | 'default'
}

function NativeSelect({
  className,
  size = 'default',
  ...props
}: NativeSelectProps) {
  return (
    <div
      className={cn(
        'group/native-select relative w-full has-[select:disabled]:opacity-60',
        className,
      )}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        className="flex w-full min-w-0 appearance-none items-center justify-between gap-1.5 rounded-md border border-strong bg-surface py-2 pr-9 pl-3.5 text-sm leading-5 text-primary transition-colors outline-none select-none focus:border-accent-primary focus:shadow-focus-ring aria-invalid:border-status-danger disabled:cursor-not-allowed disabled:border-subtle disabled:bg-surface-subtle/60 disabled:text-muted data-[size=sm]:py-1.5 data-[size=sm]:text-xs"
        {...props}
      />
      <HugeiconsIcon
        icon={ArrowDown01Icon}
        size={16}
        strokeWidth={1.8}
        aria-hidden="true"
        data-slot="native-select-icon"
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-secondary select-none"
      />
    </div>
  )
}

function NativeSelectOption({ ...props }: ComponentProps<'option'>) {
  return <option data-slot="native-select-option" {...props} />
}

function NativeSelectOptGroup({
  className,
  ...props
}: ComponentProps<'optgroup'>) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn(className)}
      {...props}
    />
  )
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption }
