import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-1.5 py-0.5 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'border-accent-primary bg-accent-primary text-accent-on-primary',
        secondary: 'border-subtle bg-surface-subtle text-primary',
        outline: 'border-subtle bg-surface text-primary',
        destructive: 'border-status-danger/30 bg-status-danger/10 text-status-danger',
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  },
)

function Badge({
  className,
  variant = 'outline',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props,
    ),
    render,
    state: {
      slot: 'badge',
      variant,
    },
  })
}

export { Badge, badgeVariants }
