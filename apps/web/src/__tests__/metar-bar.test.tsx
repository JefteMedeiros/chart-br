// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ChartsWorkspaceContext,
  type ChartsWorkspaceContextValue,
} from '@/components/charts/charts-workspace-context'
import { MetarBar } from '@/components/charts/MetarBar'
import { apiClient } from '@/lib/api/client'
import type { MetarDto, StandardResponseDto } from '@/lib/api/types'
import type { FlightAirport } from '@/components/charts/charts-workspace-helpers'

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

function createWorkspaceContextValue(
  overrides: Partial<ChartsWorkspaceContextValue> = {},
): ChartsWorkspaceContextValue {
  const defaultAirports: FlightAirport[] = [{ icao: 'SBGR', role: 'Origem' }]
  return {
    airports: defaultAirports,
    activeTab: 'SBGR',
    activeAirport: defaultAirports[0],
    isBinderView: false,
    existingIcaos: new Set(defaultAirports.map((a) => a.icao)),
    hasDestination: false,
    hasAlternate: false,
    additionalCount: 0,
    pinnedIds: new Set(),
    pinnedCount: 0,
    nameFilter: '',
    speciesFilter: 'IFR',
    effectiveSelectedTipo: 'ALL',
    orderedTipos: [],
    tipoCounts: new Map(),
    filteredCharts: [],
    effectiveSelectedChart: null,
    totalChartsCount: 0,
    totalCountBadgeText: '0 cartas',
    activeAirportSubtitle: 'Origem',
    chartsErrorMessage: undefined,
    effectiveViewState: 'results',
    isChartsLoading: false,
    isRotaerLoading: false,
    isDesktop: true,
    isMobileViewerOpen: false,
    selectTab: vi.fn(),
    addAirport: vi.fn(),
    removeAirport: vi.fn(),
    togglePin: vi.fn(),
    selectChart: vi.fn(),
    closeMobileViewer: vi.fn(),
    setNameFilter: vi.fn(),
    changeSpecies: vi.fn(),
    setSelectedTipo: vi.fn(),
    clearFilters: vi.fn(),
    retry: vi.fn(),
    ...overrides,
  }
}

function renderMetarBar(
  contextOverrides: Partial<ChartsWorkspaceContextValue> = {},
  queryClient = createTestQueryClient(),
) {
  const value = createWorkspaceContextValue(contextOverrides)
  return render(
    <QueryClientProvider client={queryClient}>
      <ChartsWorkspaceContext value={value}>
        <MetarBar />
      </ChartsWorkspaceContext>
    </QueryClientProvider>,
  )
}

function makeMetarResponse(
  loc: string,
  metar: string,
  taf: string | null = null,
  results = 1,
): StandardResponseDto<MetarDto> {
  return {
    success: true,
    results,
    error: null,
    errorCode: 'Unknown',
    data: {
      loc,
      metar,
      taf,
    },
  }
}

describe('MetarBar behaviors', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('starts idle without auto-fetching until the user clicks Carregar METAR', () => {
    const getSpy = vi.spyOn(apiClient, 'get')

    renderMetarBar()

    expect(screen.getByText('METAR ainda não carregado para SBGR')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Carregar METAR' })).toBeTruthy()
    expect(screen.queryByText(/Atualizado /i)).toBeNull()
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('renders a loading skeleton and disables the action button while fetching', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(
      () => new Promise(() => undefined),
    )

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByLabelText('Carregando METAR')).toBeTruthy()
    })

    const button = screen.getByRole('button', {
      name: 'Carregando...',
    }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('loads real METAR, keeps optional TAF collapsed until toggled, and displays last updated time', async () => {
    const metarString = 'SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018'
    const tafString = 'TAF SBGR 281730Z 2818/2924 14010KT 9999 SCT030'

    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: makeMetarResponse('SBGR', metarString, tafString, 1),
    })

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByText(metarString)).toBeTruthy()
    })

    // TAF is hidden by default until user toggles it
    expect(screen.queryByText(tafString)).toBeNull()
    const showTafButton = screen.getByRole('button', { name: 'Ver TAF' })
    expect(showTafButton.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(showTafButton)

    expect(screen.getByText('TAF')).toBeTruthy()
    expect(screen.getByText(tafString)).toBeTruthy()
    const hideTafButton = screen.getByRole('button', { name: 'Ocultar TAF' })
    expect(hideTafButton.getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(hideTafButton)
    expect(screen.queryByText(tafString)).toBeNull()

    expect(screen.getByRole('button', { name: 'Atualizar METAR' })).toBeTruthy()
    const updatedTimestamp = screen.getByText(/^Atualizado \d{2}\/\d{2}/)
    expect(updatedTimestamp.tagName).toBe('TIME')
    expect(updatedTimestamp.getAttribute('datetime')).toBeTruthy()
    expect(getSpy).toHaveBeenCalledWith(
      '/metar',
      expect.objectContaining({ params: { icaoCode: 'SBGR' } }),
    )
  })

  it('omits the TAF toggle and row when backend returns taf: null', async () => {
    const metarString = 'SBGR 282000Z 14012KT 9999 CAVOK 26/16 Q1018'

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: makeMetarResponse('SBGR', metarString, null, 1),
    })

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByText(metarString)).toBeTruthy()
    })

    expect(screen.queryByRole('button', { name: /TAF/i })).toBeNull()
    expect(screen.queryByText('TAF')).toBeNull()
  })

  it('shows empty state copy when backend returns results: 0', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        success: true,
        results: 0,
        error: null,
        errorCode: 'EmptyResponse',
        data: null,
      },
    })

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByText('Nenhum METAR disponível para SBGR.')).toBeTruthy()
    })
    expect(screen.getByRole('button', { name: 'Atualizar METAR' })).toBeTruthy()
  })

  it('surfaces backend error message on failure and retries on Tentar novamente', async () => {
    const axiosError = Object.assign(new Error('Request failed'), {
      isAxiosError: true,
      response: {
        data: {
          success: false,
          data: null,
          results: 0,
          error: 'METAR não encontrado para SBGR.',
          errorCode: 'NotFound',
        },
      },
    })

    const metarString = 'SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018'
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(axiosError)
      .mockResolvedValueOnce({
        data: makeMetarResponse('SBGR', metarString, null, 1),
      })

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'METAR não encontrado para SBGR.',
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    await waitFor(() => {
      expect(screen.getByText(metarString)).toBeTruthy()
    })

    expect(getSpy).toHaveBeenCalledTimes(2)
  })

  it('shows a localized pt-BR error when a network or non-API failure occurs without leaking raw English Axios errors', async () => {
    const networkError = Object.assign(new Error('Network Error'), {
      isAxiosError: true,
      code: 'ERR_NETWORK',
    })

    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(networkError)

    renderMetarBar()

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      )
    })
  })

  it('loads METARs concurrently for all flight airports in Pasta de Voo and switches between them', async () => {
    const airports: FlightAirport[] = [
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
    ]

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (_url, config) => {
      const icao = (config?.params as { icaoCode?: string } | undefined)
        ?.icaoCode
      if (icao === 'SBGL') {
        return {
          data: makeMetarResponse(
            'SBGL',
            'SBGL 282000Z 19008KT 9999 SCT025 28/21 Q1015',
            null,
            1,
          ),
        }
      }
      return {
        data: makeMetarResponse(
          'SBGR',
          'SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018',
          null,
          1,
        ),
      }
    })

    renderMetarBar({
      isBinderView: true,
      activeTab: 'BINDER',
      airports,
      activeAirport: airports[0],
    })

    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(
        screen.getByText('SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018'),
      ).toBeTruthy()
    })

    expect(getSpy).toHaveBeenCalledWith(
      '/metar',
      expect.objectContaining({ params: { icaoCode: 'SBGR' } }),
    )
    expect(getSpy).toHaveBeenCalledWith(
      '/metar',
      expect.objectContaining({ params: { icaoCode: 'SBGL' } }),
    )
    expect(screen.getByRole('button', { name: 'Atualizar METAR' })).toBeTruthy()
    expect(screen.getByText(/^Atualizado \d{2}\/\d{2}/)).toBeTruthy()

    fireEvent.click(screen.getByRole('tab', { name: 'SBGL' }))

    expect(
      screen.getByText('SBGL 282000Z 19008KT 9999 SCT025 28/21 Q1015'),
    ).toBeTruthy()
    expect(screen.getByText(/^Atualizado \d{2}\/\d{2}/)).toBeTruthy()
  })

  it('in Pasta de Voo only fetches missing airports on Carregar METAR and refreshes all on Atualizar METAR', async () => {
    const airports: FlightAirport[] = [
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
    ]
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(
      ['metar', 'SBGR'],
      makeMetarResponse(
        'SBGR',
        'SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018',
        null,
        1,
      ),
    )

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (_url, config) => {
      const icao = (config?.params as { icaoCode?: string } | undefined)
        ?.icaoCode
      if (icao === 'SBGL') {
        return {
          data: makeMetarResponse(
            'SBGL',
            'SBGL 282000Z 19008KT 9999 SCT025 28/21 Q1015',
            null,
            1,
          ),
        }
      }
      return {
        data: makeMetarResponse(
          'SBGR',
          'SBGR 282100Z 15010KT 9999 FEW035 25/16 Q1019',
          null,
          1,
        ),
      }
    })

    renderMetarBar(
      {
        isBinderView: true,
        activeTab: 'BINDER',
        airports,
        activeAirport: airports[0],
      },
      queryClient,
    )

    // SBGR is already cached, so Carregar METAR should only fetch SBGL
    fireEvent.click(screen.getByRole('button', { name: 'Carregar METAR' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Atualizar METAR' })).toBeTruthy()
    })

    expect(getSpy).toHaveBeenCalledTimes(1)
    expect(getSpy).toHaveBeenCalledWith(
      '/metar',
      expect.objectContaining({ params: { icaoCode: 'SBGL' } }),
    )

    // Once all are loaded, clicking Atualizar METAR refreshes both airports
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar METAR' }))

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(3)
    })
  })
})
