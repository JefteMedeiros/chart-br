import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/lib/api/client'
import {
  CHART_SPECIES_OPTIONS,
  chartPdfQueryOptions,
  chartsQueryOptions,
  DEFAULT_CHART_SPECIES,
  metarQueryOptions,
  rotaerQueryOptions,
} from '@/lib/api/queries'
import type {
  ChartsByTypeDto,
  MetarDto,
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
    expect(options.staleTime).toBe(2 * 60 * 60 * 1000)
    expect(options.gcTime).toBe(2 * 60 * 60 * 1000)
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
    expect(options.staleTime).toBe(12 * 60 * 60 * 1000)
    expect(options.gcTime).toBe(12 * 60 * 60 * 1000)
    expect(getSpy).toHaveBeenCalledWith(
      '/rotaer',
      expect.objectContaining({
        params: { icaoCode: 'SBGR' },
      }),
    )
    expect(result).toEqual(responseBody)
  })

  it('queries /metar via Axios with normalized ICAO and preserves backend results and optional TAF', async () => {
    const responseBody: StandardResponseDto<MetarDto> = {
      success: true,
      results: 1,
      error: null,
      errorCode: 'Unknown',
      data: {
        loc: 'SBGR',
        metar: 'SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018',
        taf: 'TAF SBGR 281730Z 2818/2924 14010KT 9999 SCT030',
      },
    }

    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: responseBody })

    const queryClient = new QueryClient()
    const options = metarQueryOptions(' sbgr ')
    const result = await queryClient.fetchQuery(options)

    expect(options.queryKey).toEqual(['metar', 'SBGR'])
    expect(getSpy).toHaveBeenCalledWith(
      '/metar',
      expect.objectContaining({
        params: { icaoCode: 'SBGR' },
      }),
    )
    expect(result).toEqual(responseBody)
  })

  it('fetches chart PDFs as ArrayBuffer via Axios mirroring the 2h backend cache with bounded gcTime', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]).buffer
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: pdfBytes })

    const queryClient = new QueryClient()
    const options = chartPdfQueryOptions(' https://api.example.com/charts/view/abc ')
    const result = await queryClient.fetchQuery(options)

    expect(options.queryKey).toEqual([
      'chart-pdf',
      'https://api.example.com/charts/view/abc',
    ])
    expect(options.staleTime).toBe(2 * 60 * 60 * 1000)
    expect(options.gcTime).toBe(15 * 60 * 1000)
    expect(getSpy).toHaveBeenCalledWith(
      'https://api.example.com/charts/view/abc',
      expect.objectContaining({
        responseType: 'arraybuffer',
        headers: { Accept: 'application/pdf' },
      }),
    )
    expect(result).toBe(pdfBytes)
  })

  it('disables queries for invalid ICAO codes and invalid PDF URLs', () => {
    expect(chartsQueryOptions('').enabled).toBe(false)
    expect(chartsQueryOptions('SB1').enabled).toBe(false)
    expect(rotaerQueryOptions('').enabled).toBe(false)
    expect(metarQueryOptions('').enabled).toBe(false)
    expect(metarQueryOptions('1234').enabled).toBe(false)
    expect(chartPdfQueryOptions('').enabled).toBe(false)
    expect(chartPdfQueryOptions('   ').enabled).toBe(false)
    expect(chartPdfQueryOptions('#').enabled).toBe(false)
  })
})
