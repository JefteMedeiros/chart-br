import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent bg-clip-padding text-sm leading-5 font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:border-accent-primary focus-visible:shadow-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-status-danger [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'border-accent-primary bg-accent-primary text-accent-on-primary hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:shadow-none',
        outline:
          'border-strong bg-surface text-primary hover:bg-surface-subtle disabled:border-subtle disabled:text-muted disabled:hover:bg-surface',
        secondary:
          'border-subtle bg-surface-subtle text-primary hover:border-strong',
        ghost:
          'text-secondary hover:bg-surface-subtle hover:text-primary',
        destructive:
          'bg-status-danger/10 text-status-danger hover:bg-status-danger/20',
        link: 'text-accent-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'px-4 py-2 text-sm leading-5',
        xs: 'rounded-sm px-2 py-1 text-xs leading-4',
        sm: 'px-3 py-1.5 text-xs leading-4',
        lg: 'px-5 py-3 text-sm leading-5',
        icon: 'size-8',
        'icon-xs': 'size-6 rounded-sm',
        'icon-sm': 'size-7 rounded-sm',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
