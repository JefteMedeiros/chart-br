import { ArrowDown01Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import {
  getApiErrorMessage,
  ICAO_REGEX,
} from '@/components/charts/charts-workspace-helpers'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { metarQueryOptions } from '@/lib/api/queries'
import { cn } from '@/lib/utils'

const METAR_UPDATED_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function formatLastUpdated(timestamp: number): string {
  return METAR_UPDATED_FORMATTER.format(new Date(timestamp))
}

export function MetarBar() {
  const {
    isBinderView,
    airports: flightAirports,
    activeAirport,
  } = useChartsWorkspace()
  // METAR is per ICAO, so slots repeating the origin share one entry
  const airports = flightAirports.filter(
    (airport, index) =>
      flightAirports.findIndex((other) => other.icao === airport.icao) ===
      index,
  )
  const [selectedBinderMetar, setSelectedBinderMetar] = useState<string>(
    () => airports[0]?.icao ?? '',
  )
  const [showTaf, setShowTaf] = useState(false)

  const metarQueries = useQueries({
    queries: airports.map((airport) => ({
      ...metarQueryOptions(airport.icao),
      enabled: false,
    })),
  })

  const metarTargetIcao = isBinderView
    ? airports.some((airport) => airport.icao === selectedBinderMetar)
      ? selectedBinderMetar
      : (airports[0]?.icao ?? '')
    : (activeAirport?.icao ?? '')

  const targetIndex = airports.findIndex(
    (airport) => airport.icao === metarTargetIcao,
  )
  const activeQuery = targetIndex >= 0 ? metarQueries[targetIndex] : undefined

  const isTargetFetching = Boolean(activeQuery?.isFetching)
  const isBinderFetching = metarQueries.some((query) => query.isFetching)
  const isActionFetching = isBinderView ? isBinderFetching : isTargetFetching
  const isActionDisabled = isBinderView
    ? isBinderFetching || airports.length === 0
    : isTargetFetching || !ICAO_REGEX.test(metarTargetIcao)

  const hasLoadedResponse = Boolean(
    activeQuery?.isSuccess && activeQuery.data !== undefined,
  )
  const metarData =
    hasLoadedResponse &&
    (activeQuery?.data?.results ?? 0) > 0 &&
    activeQuery?.data?.data?.metar
      ? activeQuery.data.data
      : null
  const isMetarEmpty = Boolean(hasLoadedResponse && !metarData)
  const isMetarError = Boolean(activeQuery?.isError)
  const errorMessage = isMetarError
    ? (getApiErrorMessage(activeQuery?.error) ??
      `Não foi possível carregar o METAR para ${metarTargetIcao}.`)
    : undefined

  const allBinderMetarsLoaded =
    airports.length > 0 && metarQueries.every((query) => query.isSuccess)
  const lastUpdatedAt = activeQuery?.dataUpdatedAt ?? 0
  const formattedUpdatedAt =
    hasLoadedResponse && lastUpdatedAt > 0 && !isTargetFetching
      ? formatLastUpdated(lastUpdatedAt)
      : null

  const actionLabel = isActionFetching
    ? 'Carregando...'
    : isMetarError
      ? 'Tentar novamente'
      : (isBinderView ? allBinderMetarsLoaded : hasLoadedResponse)
        ? 'Atualizar METAR'
        : 'Carregar METAR'

  const handleLoadMetar = () => {
    if (isBinderView) {
      const shouldRefreshAll = allBinderMetarsLoaded
      for (let index = 0; index < airports.length; index += 1) {
        if (!ICAO_REGEX.test(airports[index].icao)) {
          continue
        }
        if (shouldRefreshAll || !metarQueries[index]?.isSuccess) {
          void metarQueries[index]?.refetch()
        }
      }
      return
    }
    if (!ICAO_REGEX.test(metarTargetIcao)) {
      return
    }
    void activeQuery?.refetch()
  }

  const tafText = metarData?.taf?.trim() || null
  const canToggleTaf = Boolean(!isTargetFetching && tafText)

  const renderTafToggleButton = () => {
    if (!canToggleTaf) {
      return null
    }

    return (
      <Button
        variant="ghost"
        size="xs"
        aria-expanded={showTaf}
        onClick={() => setShowTaf((current) => !current)}
        className="-mr-1.5 h-7 gap-1 px-2 font-medium tracking-[0.2px] text-accent-primary hover:bg-accent-primary-soft hover:text-accent-primary sm:mr-0 sm:h-auto sm:border sm:border-subtle sm:bg-surface sm:text-secondary sm:hover:border-strong sm:hover:bg-surface-subtle sm:hover:text-primary"
      >
        <span>{showTaf ? 'Ocultar TAF' : 'Ver TAF'}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          strokeWidth={1.8}
          aria-hidden="true"
          className={cn(
            'transition-transform duration-150',
            showTaf && 'rotate-180',
          )}
        />
      </Button>
    )
  }

  const renderStatusContent = () => {
    if (isTargetFetching) {
      return (
        <div
          aria-label="Carregando METAR"
          className="flex min-w-0 flex-1 items-center gap-2"
        >
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
      )
    }

    if (isMetarError) {
      return (
        <span
          role="alert"
          className="min-w-0 text-[13px] leading-[18px] font-medium text-status-danger"
        >
          {errorMessage}
        </span>
      )
    }

    if (metarData) {
      return (
        <span className="min-w-0 break-words font-mono tabular-data text-xs leading-5 font-semibold tracking-[0.5px] text-primary sm:tracking-[0.65px]">
          {metarData.metar}
        </span>
      )
    }

    if (isMetarEmpty) {
      return (
        <span className="text-[13px] leading-[18px] font-medium text-secondary">
          Nenhum METAR disponível para {metarTargetIcao}.
        </span>
      )
    }

    return (
      <span className="text-[13px] leading-[18px] font-medium text-secondary">
        METAR ainda não carregado para {metarTargetIcao}
      </span>
    )
  }

  const renderTafRow = () => {
    if (!canToggleTaf || !showTaf) {
      return null
    }

    return (
      <div className="flex flex-wrap items-baseline gap-2 border-t border-subtle pt-2">
        <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
          TAF
        </span>
        <span className="min-w-0 flex-1 break-words font-mono tabular-data text-xs leading-5 font-medium tracking-[0.4px] text-secondary sm:tracking-[0.5px]">
          {tafText}
        </span>
      </div>
    )
  }

  if (isBinderView) {
    return (
      <div className="flex flex-col gap-2.5 rounded-lg border border-subtle bg-surface px-3.5 py-3 transition-colors sm:px-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase sm:order-1">
              METAR
            </span>

            <Button
              variant="outline"
              size="xs"
              disabled={isActionDisabled}
              onClick={handleLoadMetar}
              className="h-8 shrink-0 gap-1 border-subtle tracking-[0.2px] hover:border-accent-primary hover:bg-surface sm:order-3 sm:ml-auto sm:h-auto"
            >
              <HugeiconsIcon
                icon={RefreshIcon}
                size={14}
                strokeWidth={1.8}
                aria-hidden="true"
                className={cn(isActionFetching && 'animate-spin')}
              />
              <span>{actionLabel}</span>
            </Button>
          </div>

          <div
            className="flex w-full items-center gap-1 rounded-md bg-surface-subtle p-1 sm:order-2 sm:w-auto"
            role="tablist"
            aria-label="Selecionar METAR do aeródromo"
          >
            {airports.map((airport) => {
              const isSelected = airport.icao === metarTargetIcao
              return (
                <button
                  key={airport.icao}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedBinderMetar(airport.icao)}
                  className={cn(
                    'flex-1 cursor-pointer rounded-sm px-2 py-1.5 text-center font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring sm:flex-none sm:px-2.5 sm:py-1',
                    isSelected
                      ? 'bg-accent-primary text-accent-on-primary shadow-xs'
                      : 'text-secondary hover:text-primary',
                  )}
                >
                  {airport.icao}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:border-t sm:border-subtle sm:pt-2.5">
          {renderStatusContent()}
          {formattedUpdatedAt || canToggleTaf ? (
            <div className="flex items-center justify-between gap-2 sm:shrink-0">
              {formattedUpdatedAt ? (
                <time
                  dateTime={new Date(lastUpdatedAt).toISOString()}
                  className="font-mono tabular-data text-[11px] leading-4 font-medium text-muted sm:text-xs"
                >
                  Atualizado {formattedUpdatedAt}
                </time>
              ) : (
                <span />
              )}
              {renderTafToggleButton()}
            </div>
          ) : null}
        </div>

        {renderTafRow()}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5 transition-colors sm:px-4 sm:py-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center justify-between gap-2 sm:contents">
          <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase sm:order-1">
            METAR
          </span>

          <Button
            variant="outline"
            size="xs"
            disabled={isActionDisabled}
            onClick={handleLoadMetar}
            className="h-8 shrink-0 gap-1 border-subtle tracking-[0.2px] hover:border-accent-primary hover:bg-surface sm:order-4 sm:h-auto"
          >
            <HugeiconsIcon
              icon={RefreshIcon}
              size={14}
              strokeWidth={1.8}
              aria-hidden="true"
              className={cn(isActionFetching && 'animate-spin')}
            />
            <span>{actionLabel}</span>
          </Button>
        </div>

        <div className="flex min-w-0 flex-1 items-center sm:order-2">
          {renderStatusContent()}
        </div>

        {formattedUpdatedAt || canToggleTaf ? (
          <div className="flex items-center justify-between gap-2 sm:order-3 sm:shrink-0">
            {formattedUpdatedAt ? (
              <time
                dateTime={new Date(lastUpdatedAt).toISOString()}
                className="font-mono tabular-data text-[11px] leading-4 font-medium text-muted sm:text-xs"
              >
                Atualizado {formattedUpdatedAt}
              </time>
            ) : (
              <span />
            )}
            {renderTafToggleButton()}
          </div>
        ) : null}
      </div>

      {renderTafRow()}
    </div>
  )
}
