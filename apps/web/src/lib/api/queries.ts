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
const CHARTS_CACHE_TIME_MS = 2 * 60 * 60 * 1000
const ROTAER_CACHE_TIME_MS = 12 * 60 * 60 * 1000
const CHART_PDF_STALE_TIME_MS = 2 * 60 * 60 * 1000
const CHART_PDF_GC_TIME_MS = 15 * 60 * 1000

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
    staleTime: CHARTS_CACHE_TIME_MS,
    gcTime: CHARTS_CACHE_TIME_MS,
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
    staleTime: ROTAER_CACHE_TIME_MS,
    gcTime: ROTAER_CACHE_TIME_MS,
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

export function chartPdfQueryOptions(url: string) {
  const normalizedUrl = url.trim()

  return queryOptions({
    queryKey: ['chart-pdf', normalizedUrl] as const,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<ArrayBuffer>(normalizedUrl, {
        responseType: 'arraybuffer',
        headers: {
          Accept: 'application/pdf',
        },
        signal,
      })
      return data
    },
    enabled: normalizedUrl !== '' && !normalizedUrl.startsWith('#'),
    staleTime: CHART_PDF_STALE_TIME_MS,
    gcTime: CHART_PDF_GC_TIME_MS,
  })
}
