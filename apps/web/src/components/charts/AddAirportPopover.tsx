import { zodResolver } from '@hookform/resolvers/zod'
import {
  Add01Icon,
  AirplaneLanding01Icon,
  Cancel01Icon,
  PinLocation01Icon,
  Route02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  ALTERNATE_MATCHES_DESTINATION_MESSAGE,
  findIcaoConflict,
  MAX_ADDITIONAL_AIRPORTS,
  type AddableAirportRole,
  type FlightAirport,
} from '@/components/charts/charts-workspace-helpers'
import { cn } from '@/lib/utils'

const ICAO_REGEX = /^[A-Z]{4}$/

const addAirportSchema = z.object({
  role: z
    .enum(['Destino', 'Alternativo', 'Adicional', ''])
    .refine((value): value is AddableAirportRole => value !== '', {
      message: 'Selecione a categoria do aeródromo',
    }),
  icao: z
    .string()
    .trim()
    .toUpperCase()
    .regex(ICAO_REGEX, 'Informe um ICAO válido (4 letras)'),
})

type AddAirportFormValues = z.input<typeof addAirportSchema>

interface RoleOption {
  value: AddableAirportRole
  label: string
  ariaLabel: string
  icon: typeof AirplaneLanding01Icon
}

const ROLE_OPTIONS: ReadonlyArray<RoleOption> = [
  {
    value: 'Destino',
    label: 'Destino',
    ariaLabel: 'Destino',
    icon: AirplaneLanding01Icon,
  },
  {
    value: 'Alternativo',
    label: 'ALTN',
    ariaLabel: 'Alternativo (ALTN)',
    icon: Route02Icon,
  },
  {
    value: 'Adicional',
    label: 'Adicional',
    ariaLabel: 'Adicional',
    icon: PinLocation01Icon,
  },
]

interface AddAirportPopoverProps {
  airports: ReadonlyArray<FlightAirport>
  hasDestination: boolean
  hasAlternate: boolean
  additionalCount: number
  onAddAirport: (icao: string, role: AddableAirportRole) => void
}

export function AddAirportPopover({
  airports,
  hasDestination,
  hasAlternate,
  additionalCount,
  onAddAirport,
}: AddAirportPopoverProps) {
  const [open, setOpen] = useState(false)

  const canAddDestination = !hasDestination
  const canAddAlternate = !hasAlternate
  const canAddAdditional = additionalCount < MAX_ADDITIONAL_AIRPORTS
  const canAddAny = canAddDestination || canAddAlternate || canAddAdditional

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<AddAirportFormValues>({
    resolver: zodResolver(addAirportSchema),
    defaultValues: {
      role: '',
      icao: '',
    },
  })

  const selectedRole = useWatch({ control, name: 'role' })

  const isRoleDisabled = (role: AddableAirportRole): boolean => {
    if (role === 'Destino') return hasDestination
    if (role === 'Alternativo') return hasAlternate
    return additionalCount >= MAX_ADDITIONAL_AIRPORTS
  }

  const getRoleStatusLabel = (role: AddableAirportRole): string => {
    if (role === 'Destino') {
      return hasDestination ? 'Definido' : 'Disponível'
    }
    if (role === 'Alternativo') {
      return hasAlternate ? 'Definido' : 'Disponível'
    }
    return `${additionalCount}/${MAX_ADDITIONAL_AIRPORTS}`
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      if (!canAddAny) {
        return
      }
      const availableRoles: AddableAirportRole[] = [
        ...(canAddDestination ? (['Destino'] as const) : []),
        ...(canAddAlternate ? (['Alternativo'] as const) : []),
        ...(canAddAdditional ? (['Adicional'] as const) : []),
      ]
      reset(
        {
          role: availableRoles.length === 1 ? availableRoles[0] : '',
          icao: '',
        },
        { keepFieldsRef: true },
      )
    }
    setOpen(nextOpen)
  }

  const handleSelectRole = (role: AddableAirportRole) => {
    if (isRoleDisabled(role)) {
      return
    }
    setValue('role', role, { shouldValidate: true, shouldDirty: true })
    setFocus('icao')
  }

  const onSubmit = (data: AddAirportFormValues) => {
    const role = data.role
    if (role === '' || isRoleDisabled(role)) {
      setError('role', {
        message: 'Selecione uma categoria disponível',
      })
      return
    }

    const code = data.icao.trim().toUpperCase()
    const conflict = findIcaoConflict(airports, code, role)
    if (conflict) {
      const isAlternateDestinationClash =
        (role === 'Alternativo' && conflict.role === 'Destino') ||
        (role === 'Destino' && conflict.role === 'Alternativo')
      setError('icao', {
        message: isAlternateDestinationClash
          ? ALTERNATE_MATCHES_DESTINATION_MESSAGE
          : `${code} já está neste voo`,
      })
      return
    }

    onAddAirport(code, role)
    setOpen(false)
    reset({ role: '', icao: '' }, { keepFieldsRef: true })
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        disabled={!canAddAny}
        aria-label="Adicionar aeródromo"
        title={
          canAddAny
            ? 'Adicionar aeródromo ao voo'
            : 'Limite atingido (Destino, ALTN e até 2 adicionais)'
        }
        render={
          <Button
            variant="outline"
            size="xs"
            className="min-h-8 gap-1 border-dashed px-2 tracking-[0.2px] text-secondary hover:border-accent-primary hover:bg-surface hover:text-accent-primary data-[popup-open]:border-accent-primary data-[popup-open]:text-accent-primary sm:min-h-0"
          />
        }
      >
        <HugeiconsIcon
          icon={Add01Icon}
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">Adicionar aeródromo</span>
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="w-[min(304px,calc(100vw-2rem))]"
      >
        <PopoverHeader>
          <PopoverTitle>Adicionar aeródromo</PopoverTitle>
          <PopoverClose
            aria-label="Fechar"
            render={<Button variant="ghost" size="icon-xs" />}
          >
            <HugeiconsIcon
              icon={Cancel01Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </PopoverClose>
        </PopoverHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-3.5"
        >
          {/* Category Selector */}
          <Field data-invalid={Boolean(errors.role) || undefined} className="gap-1.5">
            <span
              id="add-airport-role-label"
              className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase"
            >
              Categoria
            </span>
            <div
              role="radiogroup"
              aria-labelledby="add-airport-role-label"
              aria-describedby={
                errors.role ? 'add-airport-role-error' : undefined
              }
              className="grid grid-cols-3 gap-1.5"
            >
              {ROLE_OPTIONS.map((option) => {
                const disabled = isRoleDisabled(option.value)
                const isSelected = selectedRole === option.value && !disabled
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={option.ariaLabel}
                    disabled={disabled}
                    onClick={() => handleSelectRole(option.value)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                      disabled
                        ? 'cursor-not-allowed border-subtle bg-surface-subtle/60 text-muted opacity-60'
                        : isSelected
                          ? 'cursor-pointer border-accent-primary bg-accent-primary-soft text-accent-primary'
                          : 'cursor-pointer border-subtle bg-surface text-primary hover:border-strong hover:bg-surface-subtle',
                    )}
                  >
                    <HugeiconsIcon
                      icon={option.icon}
                      size={16}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span className="text-xs leading-4 font-semibold">
                      {option.label}
                    </span>
                    <span
                      className={cn(
                        'font-mono tabular-data text-[10px] leading-3 font-medium',
                        isSelected ? 'text-accent-primary' : 'text-muted',
                      )}
                    >
                      {getRoleStatusLabel(option.value)}
                    </span>
                  </button>
                )
              })}
            </div>
            <FieldError id="add-airport-role-error" errors={[errors.role]} />
          </Field>

          {/* ICAO Input */}
          <Field data-invalid={Boolean(errors.icao) || undefined}>
            <FieldLabel
              htmlFor="add-airport-icao-input"
              className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase"
            >
              Código ICAO
            </FieldLabel>
            <Input
              id="add-airport-icao-input"
              type="text"
              maxLength={4}
              autoComplete="off"
              autoCapitalize="characters"
              enterKeyHint="done"
              spellCheck={false}
              placeholder="Ex: SBKP"
              aria-invalid={Boolean(errors.icao)}
              aria-describedby={
                errors.icao ? 'add-airport-icao-error' : undefined
              }
              {...register('icao')}
              className="font-mono tabular-data text-base leading-5 font-semibold tracking-[0.65px] uppercase sm:text-xs sm:leading-4"
            />
            <FieldError id="add-airport-icao-error" errors={[errors.icao]} />
          </Field>

          {/* Actions */}
          <div className="flex items-center justify-end gap-1.5 border-t border-subtle pt-3">
            <PopoverClose render={<Button variant="outline" size="xs" className="px-2.5 py-1.5" />}>
              Cancelar
            </PopoverClose>
            <Button type="submit" size="xs" className="px-3 py-1.5">
              Adicionar
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
