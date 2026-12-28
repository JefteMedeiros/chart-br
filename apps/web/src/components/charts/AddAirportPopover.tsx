import { Popover } from '@base-ui/react/popover'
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
import {
  MAX_ADDITIONAL_AIRPORTS,
  type AddableAirportRole,
} from '@/lib/charts-mock'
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
  existingIcaos: ReadonlySet<string>
  hasDestination: boolean
  hasAlternate: boolean
  additionalCount: number
  onAddAirport: (icao: string, role: AddableAirportRole) => void
}

export function AddAirportPopover({
  existingIcaos,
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
      reset({
        role: availableRoles.length === 1 ? availableRoles[0] : '',
        icao: '',
      })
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
    if (existingIcaos.has(code)) {
      setError('icao', {
        message: `${code} já está neste voo`,
      })
      return
    }

    onAddAirport(code, role)
    setOpen(false)
    reset({ role: '', icao: '' })
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        disabled={!canAddAny}
        title={
          canAddAny
            ? 'Adicionar aeródromo ao voo'
            : 'Limite atingido (Destino, ALTN e até 2 adicionais)'
        }
        className={cn(
          'inline-flex cursor-pointer items-center gap-1 rounded-sm border border-dashed border-strong bg-surface px-2 py-1 text-xs leading-4 font-medium tracking-[0.2px] text-secondary transition-colors hover:border-accent-primary hover:text-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring',
          'data-[popup-open]:border-accent-primary data-[popup-open]:text-accent-primary',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-strong disabled:hover:text-secondary',
        )}
      >
        <HugeiconsIcon
          icon={Add01Icon}
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <span>Adicionar aeródromo</span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Popover.Popup className="w-[304px] rounded-lg border border-strong bg-surface p-4 shadow-floating outline-none transition-[opacity,transform] duration-150 ease-avionics data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-subtle pb-2.5">
              <Popover.Title className="text-sm leading-5 font-semibold text-primary">
                Adicionar aeródromo
              </Popover.Title>
              <Popover.Close
                aria-label="Fechar"
                className="inline-flex cursor-pointer items-center justify-center rounded-sm p-1 text-secondary transition-colors hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </Popover.Close>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-3.5"
            >
              {/* Category Selector */}
              <div className="flex flex-col gap-1.5">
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
                {errors.role ? (
                  <p
                    id="add-airport-role-error"
                    role="alert"
                    className="text-xs text-status-danger"
                  >
                    {errors.role.message}
                  </p>
                ) : null}
              </div>

              {/* ICAO Input */}
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="add-airport-icao-input"
                  className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase"
                >
                  Código ICAO
                </label>
                <input
                  id="add-airport-icao-input"
                  type="text"
                  maxLength={4}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Ex: SBKP"
                  aria-invalid={Boolean(errors.icao)}
                  aria-describedby={
                    errors.icao ? 'add-airport-icao-error' : undefined
                  }
                  {...register('icao')}
                  className={cn(
                    'w-full rounded-md border bg-surface px-3 py-2 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-primary uppercase transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring',
                    errors.icao ? 'border-status-danger' : 'border-strong',
                  )}
                />
                {errors.icao ? (
                  <p
                    id="add-airport-icao-error"
                    role="alert"
                    className="text-xs text-status-danger"
                  >
                    {errors.icao.message}
                  </p>
                ) : null}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-1.5 border-t border-subtle pt-3">
                <Popover.Close className="cursor-pointer rounded-sm border border-strong bg-surface px-2.5 py-1.5 text-xs leading-4 font-medium text-primary transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:shadow-focus-ring">
                  Cancelar
                </Popover.Close>
                <button
                  type="submit"
                  className="cursor-pointer rounded-sm border border-accent-primary bg-accent-primary px-3 py-1.5 text-xs leading-4 font-medium text-accent-on-primary transition-colors hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
