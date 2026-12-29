import { createContext, use } from 'react'
import type { ViewState } from '@/components/charts/charts-workspace-helpers'
import type { ChartSpecies } from '@/lib/api/types'
import type {
  AddableAirportRole,
  AirportChartBundle,
  ChartItem,
} from '@/lib/charts-mock'

export interface ChartsWorkspaceContextValue {
  airports: ReadonlyArray<AirportChartBundle>
  activeTab: string
  activeAirport: AirportChartBundle | undefined
  isBinderView: boolean
  existingIcaos: ReadonlySet<string>
  hasDestination: boolean
  hasAlternate: boolean
  additionalCount: number
  pinnedIds: ReadonlySet<string>
  pinnedCount: number
  nameFilter: string
  speciesFilter: ChartSpecies
  effectiveSelectedTipo: string
  orderedTipos: ReadonlyArray<string>
  tipoCounts: ReadonlyMap<string, number>
  filteredCharts: ChartItem[]
  effectiveSelectedChart: ChartItem | null
  totalChartsCount: number
  totalCountBadgeText: string
  activeAirportSubtitle: string
  chartsErrorMessage: string | undefined
  effectiveViewState: ViewState
  isChartsLoading: boolean
  isRotaerLoading: boolean
  isDesktop: boolean
  isMobileViewerOpen: boolean
  selectTab: (tab: string) => void
  addAirport: (icao: string, role: AddableAirportRole) => void
  removeAirport: (icao: string) => void
  togglePin: (chartId: string) => void
  selectChart: (chart: ChartItem) => void
  closeMobileViewer: () => void
  setNameFilter: (value: string) => void
  changeSpecies: (species: ChartSpecies) => void
  setSelectedTipo: (tipo: string) => void
  clearFilters: () => void
  retry: () => void
}

export const ChartsWorkspaceContext =
  createContext<ChartsWorkspaceContextValue | null>(null)

export function useChartsWorkspace(): ChartsWorkspaceContextValue {
  const context = use(ChartsWorkspaceContext)
  if (!context) {
    throw new Error(
      'useChartsWorkspace must be used within a ChartsWorkspaceProvider',
    )
  }
  return context
}
