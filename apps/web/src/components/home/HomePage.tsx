import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { AvionicsBackdropCompass } from '@/components/AvionicsBackdropCompass'
import { FlightRouteForm } from '@/components/home/FlightRouteForm'
import {
  flightRouteSchema,
  resolveRecentSelection,
  type FlightRouteFormValues,
  type RouteField,
} from '@/components/home/flight-route-form-schema'
import { RecentAirportsSection } from '@/components/home/RecentAirportsSection'
import {
  chartsQueryOptions,
  DEFAULT_CHART_SPECIES,
  rotaerQueryOptions,
} from '@/lib/api/queries'
import { buildFlightAirports, saveFlightAirports } from '@/lib/flight-session'
import {
  clearRecentAirports,
  readRecentAirports,
  type RecentAirport,
} from '@/lib/recent-airports'
import { useIsDesktop } from '@/lib/use-is-desktop'

export function HomePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isDesktop = useIsDesktop()
  const [recentAirports, setRecentAirports] =
    useState<RecentAirport[]>(readRecentAirports)
  const [activeField, setActiveField] = useState<RouteField>('origin')
  const submitButtonRef = useRef<HTMLButtonElement>(null)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setFocus,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<FlightRouteFormValues>({
    resolver: zodResolver(flightRouteSchema),
    defaultValues: {
      origin: '',
      destination: '',
      alternate: '',
    },
  })

  const [originValue, destinationValue, alternateValue] = useWatch({
    control,
    name: ['origin', 'destination', 'alternate'],
  })
  const hasAnyFormValue = Boolean(
    originValue || destinationValue || alternateValue,
  )

  const onSubmit = (data: FlightRouteFormValues) => {
    const origin = data.origin
    const destination = data.destination || undefined
    const alternate = data.alternate || undefined

    saveFlightAirports(
      buildFlightAirports({
        origin,
        destination,
        alternate,
      }),
    )

    void queryClient.prefetchQuery(
      chartsQueryOptions(origin, DEFAULT_CHART_SPECIES),
    )
    void queryClient.prefetchQuery(rotaerQueryOptions(origin))
    void navigate({
      to: '/charts',
    })
  }

  // The ALTN ≠ DEST error lives on ALTN, so editing either field must refresh it
  const handleFieldChange = (field: RouteField) => {
    if (field !== 'origin' && errors.alternate) {
      void trigger('alternate')
    }
  }

  const handleClear = () => {
    reset(
      {
        origin: '',
        destination: '',
        alternate: '',
      },
      { keepFieldsRef: true },
    )
    setActiveField('origin')
    setFocus('origin')
  }

  const handleSelectRecent = (airport: RecentAirport) => {
    const { targetField, nextActiveField, focusField } = resolveRecentSelection(
      {
        origin: originValue ?? '',
        destination: destinationValue ?? '',
        alternate: alternateValue ?? '',
      },
      activeField,
      airport.icao,
    )

    setValue(targetField, airport.icao, {
      shouldValidate: true,
      shouldDirty: true,
    })
    handleFieldChange(targetField)
    setActiveField(nextActiveField)

    const isTouchPointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches

    if (isDesktop && !isTouchPointer) {
      if (focusField) {
        setFocus(focusField)
      } else {
        submitButtonRef.current?.focus()
      }
    }
  }

  const handleClearRecent = () => {
    setRecentAirports(clearRecentAirports())
  }

  return (
    <div className="bg-avionics-backdrop relative flex min-h-dvh flex-col overflow-x-clip">
      <AvionicsBackdropCompass />
      <AppHeader />

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-start gap-4 px-4 pt-5 pb-6 sm:justify-center sm:gap-6 sm:px-8 sm:py-12">
        <section aria-label="Início da busca" className="flex flex-col gap-1.5">
          <h1 className="font-display text-[26px] leading-[1.18] font-semibold tracking-[-0.02em] text-balance text-primary sm:text-[36px] sm:leading-[1.2]">
            Para onde você quer voar hoje?
          </h1>
          <p className="text-[13.5px] leading-5 text-pretty text-secondary sm:text-sm">
            Informe um aeródromo para consulta rápida ou defina origem, destino
            e alternativo para abri-los juntos.
          </p>
        </section>

        <FlightRouteForm
          register={register}
          errors={errors}
          hasAnyFormValue={hasAnyFormValue}
          submitButtonRef={submitButtonRef}
          onSubmit={handleSubmit(onSubmit)}
          onClear={handleClear}
          onFieldFocus={setActiveField}
          onFieldChange={handleFieldChange}
        />

        <RecentAirportsSection
          recentAirports={recentAirports}
          onSelect={handleSelectRecent}
          onClear={handleClearRecent}
        />
      </main>

      <AppFooter />
    </div>
  )
}
