import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/api/client'
import {
  CHART_SPECIES_OPTIONS,
  chartsQueryOptions,
  DEFAULT_CHART_SPECIES,
  rotaerQueryOptions,
} from '@/lib/api/queries'
import type {
  ChartsByTypeDto,
  RotaerDto,
  StandardResponseDto,
} from '@/lib/api/types'

describe('api client and query options', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reads API baseURL from VITE_API_BASE_URL env without hardcoding in code', () => {
    expect(apiClient.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL)
  })

  it('keeps especies options frontend-only with IFR as default', () => {
    expect(DEFAULT_CHART_SPECIES).toBe('IFR')
    expect(CHART_SPECIES_OPTIONS).toEqual(['IFR', 'VFR', 'ROTA'])
  })

  it('queries /charts via Axios with normalized ICAO and IFR default, preserving backend results', async () => {
    const responseBody: StandardResponseDto<ChartsByTypeDto> = {
      success: true,
      results: 1,
      error: null,
      errorCode: 'Unknown',
      data: {
        ADC: [
          {
            id: 'chart-1',
            icaoCode: 'SBGR',
            type: 'ADC',
            name: 'AERODROME CHART',
            downloadurl: '/charts/view/chart-1',
          },
        ],
      },
    }

    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: responseBody })

    const queryClient = new QueryClient()
    const options = chartsQueryOptions(' sbgr ')
    const result = await queryClient.fetchQuery(options)

    expect(options.queryKey).toEqual(['charts', 'SBGR', 'IFR'])
    expect(getSpy).toHaveBeenCalledWith(
      '/charts',
      expect.objectContaining({
        params: { icaoCode: 'SBGR', especie: 'IFR' },
      }),
    )
    expect(result).toEqual(responseBody)
  })

  it('queries /rotaer via Axios with normalized ICAO and preserves backend results', async () => {
    const responseBody: StandardResponseDto<RotaerDto> = {
      success: true,
      results: 1,
      error: null,
      errorCode: 'Unknown',
      data: {
        icaoCode: 'SBGR',
        name: 'GUARULHOS',
        city: 'GUARULHOS',
        state: 'SP',
        elevationFt: 2461,
        elevationM: 750,
        utcOffset: '-3',
        operationType: 'IFR',
        category: 'INTL',
        runways: [],
        communications: [],
      },
    }

    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: responseBody })

    const queryClient = new QueryClient()
    const options = rotaerQueryOptions(' sbgr ')
    const result = await queryClient.fetchQuery(options)

    expect(options.queryKey).toEqual(['rotaer', 'SBGR'])
    expect(getSpy).toHaveBeenCalledWith(
      '/rotaer',
      expect.objectContaining({
        params: { icaoCode: 'SBGR' },
      }),
    )
    expect(result).toEqual(responseBody)
  })

  it('disables queries for invalid ICAO codes', () => {
    expect(chartsQueryOptions('').enabled).toBe(false)
    expect(chartsQueryOptions('SB1').enabled).toBe(false)
    expect(rotaerQueryOptions('').enabled).toBe(false)
  })
})
