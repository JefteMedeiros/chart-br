import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { ChartsWorkspaceContext } from '@/components/charts/charts-workspace-context'
import {
  findIcaoConflict,
  formatAirportSubtitle,
  getAirportKey,
  getApiErrorMessage,
  ICAO_REGEX,
  mapChartsByType,
  MAX_ADDITIONAL_AIRPORTS,
  ROLE_SORT_ORDER,
  TIPO_ORDER,
  type AddableAirportRole,
  type ChartItem,
  type FlightAirport,
  type ViewState,
} from '@/components/charts/charts-workspace-helpers'
import {
  chartsQueryOptions,
  DEFAULT_CHART_SPECIES,
  rotaerQueryOptions,
} from '@/lib/api/queries'
import type { ChartSpecies } from '@/lib/api/types'
import { readFlightAirports, saveFlightAirports } from '@/lib/flight-session'
import { addRecentAirports } from '@/lib/recent-airports'
import { useIsDesktop } from '@/lib/use-is-desktop'

interface ChartsWorkspaceProviderProps {
  children: ReactNode
}

export function ChartsWorkspaceProvider({
  children,
}: ChartsWorkspaceProviderProps) {
  const [airports, setAirports] = useState<FlightAirport[]>(readFlightAirports)
  const [activeTab, setActiveTab] = useState<string>(() =>
    airports[0] ? getAirportKey(airports[0]) : '',
  )
  const [pinnedCharts, setPinnedCharts] = useState<ChartItem[]>([])

  const [selectedTipo, setSelectedTipo] = useState<string>('ALL')
  const [nameFilter, setNameFilter] = useState<string>('')
  const [speciesFilter, setSpeciesFilter] = useState<ChartSpecies>(
    DEFAULT_CHART_SPECIES,
  )
  const [selectedChartId, setSelectedChartId] = useState<string | null>(null)
  const [isMobileViewerOpen, setIsMobileViewerOpen] = useState(false)
  const isDesktop = useIsDesktop()

  const isBinderView = activeTab === 'BINDER'
  const activeAirport =
    airports.find((airport) => getAirportKey(airport) === activeTab) ??
    airports[0]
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
    if (airports.length > 0) {
      saveFlightAirports(airports)
    }
  }, [airports])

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

  const hasDestination = airports.some((airport) => airport.role === 'Destino')
  const hasAlternate = airports.some((airport) => airport.role === 'Alternativo')
  const additionalCount = airports.filter(
    (airport) => airport.role === 'Adicional',
  ).length

  const togglePin = (chartId: string) => {
    setPinnedCharts((current) => {
      if (current.some((chart) => chart.id === chartId)) {
        return current.filter((chart) => chart.id !== chartId)
      }
      const target = fetchedCharts.find((chart) => chart.id === chartId)
      return target ? [...current, target] : current
    })
  }

  const selectTab = (tab: string) => {
    setActiveTab(tab)
    setSelectedTipo('ALL')
    setIsMobileViewerOpen(false)
  }

  const addAirport = (icao: string, role: AddableAirportRole) => {
    const code = icao.trim().toUpperCase()
    if (!ICAO_REGEX.test(code) || findIcaoConflict(airports, code, role)) {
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
      if (findIcaoConflict(current, code, role)) {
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

      const next = [...current, { icao: code, role }]
      return next.sort(
        (a, b) =>
          (a.role ? ROLE_SORT_ORDER[a.role] : 99) -
          (b.role ? ROLE_SORT_ORDER[b.role] : 99),
      )
    })
    setActiveTab(getAirportKey({ icao: code, role }))
    setSelectedTipo('ALL')
    setIsMobileViewerOpen(false)
  }

  const removeAirport = (airportKey: string) => {
    const targetIndex = airports.findIndex(
      (airport) => getAirportKey(airport) === airportKey,
    )
    const target = airports[targetIndex]
    if (!target || target.role === 'Origem') {
      return
    }

    const remaining = airports.filter((_, index) => index !== targetIndex)

    setAirports(remaining)
    // Keep the pins while the same ICAO is still in the flight under another role
    if (!remaining.some((airport) => airport.icao === target.icao)) {
      setPinnedCharts((current) =>
        current.filter((chart) => chart.icaoCode !== target.icao),
      )
    }

    if (activeTab === airportKey) {
      const fallbackAirport =
        remaining[Math.max(0, targetIndex - 1)] ?? remaining[0]
      setActiveTab(
        fallbackAirport ? getAirportKey(fallbackAirport) : 'BINDER',
      )
      setSelectedTipo('ALL')
      setIsMobileViewerOpen(false)
    }
  }

  const selectChart = (chart: ChartItem) => {
    setSelectedChartId(chart.id)
    if (!isDesktop) {
      setIsMobileViewerOpen(true)
    }
  }

  const closeMobileViewer = () => {
    setIsMobileViewerOpen(false)
  }

  const changeSpecies = (species: ChartSpecies) => {
    setSpeciesFilter(species)
    setSelectedTipo('ALL')
    setIsMobileViewerOpen(false)
  }

  const clearFilters = () => {
    setSelectedTipo('ALL')
    setNameFilter('')
    setSpeciesFilter(DEFAULT_CHART_SPECIES)
  }

  const retry = () => {
    if (chartsQuery.isError) {
      void chartsQuery.refetch()
    }
    if (rotaerQuery.isError) {
      void rotaerQuery.refetch()
    }
  }

  const effectiveViewState: ViewState = isBinderView
    ? 'results'
    : chartsQuery.isPending
      ? 'loading'
      : chartsQuery.isError
        ? 'error'
        : chartsResultsCount === 0
          ? 'empty'
          : 'results'

  const isChartsLoading = effectiveViewState === 'loading'
  const isRotaerLoading = !isBinderView && rotaerQuery.isPending
  const chartsErrorMessage = getApiErrorMessage(chartsQuery.error)
  const activeAirportSubtitle = formatAirportSubtitle(
    rotaerData,
    activeAirport?.role,
  )
  const totalCountBadgeText = isBinderView
    ? `${totalChartsCount} ${totalChartsCount === 1 ? 'fixada' : 'fixadas'}`
    : `${totalChartsCount} ${totalChartsCount === 1 ? 'carta' : 'cartas'}`

  return (
    <ChartsWorkspaceContext
      value={{
        airports,
        activeTab,
        activeAirport,
        isBinderView,
        hasDestination,
        hasAlternate,
        additionalCount,
        pinnedIds,
        pinnedCount: pinnedCharts.length,
        nameFilter,
        speciesFilter,
        effectiveSelectedTipo,
        orderedTipos,
        tipoCounts,
        filteredCharts,
        effectiveSelectedChart,
        totalChartsCount,
        totalCountBadgeText,
        activeAirportSubtitle,
        chartsErrorMessage,
        effectiveViewState,
        isChartsLoading,
        isRotaerLoading,
        isDesktop,
        isMobileViewerOpen: !isDesktop && isMobileViewerOpen,
        selectTab,
        addAirport,
        removeAirport,
        togglePin,
        selectChart,
        closeMobileViewer,
        setNameFilter,
        changeSpecies,
        setSelectedTipo,
        clearFilters,
        retry,
      }}
    >
      {children}
    </ChartsWorkspaceContext>
  )
}
