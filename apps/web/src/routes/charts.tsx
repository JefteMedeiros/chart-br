import {
  ArrowLeft01Icon,
  BookmarkCheck02Icon,
  Cancel01Icon,
  RefreshIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { AddAirportPopover } from '@/components/charts/AddAirportPopover'
import { ChartDetailPane } from '@/components/charts/ChartDetailPane'
import { ChartsMasterList } from '@/components/charts/ChartsMasterList'
import {
  ChartsEmptyState,
  ChartsErrorState,
  ChartsLoadingSkeleton,
} from '@/components/charts/ChartsStateViews'
import {
  buildAirportBundle,
  DEFAULT_PINNED_CHART_IDS,
  MAX_ADDITIONAL_AIRPORTS,
  TIPO_ORDER,
  type AddableAirportRole,
  type AirportChartBundle,
  type AirportRole,
  type ChartItem,
  type ChartSpeciesFilter,
} from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

type ViewState = 'results' | 'loading' | 'empty' | 'error'

interface ChartsSearchParams {
  origin?: string
  destination?: string
  alternate?: string
}

const ICAO_REGEX = /^[A-Z]{4}$/

const ROLE_SORT_ORDER: Record<AirportRole, number> = {
  Origem: 0,
  Destino: 1,
  Alternativo: 2,
  Adicional: 3,
}

const STATE_OPTIONS: ReadonlyArray<{ id: ViewState; label: string }> = [
  { id: 'results', label: 'Resultados' },
  { id: 'loading', label: 'Carregando' },
  { id: 'empty', label: 'Vazio' },
  { id: 'error', label: 'Erro' },
]

const SPECIES_OPTIONS: ReadonlyArray<ChartSpeciesFilter> = [
  'Todas',
  'IFR',
  'VFR',
  'ROTA',
]

function parseIcaoParam(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const normalized = value.trim().toUpperCase()
  return ICAO_REGEX.test(normalized) ? normalized : undefined
}

function buildInitialAirports(search: ChartsSearchParams): AirportChartBundle[] {
  const entries: Array<{ icao: string; role: AirportChartBundle['role'] }> = []
  const seen = new Set<string>()

  const pushUnique = (icao: string | undefined, role: AirportChartBundle['role']) => {
    if (!icao || seen.has(icao)) {
      return
    }
    seen.add(icao)
    entries.push({ icao, role })
  }

  pushUnique(search.origin, 'Origem')
  pushUnique(search.destination, 'Destino')
  pushUnique(search.alternate, 'Alternativo')

  if (entries.length === 0) {
    return [
      buildAirportBundle('SBGR', 'Origem'),
      buildAirportBundle('SBGL', 'Destino'),
      buildAirportBundle('SBRJ', 'Alternativo'),
    ]
  }

  return entries.map((entry) => buildAirportBundle(entry.icao, entry.role))
}

function buildInitialPinnedIds(airports: AirportChartBundle[]): Set<string> {
  const availableIds = new Set(
    airports.flatMap((airport) => airport.charts.map((chart) => chart.id)),
  )
  return new Set(DEFAULT_PINNED_CHART_IDS.filter((id) => availableIds.has(id)))
}

export const Route = createFileRoute('/charts')({
  validateSearch: (search: Record<string, unknown>): ChartsSearchParams => ({
    origin: parseIcaoParam(search.origin),
    destination: parseIcaoParam(search.destination),
    alternate: parseIcaoParam(search.alternate),
  }),
  component: ChartsRoute,
})

function ChartsRoute() {
  const search = Route.useSearch()
  const searchKey = `${search.origin ?? ''}|${search.destination ?? ''}|${search.alternate ?? ''}`

  return <ChartsWorkspace key={searchKey} search={search} />
}

interface ChartsWorkspaceProps {
  search: ChartsSearchParams
}

function ChartsWorkspace({ search }: ChartsWorkspaceProps) {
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
  const [pinnedIds, setPinnedIds] = useState<ReadonlySet<string>>(() =>
    buildInitialPinnedIds(buildInitialAirports(search)),
  )

  const [selectedTipo, setSelectedTipo] = useState<string>('ALL')
  const [nameFilter, setNameFilter] = useState<string>('')
  const [speciesFilter, setSpeciesFilter] = useState<ChartSpeciesFilter>('Todas')
  const [selectedChartId, setSelectedChartId] = useState<string | null>(null)
  const [viewState, setViewState] = useState<ViewState>('results')

  const retryTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current)
      }
    }
  }, [])

  const isBinderView = activeTab === 'BINDER'
  const allCharts: ChartItem[] = airports.flatMap((airport) => airport.charts)
  const activeAirport =
    airports.find((airport) => airport.icao === activeTab) ?? airports[0]

  const activeCharts = isBinderView
    ? allCharts.filter((chart) => pinnedIds.has(chart.id))
    : (activeAirport?.charts ?? [])

  const pinnedCount = allCharts.filter((chart) => pinnedIds.has(chart.id)).length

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
    const matchSpecies =
      speciesFilter === 'Todas' || chart.species === speciesFilter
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

  const handleTogglePin = (chartId: string) => {
    setPinnedIds((current) => {
      const next = new Set(current)
      if (next.has(chartId)) {
        next.delete(chartId)
      } else {
        next.add(chartId)
      }
      return next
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

  const existingIcaos = new Set(airports.map((airport) => airport.icao))
  const hasDestination = airports.some((airport) => airport.role === 'Destino')
  const hasAlternate = airports.some((airport) => airport.role === 'Alternativo')
  const additionalCount = airports.filter(
    (airport) => airport.role === 'Adicional',
  ).length

  const handleAddAirport = (icao: string, role: AddableAirportRole) => {
    const code = icao.trim().toUpperCase()
    if (!ICAO_REGEX.test(code)) {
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
    const removedChartIds = new Set(target.charts.map((chart) => chart.id))

    setAirports(remaining)
    setPinnedIds((current) => {
      const next = new Set(current)
      for (const id of removedChartIds) {
        next.delete(id)
      }
      return next
    })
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

  const handleClearFilters = () => {
    setSelectedTipo('ALL')
    setNameFilter('')
    setSpeciesFilter('Todas')
    setViewState('results')
  }

  const handleRetry = () => {
    setViewState('loading')
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
    }
    retryTimerRef.current = window.setTimeout(() => {
      setViewState('results')
      retryTimerRef.current = null
    }, 600)
  }

  const totalCountBadgeText = isBinderView
    ? `${activeCharts.length} ${activeCharts.length === 1 ? 'fixada' : 'fixadas'}`
    : `${activeCharts.length} ${activeCharts.length === 1 ? 'carta' : 'cartas'}`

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
              const isActive = viewState === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setViewState(option.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'cursor-pointer rounded-sm border px-2 py-1 text-xs leading-4 font-medium tracking-[0.2px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                    isActive
                      ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                      : 'border-subtle bg-surface text-primary hover:bg-surface-subtle',
                  )}
                >
                  {option.label}
                </button>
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
        {/* Flight Airport Switcher + Flight Binder Tab Bar */}
        <section
          aria-label="Aeródromos do voo e pasta de voo"
          className="flex flex-col gap-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-2">
            <div
              className="flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label="Aeródromos do voo"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isBinderView}
                onClick={() => handleSelectTab('BINDER')}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1 rounded-sm border px-2 py-1 tabular-data text-xs leading-4 font-medium tracking-[0.2px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                  isBinderView
                    ? 'border-accent-fav bg-accent-fav-soft text-accent-fav'
                    : 'border-subtle bg-surface text-primary hover:border-accent-fav',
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
              </button>

              {airports.map((airport) => {
                const isActive = activeTab === airport.icao
                const canRemove = airport.role !== 'Origem'

                if (!canRemove) {
                  return (
                    <button
                      key={airport.icao}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectTab(airport.icao)}
                      className={cn(
                        'cursor-pointer rounded-sm border px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                        isActive
                          ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                          : 'border-subtle bg-surface text-primary hover:border-strong',
                      )}
                    >
                      {airport.icao}
                      {airport.role ? ` · ${airport.role}` : ''}
                    </button>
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
                      onClick={() => handleSelectTab(airport.icao)}
                      className="cursor-pointer rounded-l-sm py-1 pr-1.5 pl-2 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] focus-visible:outline-none focus-visible:shadow-focus-ring"
                    >
                      {airport.icao}
                      {airport.role ? ` · ${airport.role}` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveAirport(airport.icao)}
                      aria-label={`Remover ${airport.icao}${airport.role ? ` (${airport.role})` : ''}`}
                      title={`Remover ${airport.icao}`}
                      className={cn(
                        'mr-1 inline-flex cursor-pointer items-center justify-center rounded-sm p-0.5 transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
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
                    </button>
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
                onAddAirport={handleAddAirport}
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
                      {activeAirport?.icao}
                    </span>
                  </>
                )}
              </h1>
              <span className="text-sm leading-5 text-secondary">
                {isBinderView
                  ? `${airports.map((airport) => airport.icao).join(' → ')} · Cartas fixadas para este voo`
                  : `${activeAirport?.name ?? ''}${activeAirport?.role ? ` · ${activeAirport.role}` : ''}`}
              </span>
            </div>

            <span className="rounded-sm border border-subtle bg-surface px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-primary">
              {totalCountBadgeText}
            </span>
          </div>

          {/* Compact METAR Bar */}
          {isBinderView ? (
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
                        <button
                          key={airport.icao}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setSelectedBinderMetar(airport.icao)}
                          className={cn(
                            'cursor-pointer rounded-sm border px-2 py-0.5 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                            isSelected
                              ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                              : 'border-subtle bg-surface text-primary hover:bg-surface-subtle',
                          )}
                        >
                          {airport.icao}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLoadMetar}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-strong bg-surface px-2 py-1 text-xs leading-4 font-medium tracking-[0.2px] text-primary transition-colors hover:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>
                    {allBinderMetarsLoaded
                      ? 'Atualizar METAR'
                      : 'Carregar METAR'}
                  </span>
                </button>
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
          ) : (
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
                <button
                  type="button"
                  onClick={handleLoadMetar}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-strong bg-surface px-2 py-1 text-xs leading-4 font-medium tracking-[0.2px] text-primary transition-colors hover:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>
                    {isMetarLoaded ? 'Atualizar METAR' : 'Carregar METAR'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Quick-Tap Tipo Pills + Name/Runway Search */}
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
                  className="pointer-events-none absolute left-3 text-secondary"
                />
                <input
                  type="search"
                  value={nameFilter}
                  onChange={(event) => setNameFilter(event.target.value)}
                  aria-label="Filtrar cartas por nome, pista ou fixo"
                  placeholder="Filtrar por nome da carta, pista (10R) ou fixo (PUKRO)..."
                  className="w-full rounded-md border border-strong bg-surface py-2 pr-4 pl-9 text-sm leading-5 text-primary transition-colors placeholder:text-muted focus:border-accent-primary focus:outline-none focus:shadow-focus-ring"
                />
              </div>
            </div>

            <div className="col-span-12 md:col-span-4">
              <label className="flex w-full items-center gap-2">
                <span className="shrink-0 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
                  Espécie
                </span>
                <select
                  value={speciesFilter}
                  onChange={(event) =>
                    setSpeciesFilter(event.target.value as ChartSpeciesFilter)
                  }
                  className="w-full rounded-md border border-strong bg-surface px-4 py-2 text-sm leading-5 text-primary transition-colors focus:border-accent-primary focus:outline-none focus:shadow-focus-ring"
                >
                  {SPECIES_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="Filtrar por Tipo"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSelectedTipo === 'ALL'}
              onClick={() => setSelectedTipo('ALL')}
              className={cn(
                'cursor-pointer rounded-sm border px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                effectiveSelectedTipo === 'ALL'
                  ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                  : 'border-subtle bg-surface text-primary hover:bg-surface-subtle',
              )}
            >
              Todos ({activeCharts.length})
            </button>

            {orderedTipos.map((tipo) => {
              const isActive = effectiveSelectedTipo === tipo
              return (
                <button
                  key={tipo}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedTipo(tipo)}
                  className={cn(
                    'cursor-pointer rounded-sm border px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                    isActive
                      ? 'border-accent-primary bg-accent-primary text-accent-on-primary'
                      : 'border-subtle bg-surface text-primary hover:bg-surface-subtle',
                  )}
                >
                  {tipo} ({tipoCounts.get(tipo) ?? 0})
                </button>
              )
            })}
          </div>
        </section>

        {/* Active View State */}
        {viewState === 'results' ? (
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
        ) : viewState === 'loading' ? (
          <ChartsLoadingSkeleton />
        ) : viewState === 'empty' ? (
          <ChartsEmptyState onClearFilters={handleClearFilters} />
        ) : (
          <ChartsErrorState onRetry={handleRetry} />
        )}
      </main>

      <AppFooter maxWidth="6xl" />
    </div>
  )
}
