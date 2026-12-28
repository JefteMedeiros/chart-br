import {
  Bookmark02Icon,
  BookmarkCheck02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  getChartTipoBadgeClass,
  type ChartItem,
} from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

interface ChartsMasterListProps {
  charts: ChartItem[]
  selectedChartId: string | null
  pinnedIds: ReadonlySet<string>
  isBinderView: boolean
  onSelectChart: (chart: ChartItem) => void
  onTogglePin: (chartId: string) => void
}

export function ChartsMasterList({
  charts,
  selectedChartId,
  pinnedIds,
  isBinderView,
  onSelectChart,
  onTogglePin,
}: ChartsMasterListProps) {
  const visibleCountLabel = `${charts.length} ${charts.length === 1 ? 'exibida' : 'exibidas'}`

  return (
    <div className="col-span-12 overflow-hidden rounded-lg border border-subtle bg-surface shadow-card transition-colors lg:col-span-5">
      <div className="flex items-center justify-between border-b border-subtle bg-surface-subtle px-4 py-2">
        <span className="text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
          Cartas
        </span>
        <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
          {visibleCountLabel}
        </span>
      </div>

      <div className="max-h-[540px] divide-y divide-subtle overflow-y-auto">
        {charts.length === 0 ? (
          <div className="p-6 text-center text-[13px] leading-[18px] font-medium text-secondary">
            {isBinderView
              ? 'Nenhuma carta fixada ainda. Clique no ícone de marcador em qualquer carta para adicioná-la.'
              : 'Nenhuma carta corresponde a este filtro.'}
          </div>
        ) : (
          charts.map((chart) => {
            const isSelected = chart.id === selectedChartId
            const isPinned = pinnedIds.has(chart.id)

            return (
              <div
                key={chart.id}
                className={cn(
                  'flex w-full items-center justify-between gap-2 px-4 py-2 transition-colors',
                  isSelected
                    ? 'border-l-4 border-l-accent-primary bg-accent-primary-soft/60'
                    : 'hover:bg-surface-subtle',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectChart(chart)}
                  className="min-w-0 flex-1 cursor-pointer text-left focus-visible:rounded-sm focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  <p className="truncate text-[15px] leading-[22px] font-semibold tracking-[-0.15px] text-primary">
                    {chart.name}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-sm border px-1.5 py-0.5 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px]',
                        getChartTipoBadgeClass(chart.type),
                      )}
                    >
                      {chart.type}
                    </span>
                    <span className="truncate font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
                      {isBinderView ? `${chart.icaoCode} · ` : ''}
                      {chart.meta}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onTogglePin(chart.id)}
                  aria-pressed={isPinned}
                  aria-label={
                    isPinned
                      ? `Remover ${chart.name} da Pasta de Voo`
                      : `Fixar ${chart.name} na Pasta de Voo`
                  }
                  className={cn(
                    'shrink-0 cursor-pointer rounded-sm p-1 transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                    isPinned
                      ? 'text-accent-fav'
                      : 'text-secondary hover:text-accent-fav',
                  )}
                >
                  <HugeiconsIcon
                    icon={isPinned ? BookmarkCheck02Icon : Bookmark02Icon}
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
