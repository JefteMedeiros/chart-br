import { zodResolver } from '@hookform/resolvers/zod'
import {
  AirplaneLanding01Icon,
  AirplaneTakeOff01Icon,
  HistoryIcon,
  Route02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import {
  readRecentAirports,
  saveRecentAirports,
  type RecentAirport,
} from '@/lib/recent-airports'
import { cn } from '@/lib/utils'

const ICAO_REGEX = /^[A-Z]{4}$/

const optionalIcaoField = z
  .string()
  .trim()
  .toUpperCase()
  .refine(
    (value) => value === '' || ICAO_REGEX.test(value),
    'Código ICAO inválido (4 letras)',
  )

const flightRouteSchema = z.object({
  origin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(ICAO_REGEX, 'Informe o ICAO de origem (4 letras)'),
  destination: optionalIcaoField,
  alternate: optionalIcaoField,
})

type FlightRouteFormValues = z.infer<typeof flightRouteSchema>

interface SelectedRoute {
  origin: string
  destination?: string
  alternate?: string
}

export const Route = createFileRoute('/')({
  component: HomeRoute,
})

function HomeRoute() {
  const [recentAirports, setRecentAirports] =
    useState<RecentAirport[]>(readRecentAirports)
  const [selectedRoute, setSelectedRoute] = useState<SelectedRoute | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    setValue,
    formState: { errors },
  } = useForm<FlightRouteFormValues>({
    resolver: zodResolver(flightRouteSchema),
    defaultValues: {
      origin: '',
      destination: '',
      alternate: '',
    },
  })

  const openRoute = (route: SelectedRoute) => {
    const icaos = [route.origin, route.destination, route.alternate].filter(
      (code): code is string => Boolean(code),
    )
    setRecentAirports((current) => saveRecentAirports(current, icaos))
    setSelectedRoute(route)
  }

  const onSubmit = (data: FlightRouteFormValues) => {
    openRoute({
      origin: data.origin,
      destination: data.destination || undefined,
      alternate: data.alternate || undefined,
    })
  }

  const handleClear = () => {
    reset({
      origin: '',
      destination: '',
      alternate: '',
    })
    setSelectedRoute(null)
    setFocus('origin')
  }

  const handleSelectRecent = (airport: RecentAirport) => {
    setValue('origin', airport.icao, {
      shouldValidate: true,
      shouldDirty: true,
    })
    setFocus('origin')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-5 py-12 sm:px-8">
        <section aria-label="Início da busca" className="flex flex-col gap-1.5">
          <h1 className="font-display text-[30px] leading-[1.2] font-semibold tracking-[-0.02em] text-primary sm:text-[36px]">
            Para onde você quer voar hoje?
          </h1>
          <p className="text-sm leading-5 text-secondary">
            Informe um aeródromo para consulta rápida ou defina origem, destino
            e alternativo para abri-los juntos.
          </p>
        </section>

        <section
          aria-label="Aeródromos do voo"
          className="overflow-hidden rounded-xl border border-subtle bg-surface shadow-card transition-colors"
        >
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-4 p-6"
          >
            <div className="grid grid-cols-12 gap-4">
              {/* Origin */}
              <div className="col-span-12 sm:col-span-4">
                <label
                  htmlFor="origin-input"
                  className="flex w-full flex-col gap-1"
                >
                  <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase">
                    DEP · Origem
                  </span>
                  <div className="relative flex items-center">
                    <HugeiconsIcon
                      icon={AirplaneTakeOff01Icon}
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 text-accent-primary"
                    />
                    <input
                      id="origin-input"
                      type="text"
                      maxLength={4}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Ex: SBGR"
                      aria-invalid={Boolean(errors.origin)}
                      aria-describedby={
                        errors.origin ? 'origin-error' : undefined
                      }
                      {...register('origin')}
                      className={cn(
                        'w-full rounded-md border bg-surface py-3 pr-3 pl-9 font-mono tabular-data text-[13px] leading-[18px] font-semibold tracking-[0.5px] text-primary uppercase transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring',
                        errors.origin ? 'border-status-danger' : 'border-strong',
                      )}
                    />
                  </div>
                </label>
                {errors.origin ? (
                  <p
                    id="origin-error"
                    role="alert"
                    className="mt-1 text-xs text-status-danger"
                  >
                    {errors.origin.message}
                  </p>
                ) : null}
              </div>

              {/* Destination */}
              <div className="col-span-12 sm:col-span-4">
                <label
                  htmlFor="dest-input"
                  className="flex w-full flex-col gap-1"
                >
                  <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase">
                    DEST · Opcional
                  </span>
                  <div className="relative flex items-center">
                    <HugeiconsIcon
                      icon={AirplaneLanding01Icon}
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 text-secondary"
                    />
                    <input
                      id="dest-input"
                      type="text"
                      maxLength={4}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Ex: SBGL"
                      aria-invalid={Boolean(errors.destination)}
                      aria-describedby={
                        errors.destination ? 'dest-error' : undefined
                      }
                      {...register('destination')}
                      className={cn(
                        'w-full rounded-md border bg-surface py-3 pr-3 pl-9 font-mono tabular-data text-[13px] leading-[18px] font-semibold tracking-[0.5px] text-primary uppercase transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring',
                        errors.destination
                          ? 'border-status-danger'
                          : 'border-strong',
                      )}
                    />
                  </div>
                </label>
                {errors.destination ? (
                  <p
                    id="dest-error"
                    role="alert"
                    className="mt-1 text-xs text-status-danger"
                  >
                    {errors.destination.message}
                  </p>
                ) : null}
              </div>

              {/* Alternate */}
              <div className="col-span-12 sm:col-span-4">
                <label
                  htmlFor="alt-input"
                  className="flex w-full flex-col gap-1"
                >
                  <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary uppercase">
                    ALTN · Opcional
                  </span>
                  <div className="relative flex items-center">
                    <HugeiconsIcon
                      icon={Route02Icon}
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 text-secondary"
                    />
                    <input
                      id="alt-input"
                      type="text"
                      maxLength={4}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Ex: SBRJ"
                      aria-invalid={Boolean(errors.alternate)}
                      aria-describedby={
                        errors.alternate ? 'alt-error' : undefined
                      }
                      {...register('alternate')}
                      className={cn(
                        'w-full rounded-md border bg-surface py-3 pr-3 pl-9 font-mono tabular-data text-[13px] leading-[18px] font-semibold tracking-[0.5px] text-primary uppercase transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring',
                        errors.alternate
                          ? 'border-status-danger'
                          : 'border-strong',
                      )}
                    />
                  </div>
                </label>
                {errors.alternate ? (
                  <p
                    id="alt-error"
                    role="alert"
                    className="mt-1 text-xs text-status-danger"
                  >
                    {errors.alternate.message}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-subtle pt-4">
              {selectedRoute ? (
                <p
                  role="status"
                  className="mr-auto text-xs text-secondary"
                >
                  Selecionado:{' '}
                  <span className="font-mono tabular-data font-semibold text-primary">
                    {selectedRoute.origin}
                    {selectedRoute.destination
                      ? ` → ${selectedRoute.destination}`
                      : ''}
                    {selectedRoute.alternate
                      ? ` · ALTN ${selectedRoute.alternate}`
                      : ''}
                  </span>
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleClear}
                className="cursor-pointer rounded-md border border-strong bg-surface px-4 py-2 text-sm leading-5 font-medium text-primary transition-colors hover:bg-surface-subtle focus-visible:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
              >
                Limpar
              </button>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-accent-primary bg-accent-primary px-8 py-2 text-sm leading-5 font-medium text-accent-on-primary transition-colors hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
              >
                Buscar cartas
              </button>
            </div>
          </form>
        </section>

        {/* Recent Airports */}
        <section
          aria-label="Aeródromos recentes"
          className="flex flex-col gap-2"
        >
          <span className="inline-flex shrink-0 items-center gap-1 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
            <HugeiconsIcon
              icon={HistoryIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Aeródromos recentes</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {recentAirports.map((airport) => (
              <button
                key={airport.icao}
                type="button"
                onClick={() => handleSelectRecent(airport)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-subtle bg-surface px-3 py-1.5 transition-colors hover:border-strong hover:bg-surface-subtle focus-visible:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
              >
                <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-accent-primary">
                  {airport.icao}
                </span>
                {airport.name ? (
                  <>
                    <span className="text-muted" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[13px] leading-[18px] font-medium text-secondary">
                      {airport.name}
                    </span>
                  </>
                ) : null}
              </button>
            ))}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  )
}
