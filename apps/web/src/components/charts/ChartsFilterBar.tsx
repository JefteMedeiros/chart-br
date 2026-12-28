import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { CHART_SPECIES_OPTIONS } from '@/lib/api/queries'
import type { ChartSpecies } from '@/lib/api/types'
import { cn } from '@/lib/utils'

const TIPO_SKELETON_WIDTHS = [
  'w-20',
  'w-16',
  'w-16',
  'w-16',
  'w-16',
  'w-[72px]',
] as const

export function ChartsFilterBar() {
  const {
    nameFilter,
    speciesFilter,
    effectiveSelectedTipo,
    orderedTipos,
    tipoCounts,
    totalChartsCount,
    isChartsLoading,
    setNameFilter,
    changeSpecies,
    setSelectedTipo,
  } = useChartsWorkspace()

  return (
    <section
      aria-label="Filtros de cartas"
      className="flex flex-col gap-4 rounded-lg border border-subtle bg-surface p-4 transition-colors"
    >
      <div className="grid grid-cols-12 items-center gap-4">
        <div className="col-span-12 md:col-span-8">
          <div className="relative flex items-center">
            <HugeiconsIcon
              icon={Search01Icon}
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute left-3 transition-colors',
                isChartsLoading ? 'text-muted opacity-60' : 'text-secondary',
              )}
            />
            <Input
              type="search"
              value={nameFilter}
              disabled={isChartsLoading}
              onChange={(event) => setNameFilter(event.target.value)}
              aria-label="Filtrar cartas por nome, pista ou fixo"
              placeholder="Filtrar por nome da carta, pista (10R) ou fixo (PUKRO)..."
              className="pr-4 pl-9"
            />
          </div>
        </div>

        <div className="col-span-12 md:col-span-4">
          <label className="flex w-full items-center gap-2">
            <span
              className={cn(
                'shrink-0 text-xs leading-4 font-medium tracking-wider uppercase transition-colors',
                isChartsLoading ? 'text-muted opacity-60' : 'text-secondary',
              )}
            >
              Espécie
            </span>
            <NativeSelect
              value={speciesFilter}
              disabled={isChartsLoading}
              onChange={(event) =>
                changeSpecies(event.target.value as ChartSpecies)
              }
            >
              {CHART_SPECIES_OPTIONS.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {option}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </div>
      </div>

      {isChartsLoading ? (
        <div aria-hidden="true" className="flex flex-wrap items-center gap-1">
          {TIPO_SKELETON_WIDTHS.map((widthClass, index) => (
            <Skeleton
              key={index}
              className={cn('h-[26px] border border-subtle', widthClass)}
            />
          ))}
        </div>
      ) : (
        <div
          className="flex flex-wrap items-center gap-1"
          role="tablist"
          aria-label="Filtrar por Tipo"
        >
          <Button
            role="tab"
            size="xs"
            variant={effectiveSelectedTipo === 'ALL' ? 'default' : 'outline'}
            aria-selected={effectiveSelectedTipo === 'ALL'}
            onClick={() => setSelectedTipo('ALL')}
            className={cn(
              'font-mono tabular-data font-semibold tracking-[0.65px]',
              effectiveSelectedTipo !== 'ALL' && 'border-subtle',
            )}
          >
            Todos ({totalChartsCount})
          </Button>

          {orderedTipos.map((tipo) => {
            const isActive = effectiveSelectedTipo === tipo
            return (
              <Button
                key={tipo}
                role="tab"
                size="xs"
                variant={isActive ? 'default' : 'outline'}
                aria-selected={isActive}
                onClick={() => setSelectedTipo(tipo)}
                className={cn(
                  'font-mono tabular-data font-semibold tracking-[0.65px]',
                  !isActive && 'border-subtle',
                )}
              >
                {tipo} ({tipoCounts.get(tipo) ?? 0})
              </Button>
            )
          })}
        </div>
      )}
    </section>
  )
}
