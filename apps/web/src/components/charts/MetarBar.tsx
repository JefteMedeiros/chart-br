import { RefreshIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import type { AirportChartBundle } from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

interface MetarBarProps {
  isBinderView: boolean
  airports: ReadonlyArray<AirportChartBundle>
  metarTargetIcao: string
  metarAirport?: AirportChartBundle
  isMetarLoaded: boolean
  allBinderMetarsLoaded: boolean
  onSelectBinderMetar: (icao: string) => void
  onLoadMetar: () => void
}

export function MetarBar({
  isBinderView,
  airports,
  metarTargetIcao,
  metarAirport,
  isMetarLoaded,
  allBinderMetarsLoaded,
  onSelectBinderMetar,
  onLoadMetar,
}: MetarBarProps) {
  if (isBinderView) {
    return (
      <div className="flex flex-col gap-2.5 rounded-lg border border-subtle bg-surface px-4 py-3 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
              METAR
            </span>
            <div
              className="flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label="Selecionar METAR do aeródromo"
            >
              {airports.map((airport) => {
                const isSelected = airport.icao === metarTargetIcao
                return (
                  <Button
                    key={airport.icao}
                    role="tab"
                    size="xs"
                    variant={isSelected ? 'default' : 'outline'}
                    aria-selected={isSelected}
                    onClick={() => onSelectBinderMetar(airport.icao)}
                    className={cn(
                      'py-0.5 font-mono tabular-data font-semibold tracking-[0.65px]',
                      !isSelected && 'border-subtle',
                    )}
                  >
                    {airport.icao}
                  </Button>
                )
              })}
            </div>
          </div>

          <Button
            variant="outline"
            size="xs"
            onClick={onLoadMetar}
            className="gap-1 tracking-[0.2px] hover:border-accent-primary hover:bg-surface"
          >
            <HugeiconsIcon
              icon={RefreshIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>
              {allBinderMetarsLoaded ? 'Atualizar METAR' : 'Carregar METAR'}
            </span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-2.5">
          {isMetarLoaded && metarAirport ? (
            <>
              <span className="min-w-0 font-mono tabular-data text-xs leading-5 font-semibold tracking-[0.65px] text-primary">
                {metarAirport.metar}
              </span>
              <span className="shrink-0 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
                {metarAirport.metarTime}
              </span>
            </>
          ) : (
            <span className="text-[13px] leading-[18px] font-medium text-secondary">
              METAR ainda não carregado para {metarTargetIcao}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-subtle bg-surface px-4 py-2 transition-colors">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
          METAR
        </span>

        {isMetarLoaded && metarAirport ? (
          <span className="truncate font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-primary">
            {metarAirport.metar}
          </span>
        ) : (
          <span className="truncate text-[13px] leading-[18px] font-medium text-secondary">
            METAR ainda não carregado para {metarTargetIcao}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isMetarLoaded && metarAirport ? (
          <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
            {metarAirport.metarTime}
          </span>
        ) : null}
        <Button
          variant="outline"
          size="xs"
          onClick={onLoadMetar}
          className="gap-1 tracking-[0.2px] hover:border-accent-primary hover:bg-surface"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>{isMetarLoaded ? 'Atualizar METAR' : 'Carregar METAR'}</span>
        </Button>
      </div>
    </div>
  )
}
