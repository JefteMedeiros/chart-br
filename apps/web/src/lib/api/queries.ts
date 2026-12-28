import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import type {
  ChartsByTypeDto,
  ChartSpecies,
  MetarDto,
  RotaerDto,
  StandardResponseDto,
} from '@/lib/api/types'

const ICAO_PATTERN = /^[A-Z]{4}$/

export const DEFAULT_CHART_SPECIES: ChartSpecies = 'IFR'
export const CHART_SPECIES_OPTIONS: ReadonlyArray<ChartSpecies> = [
  'IFR',
  'VFR',
  'ROTA',
]

export function chartsQueryOptions(
  icaoCode: string,
  especie: ChartSpecies = DEFAULT_CHART_SPECIES,
) {
  const normalizedIcao = icaoCode.trim().toUpperCase()

  return queryOptions({
    queryKey: ['charts', normalizedIcao, especie] as const,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<StandardResponseDto<ChartsByTypeDto>>(
        '/charts',
        {
          params: { icaoCode: normalizedIcao, especie },
          signal,
        },
      )
      return data
    },
    enabled: ICAO_PATTERN.test(normalizedIcao),
  })
}

export function rotaerQueryOptions(icaoCode: string) {
  const normalizedIcao = icaoCode.trim().toUpperCase()

  return queryOptions({
    queryKey: ['rotaer', normalizedIcao] as const,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<StandardResponseDto<RotaerDto>>(
        '/rotaer',
        {
          params: { icaoCode: normalizedIcao },
          signal,
        },
      )
      return data
    },
    enabled: ICAO_PATTERN.test(normalizedIcao),
  })
}

export function metarQueryOptions(icaoCode: string) {
  const normalizedIcao = icaoCode.trim().toUpperCase()

  return queryOptions({
    queryKey: ['metar', normalizedIcao] as const,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<StandardResponseDto<MetarDto>>(
        '/metar',
        {
          params: { icaoCode: normalizedIcao },
          signal,
        },
      )
      return data
    },
    enabled: ICAO_PATTERN.test(normalizedIcao),
  })
}
