import {
  ArrowRight01Icon,
  Bookmark02Icon,
  BookmarkCheck02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef } from 'react'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getChartTipoBadgeClass } from '@/components/charts/charts-workspace-helpers'
import { cn } from '@/lib/utils'

export function ChartsMasterList() {
  const {
    activeTab,
    nameFilter,
    speciesFilter,
    effectiveSelectedTipo,
    filteredCharts: charts,
    effectiveSelectedChart,
    pinnedIds,
    isBinderView,
    isDesktop,
    selectChart,
    togglePin,
  } = useChartsWorkspace()
  const listRef = useRef<HTMLDivElement>(null)

  // Start from the top whenever the aerodrome or a filter changes the list
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0
    }
  }, [activeTab, nameFilter, speciesFilter, effectiveSelectedTipo])

  const selectedChartId = effectiveSelectedChart?.id ?? null
  const visibleCountLabel = `${charts.length} ${charts.length === 1 ? 'exibida' : 'exibidas'}`

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-subtle bg-surface shadow-card transition-colors lg:col-span-5">
      <div className="flex shrink-0 items-center justify-between border-b border-subtle bg-surface-subtle px-3.5 py-2 sm:px-4">
        <span className="text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
          Cartas
        </span>
        <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
          {visibleCountLabel}
        </span>
      </div>

      <div
        ref={listRef}
        className="min-h-0 divide-y divide-subtle overflow-y-auto overscroll-contain lg:max-h-[540px] lg:overscroll-auto"
      >
        {charts.length === 0 ? (
          <div className="p-6 text-center text-[13px] leading-[18px] font-medium text-secondary">
            {isBinderView
              ? 'Nenhuma carta fixada ainda. Clique no ícone de marcador em qualquer carta para adicioná-la.'
              : 'Nenhuma carta corresponde a este filtro.'}
          </div>
        ) : (
          charts.map((chart) => {
            const isSelected = isDesktop && chart.id === selectedChartId
            const isPinned = pinnedIds.has(chart.id)

            return (
              <div
                key={chart.id}
                className={cn(
                  'flex w-full items-center justify-between gap-2 px-3.5 py-2.5 transition-colors sm:px-4 sm:py-2',
                  isSelected
                    ? 'border-l-4 border-l-accent-primary bg-accent-primary-soft/60'
                    : 'hover:bg-surface-subtle active:bg-surface-subtle',
                )}
              >
                <button
                  type="button"
                  onClick={() => selectChart(chart)}
                  className="min-w-0 flex-1 cursor-pointer py-0.5 text-left focus-visible:rounded-sm focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  <p className="truncate text-[14px] leading-5 font-semibold tracking-[-0.15px] text-primary sm:text-[15px] sm:leading-[22px]">
                    {chart.name}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Badge className={getChartTipoBadgeClass(chart.type)}>
                      {chart.type}
                    </Badge>
                    <span className="truncate font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.5px] text-secondary sm:tracking-[0.65px]">
                      {isBinderView ? `${chart.icaoCode} · ` : ''}
                      {chart.meta}
                    </span>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => togglePin(chart.id)}
                    aria-pressed={isPinned}
                    aria-label={
                      isPinned
                        ? `Remover ${chart.name} da Pasta de Voo`
                        : `Fixar ${chart.name} na Pasta de Voo`
                    }
                    className={cn(
                      'size-9 hover:bg-transparent sm:size-7',
                      isPinned
                        ? 'text-accent-fav hover:text-accent-fav'
                        : 'text-secondary hover:text-accent-fav',
                    )}
                  >
                    <HugeiconsIcon
                      icon={isPinned ? BookmarkCheck02Icon : Bookmark02Icon}
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </Button>

                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="pointer-events-none text-muted lg:hidden"
                  />
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
