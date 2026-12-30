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
  onFieldChange: (field: RouteField) => void
}

export function FlightRouteForm({
  register,
  errors,
  hasAnyFormValue,
  submitButtonRef,
  onSubmit,
  onClear,
  onFieldFocus,
  onFieldChange,
}: FlightRouteFormProps) {
  return (
    <section
      aria-label="Aeródromos do voo"
      className="overflow-hidden rounded-xl border border-subtle bg-surface shadow-card transition-colors"
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-3.5 p-4 sm:gap-4 sm:p-6"
      >
        <div className="grid grid-cols-12 gap-3 sm:gap-4">
          {ROUTE_FIELD_CONFIGS.map((field) => {
            const error = errors[field.name]
            const isPrimaryField = field.name === 'origin'

            return (
              <Field
                key={field.name}
                data-invalid={Boolean(error) || undefined}
                className={cn(
                  'min-w-0',
                  isPrimaryField
                    ? 'col-span-12 sm:col-span-4'
                    : 'col-span-6 sm:col-span-4',
                )}
              >
                <FieldLabel
                  htmlFor={field.id}
                  className="font-mono tabular-data text-[11px] leading-4 font-semibold tracking-[0.45px] whitespace-nowrap text-secondary uppercase sm:text-xs sm:tracking-[0.65px]"
                >
                  {field.label}
                </FieldLabel>
                <div className="relative flex items-center">
                  <HugeiconsIcon
                    icon={field.icon}
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className={cn(
                      'pointer-events-none absolute left-2.5 sm:left-3',
                      field.iconClassName,
                    )}
                  />
                  <Input
                    id={field.id}
                    type="text"
                    maxLength={4}
                    autoComplete="off"
                    autoCapitalize="characters"
                    enterKeyHint="search"
                    spellCheck={false}
                    placeholder={field.placeholder}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? field.errorId : undefined}
                    onFocus={() => onFieldFocus(field.name)}
                    {...register(field.name, {
                      onChange: () => onFieldChange(field.name),
                    })}
                    className="h-11 py-2.5 pr-2.5 pl-8 font-mono tabular-data text-base leading-5 font-semibold tracking-[0.06em] uppercase placeholder:text-xs placeholder:tracking-[0.03em] sm:h-auto sm:py-3 sm:pr-3 sm:pl-9 sm:text-[13px] sm:leading-[18px] sm:tracking-[0.5px] sm:placeholder:text-[13px] sm:placeholder:tracking-[0.5px]"
                  />
                </div>
                <FieldError id={field.errorId} errors={[error]} />
              </Field>
            )
          })}
        </div>

        {/* Primary Actions */}
        <div className="flex items-center gap-2.5 border-t border-subtle pt-3.5 sm:justify-end sm:gap-2 sm:pt-4">
          <Button
            variant="outline"
            disabled={!hasAnyFormValue}
            onClick={onClear}
            className="h-11 px-4 sm:h-auto sm:py-2"
          >
            Limpar
          </Button>
          <Button
            ref={submitButtonRef}
            type="submit"
            className="h-11 flex-1 px-5 font-semibold focus:ring-2 focus:ring-accent-primary focus:ring-offset-2 focus:ring-offset-surface sm:h-auto sm:flex-none sm:px-8 sm:py-2 sm:font-medium"
          >
            Buscar cartas
          </Button>
        </div>
      </form>
    </section>
  )
}
