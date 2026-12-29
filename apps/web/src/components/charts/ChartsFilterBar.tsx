import { Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import { HorizontalScrollFade } from '@/components/charts/HorizontalScrollFade'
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
      className="flex flex-col gap-2.5 rounded-lg border border-subtle bg-surface p-3 transition-colors sm:gap-4 sm:p-4"
    >
      <div className="grid grid-cols-12 items-center gap-2 sm:gap-4">
        <div className="col-span-8 min-w-0 sm:col-span-8">
          <div className="relative flex items-center">
            <HugeiconsIcon
              icon={Search01Icon}
              size={17}
              strokeWidth={1.8}
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute left-2.5 transition-colors sm:left-3',
                isChartsLoading ? 'text-muted opacity-60' : 'text-secondary',
              )}
            />
            <Input
              type="search"
              enterKeyHint="search"
              value={nameFilter}
              disabled={isChartsLoading}
              onChange={(event) => setNameFilter(event.target.value)}
              aria-label="Filtrar cartas por nome, pista ou fixo"
              placeholder="Filtrar carta, pista ou fixo..."
              className="h-10 pr-3 pl-8 text-base placeholder:text-xs sm:h-auto sm:pr-4 sm:pl-9 sm:text-sm sm:placeholder:text-sm"
            />
          </div>
        </div>

        <div className="col-span-4 min-w-0 sm:col-span-4">
          <label className="flex w-full items-center gap-2">
            <span
              className={cn(
                'sr-only shrink-0 text-xs leading-4 font-medium tracking-wider uppercase transition-colors sm:not-sr-only',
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
              className="[&_select]:h-10 [&_select]:pr-7 [&_select]:pl-2.5 [&_select]:font-mono [&_select]:text-xs [&_select]:font-semibold sm:[&_select]:h-auto sm:[&_select]:pr-9 sm:[&_select]:pl-3.5 sm:[&_select]:font-sans sm:[&_select]:text-sm sm:[&_select]:font-normal"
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
        <HorizontalScrollFade
          fadeFrom="surface"
          aria-hidden={true}
          className="-mx-3 sm:mx-0"
          scrollClassName="gap-1.5 px-3 sm:gap-1 sm:px-0"
        >
          {TIPO_SKELETON_WIDTHS.map((widthClass, index) => (
            <Skeleton
              key={index}
              className={cn(
                'h-8 shrink-0 border border-subtle sm:h-[26px]',
                widthClass,
              )}
            />
          ))}
        </HorizontalScrollFade>
      ) : (
        <HorizontalScrollFade
          fadeFrom="surface"
          contentKey={`${totalChartsCount}:${orderedTipos.join(',')}`}
          role="tablist"
          aria-label="Filtrar por Tipo"
          className="-mx-3 sm:mx-0"
          scrollClassName="gap-1.5 px-3 sm:gap-1 sm:px-0"
        >
          <Button
            role="tab"
            size="xs"
            variant={effectiveSelectedTipo === 'ALL' ? 'default' : 'outline'}
            aria-selected={effectiveSelectedTipo === 'ALL'}
            onClick={() => setSelectedTipo('ALL')}
            className={cn(
              'min-h-8 shrink-0 font-mono tabular-data font-semibold tracking-[0.65px] sm:min-h-0',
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
                  'min-h-8 shrink-0 font-mono tabular-data font-semibold tracking-[0.65px] sm:min-h-0',
                  !isActive && 'border-subtle',
                )}
              >
                {tipo} ({tipoCounts.get(tipo) ?? 0})
              </Button>
            )
          })}
        </HorizontalScrollFade>
      )}
    </section>
  )
}
