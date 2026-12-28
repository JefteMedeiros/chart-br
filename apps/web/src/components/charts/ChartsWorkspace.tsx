import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { ChartDetailPane } from '@/components/charts/ChartDetailPane'
import { ChartsFilterBar } from '@/components/charts/ChartsFilterBar'
import { ChartsMasterList } from '@/components/charts/ChartsMasterList'
import {
  ChartsEmptyState,
  ChartsErrorState,
  ChartsLoadingSkeleton,
} from '@/components/charts/ChartsStateViews'
import {
  buildInitialAirports,
  formatAirportSubtitle,
  getApiErrorMessage,
  ICAO_REGEX,
  mapChartsByType,
  ROLE_SORT_ORDER,
  STATE_OPTIONS,
  type ChartsSearchParams,
  type ViewState,
} from '@/components/charts/charts-workspace-helpers'
import { FlightAirportTabs } from '@/components/charts/FlightAirportTabs'
import { MetarBar } from '@/components/charts/MetarBar'
import { Button } from '@/components/ui/button'
import {
  chartsQueryOptions,
  DEFAULT_CHART_SPECIES,
  rotaerQueryOptions,
} from '@/lib/api/queries'
import type { ChartSpecies } from '@/lib/api/types'
import {
  buildAirportBundle,
  MAX_ADDITIONAL_AIRPORTS,
  TIPO_ORDER,
  type AddableAirportRole,
  type AirportChartBundle,
  type ChartItem,
} from '@/lib/charts-mock'
import { addRecentAirports } from '@/lib/recent-airports'
import { cn } from '@/lib/utils'

export type { ChartsSearchParams }

interface ChartsWorkspaceProps {
  search: ChartsSearchParams
}

export function ChartsWorkspace({ search }: ChartsWorkspaceProps) {
  const [airports, setAirports] = useState<AirportChartBundle[]>(() =>
    buildInitialAirports(search),
  )
  const [activeTab, setActiveTab] = useState<string>(
    () => buildInitialAirports(search)[0]?.icao ?? 'SBGR',
  )
  const [selectedBinderMetar, setSelectedBinderMetar] = useState<string>(
    () => buildInitialAirports(search)[0]?.icao ?? 'SBGR',
  )
  const [loadedMetars, setLoadedMetars] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [pinnedCharts, setPinnedCharts] = useState<ChartItem[]>([])

  const [selectedTipo, setSelectedTipo] = useState<string>('ALL')
  const [nameFilter, setNameFilter] = useState<string>('')
  const [speciesFilter, setSpeciesFilter] = useState<ChartSpecies>(
    DEFAULT_CHART_SPECIES,
  )
  const [selectedChartId, setSelectedChartId] = useState<string | null>(null)
  const [previewState, setPreviewState] = useState<ViewState | null>(null)

  const isBinderView = activeTab === 'BINDER'
  const activeAirport =
    airports.find((airport) => airport.icao === activeTab) ?? airports[0]
  const activeIcao = isBinderView ? '' : (activeAirport?.icao ?? '')

  const chartsQuery = useQuery(chartsQueryOptions(activeIcao, speciesFilter))
  const rotaerQuery = useQuery(rotaerQueryOptions(activeIcao))

  const rotaerData = rotaerQuery.data?.data ?? undefined
  const rotaerName = rotaerData?.name
  const isAirportDataLoaded =
    !isBinderView &&
    activeIcao !== '' &&
    chartsQuery.isSuccess &&
    rotaerQuery.isSuccess

  useEffect(() => {
    if (!isAirportDataLoaded) {
      return
    }
    addRecentAirports([{ icao: activeIcao, name: rotaerName }])
  }, [isAirportDataLoaded, activeIcao, rotaerName])

  const fetchedCharts = mapChartsByType(chartsQuery.data?.data, speciesFilter)
  const chartsResultsCount = chartsQuery.data?.results ?? 0
  const activeCharts = isBinderView ? pinnedCharts : fetchedCharts
  const totalChartsCount = isBinderView
    ? activeCharts.length
    : chartsResultsCount
  const pinnedIds: ReadonlySet<string> = new Set(
    pinnedCharts.map((chart) => chart.id),
  )

  const tipoCounts = new Map<string, number>()
  for (const chart of activeCharts) {
    tipoCounts.set(chart.type, (tipoCounts.get(chart.type) ?? 0) + 1)
  }

  const orderedTipos: string[] = [
    ...TIPO_ORDER.filter((tipo) => tipoCounts.has(tipo)),
    ...[...tipoCounts.keys()].filter(
      (tipo) => !(TIPO_ORDER as readonly string[]).includes(tipo),
    ),
  ]

  const effectiveSelectedTipo =
    selectedTipo === 'ALL' || tipoCounts.has(selectedTipo)
      ? selectedTipo
      : 'ALL'

  const query = nameFilter.trim().toLowerCase()
  const filteredCharts = activeCharts.filter((chart) => {
    const matchTipo =
      effectiveSelectedTipo === 'ALL' || chart.type === effectiveSelectedTipo
    const matchSpecies = isBinderView || chart.species === speciesFilter
    const matchQuery =
      query === '' ||
      chart.name.toLowerCase().includes(query) ||
      chart.meta.toLowerCase().includes(query) ||
      chart.icaoCode.toLowerCase().includes(query)
    return matchTipo && matchSpecies && matchQuery
  })

  const effectiveSelectedChart =
    filteredCharts.find((chart) => chart.id === selectedChartId) ??
    filteredCharts[0] ??
    null

  const metarTargetIcao = isBinderView
    ? airports.some((airport) => airport.icao === selectedBinderMetar)
      ? selectedBinderMetar
      : (airports[0]?.icao ?? '')
    : (activeAirport?.icao ?? '')

  const metarAirport = airports.find(
    (airport) => airport.icao === metarTargetIcao,
  )
  const isMetarLoaded = metarTargetIcao !== '' && loadedMetars.has(metarTargetIcao)
  const allBinderMetarsLoaded =
    airports.length > 0 &&
    airports.every((airport) => loadedMetars.has(airport.icao))

  const existingIcaos = new Set(airports.map((airport) => airport.icao))
  const hasDestination = airports.some((airport) => airport.role === 'Destino')
  const hasAlternate = airports.some((airport) => airport.role === 'Alternativo')
  const additionalCount = airports.filter(
    (airport) => airport.role === 'Adicional',
  ).length

  const handleTogglePin = (chartId: string) => {
    setPinnedCharts((current) => {
      if (current.some((chart) => chart.id === chartId)) {
        return current.filter((chart) => chart.id !== chartId)
      }
      const target = fetchedCharts.find((chart) => chart.id === chartId)
      return target ? [...current, target] : current
    })
  }

  const handleSelectTab = (tab: string) => {
    setActiveTab(tab)
    setSelectedTipo('ALL')
  }

  const handleLoadMetar = () => {
    if (isBinderView) {
      setLoadedMetars((current) => {
        const next = new Set(current)
        for (const airport of airports) {
          next.add(airport.icao)
        }
        return next
      })
      return
    }
    if (!metarTargetIcao) {
      return
    }
    setLoadedMetars((current) => {
      const next = new Set(current)
      next.add(metarTargetIcao)
      return next
    })
  }

  const handleAddAirport = (icao: string, role: AddableAirportRole) => {
    const code = icao.trim().toUpperCase()
    if (!ICAO_REGEX.test(code) || existingIcaos.has(code)) {
      return
    }
    if (role === 'Destino' && hasDestination) {
      return
    }
    if (role === 'Alternativo' && hasAlternate) {
      return
    }
    if (role === 'Adicional' && additionalCount >= MAX_ADDITIONAL_AIRPORTS) {
      return
    }

    setAirports((current) => {
      if (current.some((airport) => airport.icao === code)) {
        return current
      }
      if (
        role === 'Destino' &&
        current.some((airport) => airport.role === 'Destino')
      ) {
        return current
      }
      if (
        role === 'Alternativo' &&
        current.some((airport) => airport.role === 'Alternativo')
      ) {
        return current
      }
      if (
        role === 'Adicional' &&
        current.filter((airport) => airport.role === 'Adicional').length >=
          MAX_ADDITIONAL_AIRPORTS
      ) {
        return current
      }

      const next = [...current, buildAirportBundle(code, role)]
      return next.sort(
        (a, b) =>
          (a.role ? ROLE_SORT_ORDER[a.role] : 99) -
          (b.role ? ROLE_SORT_ORDER[b.role] : 99),
      )
    })
    setActiveTab(code)
    setSelectedTipo('ALL')
  }

  const handleRemoveAirport = (icao: string) => {
    const target = airports.find((airport) => airport.icao === icao)
    if (!target || target.role === 'Origem') {
      return
    }

    const targetIndex = airports.findIndex((airport) => airport.icao === icao)
    const remaining = airports.filter((airport) => airport.icao !== icao)

    setAirports(remaining)
    setPinnedCharts((current) =>
      current.filter((chart) => chart.icaoCode !== icao),
    )
    setLoadedMetars((current) => {
      if (!current.has(icao)) {
        return current
      }
      const next = new Set(current)
      next.delete(icao)
      return next
    })

    if (activeTab === icao) {
      const fallbackAirport =
        remaining[Math.max(0, targetIndex - 1)] ?? remaining[0]
      setActiveTab(fallbackAirport?.icao ?? 'BINDER')
      setSelectedTipo('ALL')
    }

    if (selectedBinderMetar === icao) {
      setSelectedBinderMetar(remaining[0]?.icao ?? '')
    }
  }

  const handleSpeciesChange = (species: ChartSpecies) => {
    setSpeciesFilter(species)
    setSelectedTipo('ALL')
  }

  const handleClearFilters = () => {
    setSelectedTipo('ALL')
    setNameFilter('')
    setSpeciesFilter(DEFAULT_CHART_SPECIES)
    setPreviewState(null)
  }

  const handleRetry = () => {
    setPreviewState(null)
    void chartsQuery.refetch()
    void rotaerQuery.refetch()
  }

  const liveViewState: ViewState = isBinderView
    ? 'results'
    : chartsQuery.isPending
      ? 'loading'
      : chartsQuery.isError
        ? 'error'
        : chartsResultsCount === 0
          ? 'empty'
          : 'results'

  const effectiveViewState: ViewState = previewState ?? liveViewState
  const isChartsLoading = effectiveViewState === 'loading'
  const isRotaerLoading =
    previewState === 'loading' || (!isBinderView && rotaerQuery.isPending)
  const chartsErrorMessage = getApiErrorMessage(chartsQuery.error)
  const activeAirportSubtitle = formatAirportSubtitle(
    rotaerData,
    activeAirport?.role,
  )
  const totalCountBadgeText = isBinderView
    ? `${totalChartsCount} ${totalChartsCount === 1 ? 'fixada' : 'fixadas'}`
    : `${totalChartsCount} ${totalChartsCount === 1 ? 'carta' : 'cartas'}`

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        maxWidth="6xl"
        leftOfThemeToggle={
          <nav
            aria-label="Pré-visualização de estados"
            className="flex flex-wrap items-center gap-1"
          >
            <span className="mr-1 text-xs leading-4 font-medium tracking-[0.2px] text-secondary">
              Estado:
            </span>
            {STATE_OPTIONS.map((option) => {
              const isActive = effectiveViewState === option.id
              return (
                <Button
                  key={option.id}
                  size="xs"
                  variant={isActive ? 'default' : 'outline'}
                  onClick={() =>
                    setPreviewState(
                      option.id === 'results' ? null : option.id,
                    )
                  }
                  aria-pressed={isActive}
                  className={cn(
                    'tracking-[0.2px]',
                    !isActive && 'border-subtle',
                  )}
                >
                  {option.label}
                </Button>
              )
            })}
          </nav>
        }
        rightOfThemeToggle={
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-sm text-sm leading-5 font-medium text-secondary transition-colors hover:text-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Nova busca</span>
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-5 py-6 sm:px-8">
        <section
          aria-label="Aeródromos do voo e pasta de voo"
          className="flex flex-col gap-2"
        >
          <FlightAirportTabs
            airports={airports}
            activeTab={activeTab}
            activeAirportIcao={activeAirport?.icao}
            activeAirportSubtitle={activeAirportSubtitle}
            isBinderView={isBinderView}
            isRotaerLoading={isRotaerLoading}
            isChartsLoading={isChartsLoading}
            pinnedCount={pinnedCharts.length}
            totalCountBadgeText={totalCountBadgeText}
            existingIcaos={existingIcaos}
            hasDestination={hasDestination}
            hasAlternate={hasAlternate}
            additionalCount={additionalCount}
            onSelectTab={handleSelectTab}
            onAddAirport={handleAddAirport}
            onRemoveAirport={handleRemoveAirport}
          />

          <MetarBar
            isBinderView={isBinderView}
            airports={airports}
            metarTargetIcao={metarTargetIcao}
            metarAirport={metarAirport}
            isMetarLoaded={isMetarLoaded}
            allBinderMetarsLoaded={allBinderMetarsLoaded}
            onSelectBinderMetar={setSelectedBinderMetar}
            onLoadMetar={handleLoadMetar}
          />
        </section>

        <ChartsFilterBar
          nameFilter={nameFilter}
          speciesFilter={speciesFilter}
          effectiveSelectedTipo={effectiveSelectedTipo}
          orderedTipos={orderedTipos}
          tipoCounts={tipoCounts}
          totalChartsCount={totalChartsCount}
          isLoading={isChartsLoading}
          onNameFilterChange={setNameFilter}
          onSpeciesFilterChange={handleSpeciesChange}
          onSelectTipo={setSelectedTipo}
        />

        {effectiveViewState === 'results' ? (
          <section
            aria-label="Lista de cartas e pré-visualização"
            className="grid grid-cols-12 items-start gap-4"
          >
            <ChartsMasterList
              charts={filteredCharts}
              selectedChartId={effectiveSelectedChart?.id ?? null}
              pinnedIds={pinnedIds}
              isBinderView={isBinderView}
              onSelectChart={(chart) => setSelectedChartId(chart.id)}
              onTogglePin={handleTogglePin}
            />

            <ChartDetailPane
              chart={effectiveSelectedChart}
              isPinned={
                effectiveSelectedChart
                  ? pinnedIds.has(effectiveSelectedChart.id)
                  : false
              }
              onTogglePin={handleTogglePin}
            />
          </section>
        ) : effectiveViewState === 'loading' ? (
          <ChartsLoadingSkeleton />
        ) : effectiveViewState === 'empty' ? (
          <ChartsEmptyState onClearFilters={handleClearFilters} />
        ) : (
          <ChartsErrorState
            message={chartsErrorMessage}
            onRetry={handleRetry}
          />
        )}
      </main>

      <AppFooter maxWidth="6xl" />
    </div>
  )
}
