import { BookmarkCheck02Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { AddAirportPopover } from '@/components/charts/AddAirportPopover'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import { getAirportKey } from '@/components/charts/charts-workspace-helpers'
import { HorizontalScrollFade } from '@/components/charts/HorizontalScrollFade'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function FlightAirportTabs() {
  const {
    airports,
    activeTab,
    activeAirport,
    activeAirportSubtitle,
    isBinderView,
    isRotaerLoading,
    isChartsLoading,
    pinnedCount,
    totalCountBadgeText,
    hasDestination,
    hasAlternate,
    additionalCount,
    selectTab,
    addAirport,
    removeAirport,
  } = useChartsWorkspace()

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-subtle pb-2 sm:items-start">
        <HorizontalScrollFade
          fadeFrom="canvas"
          contentKey={`${airports.map(getAirportKey).join(',')}:${pinnedCount}`}
          role="tablist"
          aria-label="Aeródromos do voo"
          className="flex-1"
          scrollClassName="gap-1.5 pr-4 sm:gap-1 sm:pr-0"
        >
          <Button
            role="tab"
            size="xs"
            variant="outline"
            aria-selected={isBinderView}
            onClick={() => selectTab('BINDER')}
            className={cn(
              'min-h-8 shrink-0 gap-1 tabular-data tracking-[0.2px] sm:min-h-0',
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
            const airportKey = getAirportKey(airport)
            const isActive = activeTab === airportKey
            const canRemove = airport.role !== 'Origem'

            if (!canRemove) {
              return (
                <Button
                  key={airportKey}
                  role="tab"
                  size="xs"
                  variant={isActive ? 'default' : 'outline'}
                  aria-selected={isActive}
                  onClick={() => selectTab(airportKey)}
                  className={cn(
                    'min-h-8 shrink-0 font-mono tabular-data font-semibold tracking-[0.65px] sm:min-h-0',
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
                key={airportKey}
                className={cn(
                  'inline-flex min-h-8 shrink-0 items-center rounded-sm border transition-colors sm:min-h-0',
                  isActive
                    ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                    : 'border-subtle bg-surface text-primary hover:border-strong',
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(airportKey)}
                  className="cursor-pointer rounded-l-sm py-1.5 pr-1.5 pl-2 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] focus-visible:outline-none focus-visible:shadow-focus-ring sm:py-1"
                >
                  {airport.icao}
                  {airport.role ? ` · ${airport.role}` : ''}
                </button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => removeAirport(airportKey)}
                  aria-label={`Remover ${airport.icao}${airport.role ? ` (${airport.role})` : ''}`}
                  title={`Remover ${airport.icao}`}
                  className={cn(
                    'mr-1 size-6 p-0 sm:size-auto sm:p-0.5',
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
        </HorizontalScrollFade>

        <div className="flex shrink-0 items-center gap-1 border-l border-subtle pl-2 sm:border-l-0 sm:pl-0">
          <AddAirportPopover
            airports={airports}
            hasDestination={hasDestination}
            hasAlternate={hasAlternate}
            additionalCount={additionalCount}
            onAddAirport={addAirport}
          />
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 pt-0.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:pt-1">
        <div className="contents sm:flex sm:flex-wrap sm:items-baseline sm:gap-2">
          <h1 className="font-display text-[22px] leading-7 font-semibold tracking-[-0.02em] text-primary sm:text-[32px] sm:leading-10">
            {isBinderView ? (
              'Pasta de Voo'
            ) : (
              <>
                Cartas de{' '}
                <span className="font-mono tabular-data tracking-normal">
                  {activeAirport?.icao}
                </span>
              </>
            )}
          </h1>

          {isRotaerLoading ? (
            <Skeleton className="order-3 col-span-2 h-3.5 w-44 sm:order-none sm:inline-block sm:h-4 sm:w-48 sm:align-middle" />
          ) : (
            <span className="order-3 col-span-2 truncate text-xs leading-4.5 text-secondary sm:order-none sm:text-sm sm:leading-5">
              {isBinderView
                ? `${airports.map((airport) => airport.icao).join(' → ')} · Cartas fixadas para este voo`
                : activeAirportSubtitle}
            </span>
          )}
        </div>

        <div className="order-2 shrink-0 sm:order-none">
          {isChartsLoading ? (
            <Skeleton className="h-[24px] w-16 border border-subtle sm:h-[26px] sm:w-20" />
          ) : (
            <Badge variant="outline" className="px-2 py-0.5 sm:py-1">
              {totalCountBadgeText}
            </Badge>
          )}
        </div>
      </div>
    </>
  )
}
