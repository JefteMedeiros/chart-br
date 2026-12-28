import axios from 'axios'
import type {
  ChartsByTypeDto,
  ChartSpecies,
  RotaerDto,
  StandardResponseDto,
} from '@/lib/api/types'
import {
  buildAirportBundle,
  type AirportChartBundle,
  type AirportRole,
  type ChartItem,
} from '@/lib/charts-mock'

export type ViewState = 'results' | 'loading' | 'empty' | 'error'

export interface ChartsSearchParams {
  origin?: string
  destination?: string
  alternate?: string
}

export const ICAO_REGEX = /^[A-Z]{4}$/

export const ROLE_SORT_ORDER: Record<AirportRole, number> = {
  Origem: 0,
  Destino: 1,
  Alternativo: 2,
  Adicional: 3,
}

export const STATE_OPTIONS: ReadonlyArray<{ id: ViewState; label: string }> = [
  { id: 'results', label: 'Resultados' },
  { id: 'loading', label: 'Carregando' },
  { id: 'empty', label: 'Vazio' },
  { id: 'error', label: 'Erro' },
]

export function buildInitialAirports(
  search: ChartsSearchParams,
): AirportChartBundle[] {
  const entries: Array<{ icao: string; role: AirportChartBundle['role'] }> = []
  const seen = new Set<string>()

  const pushUnique = (
    icao: string | undefined,
    role: AirportChartBundle['role'],
  ) => {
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

export function mapChartsByType(
  data: ChartsByTypeDto | null | undefined,
  species: ChartSpecies,
): ChartItem[] {
  if (!data) {
    return []
  }

  return Object.entries(data).flatMap(([typeKey, charts]) =>
    charts.map((chart) => {
      const type = (chart.type || typeKey).toUpperCase()
      return {
        id: chart.id,
        icaoCode: chart.icaoCode.toUpperCase(),
        type,
        species,
        name: chart.name,
        meta: species,
        downloadUrl: chart.downloadurl,
      }
    }),
  )
}

export function getApiErrorMessage(error: unknown): string | undefined {
  if (axios.isAxiosError<StandardResponseDto<unknown>>(error)) {
    return error.response?.data?.error ?? error.message
  }
  return error instanceof Error ? error.message : undefined
}

export function formatAirportSubtitle(
  rotaer: RotaerDto | undefined,
  role?: AirportRole,
): string {
  const location =
    rotaer?.city && rotaer?.state
      ? `${rotaer.city}/${rotaer.state}`
      : (rotaer?.city ?? null)

  const parts = [rotaer?.name || null, location, role ?? null].filter(
    (part): part is string => Boolean(part),
  )

  return parts.join(' · ')
}
