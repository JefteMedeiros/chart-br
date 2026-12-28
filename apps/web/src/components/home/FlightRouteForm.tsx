import {
  AirplaneLanding01Icon,
  AirplaneTakeOff01Icon,
  Route02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { FormEventHandler, RefObject } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import type {
  FlightRouteFormValues,
  RouteField,
} from '@/components/home/flight-route-form-schema'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface RouteFieldConfig {
  name: RouteField
  id: string
  errorId: string
  label: string
  placeholder: string
  icon: typeof AirplaneTakeOff01Icon
  iconClassName: string
}

const ROUTE_FIELD_CONFIGS: ReadonlyArray<RouteFieldConfig> = [
  {
    name: 'origin',
    id: 'origin-input',
    errorId: 'origin-error',
    label: 'DEP · Origem',
    placeholder: 'Ex: SBGR',
    icon: AirplaneTakeOff01Icon,
    iconClassName: 'text-accent-primary',
  },
  {
    name: 'destination',
    id: 'dest-input',
    errorId: 'dest-error',
    label: 'DEST · Opcional',
    placeholder: 'Ex: SBGL',
    icon: AirplaneLanding01Icon,
    iconClassName: 'text-secondary',
  },
  {
    name: 'alternate',
    id: 'alt-input',
    errorId: 'alt-error',
    label: 'ALTN · Opcional',
    placeholder: 'Ex: SBRJ',
    icon: Route02Icon,
    iconClassName: 'text-secondary',
  },
]

interface FlightRouteFormProps {
  register: UseFormRegister<FlightRouteFormValues>
  errors: FieldErrors<FlightRouteFormValues>
  hasAnyFormValue: boolean
  submitButtonRef: RefObject<HTMLButtonElement | null>
  onSubmit: FormEventHandler<HTMLFormElement>
  onClear: () => void
  onFieldFocus: (field: RouteField) => void
}

export function FlightRouteForm({
  register,
  errors,
  hasAnyFormValue,
  submitButtonRef,
  onSubmit,
  onClear,
  onFieldFocus,
}: FlightRouteFormProps) {
  return (
    <section
      aria-label="Aeródromos do voo"
      className="overflow-hidden rounded-xl border border-subtle bg-surface shadow-card transition-colors"
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 p-6">
        <div className="grid grid-cols-12 gap-4">
          {ROUTE_FIELD_CONFIGS.map((field) => {
            const error = errors[field.name]

            return (
              <Field
                key={field.name}
                data-invalid={Boolean(error) || undefined}
                className="col-span-12 sm:col-span-4"
              >
                <FieldLabel
                  htmlFor={field.id}
                  className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase"
                >
                  {field.label}
                </FieldLabel>
                <div className="relative flex items-center">
                  <HugeiconsIcon
                    icon={field.icon}
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute left-3',
                      field.iconClassName,
                    )}
                  />
                  <Input
                    id={field.id}
                    type="text"
                    maxLength={4}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? field.errorId : undefined}
                    onFocus={() => onFieldFocus(field.name)}
                    {...register(field.name)}
                    className="py-3 pr-3 pl-9 font-mono tabular-data text-[13px] leading-[18px] font-semibold tracking-[0.5px] uppercase"
                  />
                </div>
                <FieldError id={field.errorId} errors={[error]} />
              </Field>
            )
          })}
        </div>

        {/* Primary Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-subtle pt-4">
          <Button
            variant="outline"
            disabled={!hasAnyFormValue}
            onClick={onClear}
          >
            Limpar
          </Button>
          <Button
            ref={submitButtonRef}
            type="submit"
            className="px-8 focus:ring-2 focus:ring-accent-primary focus:ring-offset-2 focus:ring-offset-surface"
          >
            Buscar cartas
          </Button>
        </div>
      </form>
    </section>
  )
}
