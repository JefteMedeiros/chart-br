import { BookmarkCheck02Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { AddAirportPopover } from '@/components/charts/AddAirportPopover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  AddableAirportRole,
  AirportChartBundle,
} from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

interface FlightAirportTabsProps {
  airports: ReadonlyArray<AirportChartBundle>
  activeTab: string
  activeAirportIcao?: string
  activeAirportSubtitle: string
  isBinderView: boolean
  isRotaerLoading: boolean
  isChartsLoading: boolean
  pinnedCount: number
  totalCountBadgeText: string
  existingIcaos: ReadonlySet<string>
  hasDestination: boolean
  hasAlternate: boolean
  additionalCount: number
  onSelectTab: (tab: string) => void
  onAddAirport: (icao: string, role: AddableAirportRole) => void
  onRemoveAirport: (icao: string) => void
}

export function FlightAirportTabs({
  airports,
  activeTab,
  activeAirportIcao,
  activeAirportSubtitle,
  isBinderView,
  isRotaerLoading,
  isChartsLoading,
  pinnedCount,
  totalCountBadgeText,
  existingIcaos,
  hasDestination,
  hasAlternate,
  additionalCount,
  onSelectTab,
  onAddAirport,
  onRemoveAirport,
}: FlightAirportTabsProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-2">
        <div
          className="flex flex-wrap items-center gap-1"
          role="tablist"
          aria-label="Aeródromos do voo"
        >
          <Button
            role="tab"
            size="xs"
            variant="outline"
            aria-selected={isBinderView}
            onClick={() => onSelectTab('BINDER')}
            className={cn(
              'gap-1 tabular-data tracking-[0.2px]',
              isBinderView
                ? 'border-accent-fav bg-accent-fav-soft text-accent-fav hover:bg-accent-fav-soft'
                : 'border-subtle hover:border-accent-fav hover:bg-surface',
            )}
          >
            <HugeiconsIcon
              icon={BookmarkCheck02Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
              className={isBinderView ? undefined : 'text-accent-fav'}
            />
            <span>Pasta de Voo ({pinnedCount})</span>
          </Button>

          {airports.map((airport) => {
            const isActive = activeTab === airport.icao
            const canRemove = airport.role !== 'Origem'

            if (!canRemove) {
              return (
                <Button
                  key={airport.icao}
                  role="tab"
                  size="xs"
                  variant={isActive ? 'default' : 'outline'}
                  aria-selected={isActive}
                  onClick={() => onSelectTab(airport.icao)}
                  className={cn(
                    'font-mono tabular-data font-semibold tracking-[0.65px]',
                    !isActive && 'border-subtle hover:border-strong',
                  )}
                >
                  {airport.icao}
                  {airport.role ? ` · ${airport.role}` : ''}
                </Button>
              )
            }

            return (
              <div
                key={airport.icao}
                className={cn(
                  'inline-flex items-center rounded-sm border transition-colors',
                  isActive
                    ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                    : 'border-subtle bg-surface text-primary hover:border-strong',
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(airport.icao)}
                  className="cursor-pointer rounded-l-sm py-1 pr-1.5 pl-2 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  {airport.icao}
                  {airport.role ? ` · ${airport.role}` : ''}
                </button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onRemoveAirport(airport.icao)}
                  aria-label={`Remover ${airport.icao}${airport.role ? ` (${airport.role})` : ''}`}
                  title={`Remover ${airport.icao}`}
                  className={cn(
                    'mr-1 size-auto p-0.5',
                    isActive
                      ? 'text-accent-on-primary/80 hover:bg-accent-on-primary/15 hover:text-accent-on-primary'
                      : 'text-secondary hover:bg-surface-subtle hover:text-primary',
                  )}
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={13}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-1">
          <AddAirportPopover
            existingIcaos={existingIcaos}
            hasDestination={hasDestination}
            hasAlternate={hasAlternate}
            additionalCount={additionalCount}
            onAddAirport={onAddAirport}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <h1 className="font-display text-[28px] leading-9 font-semibold tracking-[-0.02em] text-primary sm:text-[32px] sm:leading-10">
            {isBinderView ? (
              'Pasta de Voo'
            ) : (
              <>
                Cartas de{' '}
                <span className="font-mono tabular-data tracking-normal">
                  {activeAirportIcao}
                </span>
              </>
            )}
          </h1>
          {isRotaerLoading ? (
            <Skeleton className="inline-block h-4 w-48 align-middle" />
          ) : (
            <span className="text-sm leading-5 text-secondary">
              {isBinderView
                ? `${airports.map((airport) => airport.icao).join(' → ')} · Cartas fixadas para este voo`
                : activeAirportSubtitle}
            </span>
          )}
        </div>

        {isChartsLoading ? (
          <Skeleton className="h-[26px] w-20 border border-subtle" />
        ) : (
          <Badge variant="outline" className="px-2 py-1">
            {totalCountBadgeText}
          </Badge>
        )}
      </div>
    </>
  )
}
