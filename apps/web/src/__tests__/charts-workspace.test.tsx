// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/components/ThemeProvider'
import { apiClient } from '@/lib/api/client'
import type {
  ChartsByTypeDto,
  RotaerDto,
  StandardResponseDto,
} from '@/lib/api/types'
import {
  buildFlightAirports,
  clearFlightAirports,
  readFlightAirports,
  saveFlightAirports,
  type FlightRouteInput,
} from '@/lib/flight-session'
import { clearRecentAirports, readRecentAirports } from '@/lib/recent-airports'
import { ChartsWorkspace } from '@/components/charts/ChartsWorkspace'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, ...props }: { children: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}))

vi.mock('@/components/charts/PdfChartViewer', () => ({
  PdfChartViewer: ({
    title,
    className,
  }: {
    title: string
    className?: string
  }) => (
    <div data-testid="pdf-viewer" className={className}>
      {title}
    </div>
  ),
}))

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

function renderCharts(
  route: FlightRouteInput,
  queryClient = createTestQueryClient(),
) {
  saveFlightAirports(buildFlightAirports(route))

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ChartsWorkspace />
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

function makeChartsResponse(
  icao: string,
  results: number,
  charts: ChartsByTypeDto = {
    ADC: [
      {
        id: `${icao.toLowerCase()}-adc-1`,
        icaoCode: icao,
        type: 'ADC',
        name: `AERODROME CHART — ${icao}`,
        downloadurl: `/charts/view/${icao.toLowerCase()}-adc-1`,
      },
    ],
  },
): StandardResponseDto<ChartsByTypeDto> {
  return {
    success: true,
    data: charts,
    results,
    error: null,
    errorCode: 'Unknown',
  }
}

function makeRotaerResponse(
  icao: string,
  name: string,
  city: string,
  state: string,
): StandardResponseDto<RotaerDto> {
  return {
    success: true,
    results: 1,
    error: null,
    errorCode: 'Unknown',
    data: {
      icaoCode: icao,
      name,
      city,
      state,
      elevationFt: 2461,
      elevationM: 750,
      utcOffset: '-3',
      operationType: 'IFR',
      category: 'INTL',
      runways: [],
      communications: [],
    },
  }
}

describe('ChartsWorkspace behaviors', () => {
  beforeEach(() => {
    clearRecentAirports()
    clearFlightAirports()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('disables search input and espécie select and renders skeletons while loading', () => {
    vi.spyOn(apiClient, 'get').mockImplementation(
      () => new Promise(() => undefined),
    )

    renderCharts({ origin: 'SBGR' })

    const searchInput = screen.getByLabelText(
      'Filtrar cartas por nome, pista ou fixo',
    ) as HTMLInputElement
    const speciesSelect = screen.getByRole('combobox') as HTMLSelectElement

    expect(searchInput.disabled).toBe(true)
    expect(speciesSelect.disabled).toBe(true)
    expect(screen.getByLabelText('Carregando cartas')).toBeTruthy()
    expect(screen.queryByRole('tablist', { name: 'Filtrar por Tipo' })).toBeNull()
    expect(readRecentAirports()).toEqual([])
    expect(screen.getByRole('main').parentElement?.className).toContain(
      'bg-avionics-backdrop-subtle',
    )
  })

  it('uses backend results directly without recalculating counts and saves aerodrome with ROTAER name once both endpoints succeed', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url, config) => {
      const icao = (config?.params as { icaoCode?: string } | undefined)
        ?.icaoCode
      if (url === '/charts') {
        // Deliberately pass results: 42 with only 1 chart item to verify no frontend count calculation
        return { data: makeChartsResponse(icao ?? 'SBGR', 42) }
      }
      if (url === '/rotaer') {
        const name = icao === 'SBGL' ? 'Galeão' : 'Guarulhos'
        const city = icao === 'SBGL' ? 'Rio de Janeiro' : 'São Paulo'
        const state = icao === 'SBGL' ? 'RJ' : 'SP'
        return { data: makeRotaerResponse(icao ?? 'SBGR', name, city, state) }
      }
      throw new Error(`Unexpected URL: ${url}`)
    })

    renderCharts({ origin: 'SBGR', destination: 'SBGL' })

    await waitFor(() => {
      expect(screen.getByText('42 cartas')).toBeTruthy()
    })

    expect(screen.getByRole('tab', { name: 'Todos (42)' })).toBeTruthy()
    expect(screen.getByText('Guarulhos · São Paulo/SP · Origem')).toBeTruthy()
    const speciesOptions = Array.from(
      (screen.getByRole('combobox') as HTMLSelectElement).options,
    ).map((option) => option.value)
    expect(speciesOptions).toEqual(['IFR', 'VFR', 'ROTA'])

    await waitFor(() => {
      expect(readRecentAirports()).toEqual([
        { icao: 'SBGR', name: 'Guarulhos' },
      ])
    })

    // Clicking the Destino tab loads SBGL and prepends it to recent aerodromes
    fireEvent.click(screen.getByRole('tab', { name: /SBGL · Destino/i }))

    await waitFor(() => {
      expect(readRecentAirports()).toEqual([
        { icao: 'SBGL', name: 'Galeão' },
        { icao: 'SBGR', name: 'Guarulhos' },
      ])
    })
  })

  it('shows Limpar filtros without Nova busca in the empty state when backend returns results: 0', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 0, {}) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('Nenhuma carta encontrada')).toBeTruthy()
    })

    const emptySection = screen.getByLabelText('Nenhuma carta encontrada')
    expect(emptySection.textContent).toContain('Limpar filtros')
    expect(emptySection.textContent).not.toContain('Nova busca')
  })

  it('surfaces backend error messages in the error state and refetches on retry', async () => {
    const axiosError = Object.assign(new Error('Request failed'), {
      isAxiosError: true,
      response: {
        data: {
          success: false,
          data: null,
          results: 0,
          error: 'Aeródromo não encontrado na AISWEB.',
          errorCode: 'NotFound',
        },
      },
    })

    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(axiosError)
      .mockRejectedValueOnce(axiosError)
      .mockImplementation(async (url) => {
        if (url === '/charts') {
          return { data: makeChartsResponse('SBGR', 1) }
        }
        return {
          data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
        }
      })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(
        screen.getByText('Aeródromo não encontrado na AISWEB.'),
      ).toBeTruthy()
    })

    expect(readRecentAirports()).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    expect(getSpy.mock.calls.length).toBeGreaterThanOrEqual(4)
  })

  it('only refetches /charts on retry when /rotaer already succeeded', async () => {
    let chartsAttempts = 0
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        chartsAttempts += 1
        if (chartsAttempts === 1) {
          throw new Error('Temporary charts failure')
        }
        return { data: makeChartsResponse('SBGR', 1) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Tentar novamente' }),
      ).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    const chartsCalls = getSpy.mock.calls.filter(([url]) => url === '/charts')
    const rotaerCalls = getSpy.mock.calls.filter(([url]) => url === '/rotaer')
    expect(chartsCalls).toHaveLength(2)
    expect(rotaerCalls).toHaveLength(1)
  })

  it('filters charts by searchbar query and Tipo pills, showing the no-match message when empty', async () => {
    const multiCharts: ChartsByTypeDto = {
      ADC: [
        {
          id: 'sbgr-adc-1',
          icaoCode: 'SBGR',
          type: 'ADC',
          name: 'AERODROME CHART — GUARULHOS',
          downloadurl: '/charts/view/sbgr-adc-1',
        },
      ],
      IAC: [
        {
          id: 'sbgr-iac-1',
          icaoCode: 'SBGR',
          type: 'IAC',
          name: 'ILS Z RWY 10R',
          downloadurl: '/charts/view/sbgr-iac-1',
        },
      ],
      SID: [
        {
          id: 'sbgr-sid-1',
          icaoCode: 'SBGR',
          type: 'SID',
          name: 'RNAV PUKRO 1A',
          downloadurl: '/charts/view/sbgr-sid-1',
        },
      ],
    }

    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 3, multiCharts) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('3 exibidas')).toBeTruthy()
    })

    // Filter via searchbar
    const searchInput = screen.getByLabelText(
      'Filtrar cartas por nome, pista ou fixo',
    )
    fireEvent.change(searchInput, { target: { value: 'PUKRO' } })

    expect(screen.getByText('1 exibida')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^RNAV PUKRO 1A/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^ILS Z RWY 10R/i })).toBeNull()

    // Non-matching search shows filtered empty copy
    fireEvent.change(searchInput, { target: { value: 'ZZZZZ' } })
    expect(screen.getByText('0 exibidas')).toBeTruthy()
    expect(
      screen.getByText('Nenhuma carta corresponde a este filtro.'),
    ).toBeTruthy()

    // Clear search and filter by Tipo pill
    fireEvent.change(searchInput, { target: { value: '' } })
    fireEvent.click(screen.getByRole('tab', { name: 'IAC (1)' }))

    expect(screen.getByText('1 exibida')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^ILS Z RWY 10R/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^RNAV PUKRO 1A/i })).toBeNull()

    // Reset via Todos pill
    fireEvent.click(screen.getByRole('tab', { name: 'Todos (3)' }))
    expect(screen.getByText('3 exibidas')).toBeTruthy()
  })

  it('fetches new espécie on select change and recovers to IFR via Limpar filtros when empty', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url, config) => {
      const params = config?.params as { especie?: string } | undefined
      if (url === '/charts') {
        if (params?.especie === 'VFR') {
          return { data: makeChartsResponse('SBGR', 0, {}) }
        }
        return { data: makeChartsResponse('SBGR', 1) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    const speciesSelect = screen.getByRole('combobox') as HTMLSelectElement
    fireEvent.change(speciesSelect, { target: { value: 'VFR' } })

    await waitFor(() => {
      expect(screen.getByText('Nenhuma carta encontrada')).toBeTruthy()
    })

    expect(getSpy).toHaveBeenCalledWith(
      '/charts',
      expect.objectContaining({
        params: { icaoCode: 'SBGR', especie: 'VFR' },
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }))

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })
    expect(speciesSelect.value).toBe('IFR')
  })

  it('still renders charts when /rotaer fails, falls back subtitle to role, and does not save to recent aerodromes', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 1) }
      }
      throw new Error('ROTAER unavailable')
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    expect(screen.getByText('Origem')).toBeTruthy()
    expect(readRecentAirports()).toEqual([])
  })

  it('pins and unpins charts in Pasta de Voo and shows empty binder guidance when none are pinned', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 1) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    expect(screen.getByRole('tab', { name: /Pasta de Voo \(0\)/i })).toBeTruthy()

    // Pin chart from master list
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Fixar AERODROME CHART — SBGR na Pasta de Voo',
      }),
    )

    expect(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i })).toBeTruthy()

    // Open Pasta de Voo tab and verify chart is shown
    fireEvent.click(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i }))
    expect(screen.getByText('1 fixada')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: /^AERODROME CHART — SBGR/i }),
    ).toBeTruthy()

    // Unpin -> shows empty binder guidance
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remover AERODROME CHART — SBGR da Pasta de Voo',
      }),
    )
    expect(screen.getByText('0 fixadas')).toBeTruthy()
    expect(
      screen.getByText(/Nenhuma carta fixada ainda/i),
    ).toBeTruthy()
  })

  it('adds an airport via AddAirportPopover, saves it to recents once loaded, and keeps recents intact when removing its tab', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url, config) => {
      const icao =
        (config?.params as { icaoCode?: string } | undefined)?.icaoCode ??
        'SBGR'
      if (url === '/charts') {
        return { data: makeChartsResponse(icao, 1) }
      }
      const name = icao === 'SBKP' ? 'Viracopos' : 'Guarulhos'
      const city = icao === 'SBKP' ? 'Campinas' : 'São Paulo'
      return { data: makeRotaerResponse(icao, name, city, 'SP') }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(readRecentAirports()).toEqual([
        { icao: 'SBGR', name: 'Guarulhos' },
      ])
    })

    // Origem cannot be removed
    expect(screen.queryByRole('button', { name: /Remover SBGR/i })).toBeNull()

    // Add SBKP as Destino via AddAirportPopover
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'Destino' }))
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbkp' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /SBKP · Destino/i })).toBeTruthy()
      expect(readFlightAirports()).toEqual([
        { icao: 'SBGR', role: 'Origem' },
        { icao: 'SBKP', role: 'Destino' },
      ])
      expect(readRecentAirports()).toEqual([
        { icao: 'SBKP', name: 'Viracopos' },
        { icao: 'SBGR', name: 'Guarulhos' },
      ])
    })

    // Pin SBKP's chart, then remove SBKP tab -> pinned chart is cleared, tab is gone, session updated, recents remain (add-only)
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Fixar AERODROME CHART — SBKP na Pasta de Voo',
      }),
    )
    expect(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i })).toBeTruthy()

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover SBKP (Destino)' }),
    )

    expect(screen.queryByRole('tab', { name: /SBKP · Destino/i })).toBeNull()
    expect(screen.getByRole('tab', { name: /Pasta de Voo \(0\)/i })).toBeTruthy()
    expect(readFlightAirports()).toEqual([{ icao: 'SBGR', role: 'Origem' }])
    // SBKP stays in recents (add-only), while SBGR becomes top again when fallback tab activates
    expect(readRecentAirports()).toEqual([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBKP', name: 'Viracopos' },
    ])
  })

  it('treats an ALTN equal to the origin as its own tab and keeps shared pins when it is removed', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url) =>
      url === '/charts'
        ? { data: makeChartsResponse('SBGR', 1) }
        : { data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP') },
    )

    renderCharts({ origin: 'SBGR', destination: 'SBGL', alternate: 'SBGR' })

    const originTab = screen.getByRole('tab', { name: 'SBGR · Origem' })
    const alternateTab = screen.getByRole('tab', { name: 'SBGR · Alternativo' })
    expect(originTab.getAttribute('aria-selected')).toBe('true')
    expect(alternateTab.getAttribute('aria-selected')).toBe('false')

    fireEvent.click(alternateTab)
    expect(originTab.getAttribute('aria-selected')).toBe('false')
    expect(alternateTab.getAttribute('aria-selected')).toBe('true')

    await waitFor(() => {
      expect(
        screen.getByText('Guarulhos · São Paulo/SP · Alternativo'),
      ).toBeTruthy()
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Fixar AERODROME CHART — SBGR na Pasta de Voo',
      }),
    )

    // METAR is per ICAO, so the flight folder lists SBGR only once
    fireEvent.click(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i }))
    expect(screen.getAllByRole('tab', { name: 'SBGR' })).toHaveLength(1)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover SBGR (Alternativo)' }),
    )
    expect(screen.getByRole('tab', { name: 'SBGR · Origem' })).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'SBGR · Alternativo' })).toBeNull()
    expect(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i })).toBeTruthy()
  })

  it('shows separate Origem and Destino tabs when both are the same aerodrome', () => {
    vi.spyOn(apiClient, 'get').mockImplementation(
      () => new Promise(() => undefined),
    )
    renderCharts({ origin: 'SBGR', destination: 'SBGR', alternate: 'SBKP' })

    const destinationTab = screen.getByRole('tab', { name: 'SBGR · Destino' })
    fireEvent.click(destinationTab)
    expect(destinationTab.getAttribute('aria-selected')).toBe('true')
    expect(
      screen
        .getByRole('tab', { name: 'SBGR · Origem' })
        .getAttribute('aria-selected'),
    ).toBe('false')
    expect(screen.getByRole('tab', { name: 'SBKP · Alternativo' })).toBeTruthy()
  })

  it('resets the chart list scroll position when a filter changes', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url) =>
      url === '/charts'
        ? { data: makeChartsResponse('SBGR', 1) }
        : { data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP') },
    )
    renderCharts({ origin: 'SBGR' })

    const row = await screen.findByRole('button', {
      name: /^AERODROME CHART — SBGR/i,
    })
    const list = row.closest('.overflow-y-auto') as HTMLElement
    list.scrollTop = 120
    fireEvent.click(screen.getByRole('tab', { name: 'ADC (1)' }))
    expect(list.scrollTop).toBe(0)
  })

  it('persists added Alternativo and Adicional airports across workspace remounts (page reload)', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url, config) => {
      const icao =
        (config?.params as { icaoCode?: string } | undefined)?.icaoCode ??
        'SBGR'
      if (url === '/charts') {
        return { data: makeChartsResponse(icao, 1) }
      }
      return {
        data: makeRotaerResponse(icao, `Aeroporto ${icao}`, 'São Paulo', 'SP'),
      }
    })

    const { unmount } = renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    // Add Alternativo
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'Alternativo (ALTN)' }))
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbrj' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(
        screen.getByRole('tab', { name: /SBRJ · Alternativo/i }),
      ).toBeTruthy()
    })

    // Add Adicional
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))
    fireEvent.click(screen.getByRole('radio', { name: 'Adicional' }))
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbkp' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(readFlightAirports()).toEqual([
        { icao: 'SBGR', role: 'Origem' },
        { icao: 'SBRJ', role: 'Alternativo' },
        { icao: 'SBKP', role: 'Adicional' },
      ])
    })

    // Simulate full page reload by unmounting and rendering a fresh workspace without re-seeding
    unmount()
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <ThemeProvider>
          <ChartsWorkspace />
        </ThemeProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('tab', { name: /SBGR · Origem/i })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /SBRJ · Alternativo/i })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /SBKP · Adicional/i })).toBeTruthy()
  })

  it('defers PDF rendering on mobile viewports until a chart is tapped, then opens and closes the full-screen viewer', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 1) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(screen.getByText('1 carta')).toBeTruthy()
    })

    // Inline PDF preview is not mounted on mobile before selecting a chart
    expect(screen.queryByTestId('pdf-viewer')).toBeNull()

    // Tapping a chart row opens the full-screen mobile viewer dialog
    fireEvent.click(
      screen.getByRole('button', { name: /^AERODROME CHART — SBGR/i }),
    )

    await waitFor(() => {
      const pdfViewer = screen.getByTestId('pdf-viewer')
      expect(pdfViewer.textContent).toBe('SBGR ADC — AERODROME CHART — SBGR')
      expect(pdfViewer.className).toContain('rounded-none')
      expect(pdfViewer.className).toContain('border-0')
      expect(pdfViewer.parentElement?.className).toContain('p-0')
    })

    // Pin button inside the mobile viewer header is icon-only ghost with no border and toggles pressed state
    const mobilePinButton = screen.getByRole('button', {
      name: 'Fixar AERODROME CHART — SBGR na Pasta de Voo',
    })
    expect(mobilePinButton.textContent?.trim()).toBe('')
    expect(mobilePinButton.className).toContain('border-transparent')
    expect(mobilePinButton.className).not.toContain('border-subtle')
    expect(mobilePinButton.className).not.toContain('border-strong')
    fireEvent.click(mobilePinButton)
    expect(mobilePinButton.getAttribute('aria-pressed')).toBe('true')
    expect(mobilePinButton.className).not.toContain('border-accent-fav')

    // Mobile back button is icon-only ghost with no visible Voltar text or border
    const backButton = screen.getByRole('button', { name: 'Voltar' })
    expect(backButton.textContent?.trim()).toBe('')
    expect(backButton.className).toContain('border-transparent')
    expect(backButton.className).not.toContain('border-subtle')
    expect(backButton.className).not.toContain('border-strong')

    // Clicking Voltar closes the mobile viewer dialog and reveals updated Pasta de Voo count
    fireEvent.click(backButton)

    await waitFor(() => {
      expect(screen.queryByTestId('pdf-viewer')).toBeNull()
    })
    expect(screen.getByRole('tab', { name: /Pasta de Voo \(1\)/i })).toBeTruthy()
  })

  it('shows an unavailable PDF alert and disables Maximizar PDF when a chart has no valid downloadurl', async () => {
    const chartWithoutUrl: ChartsByTypeDto = {
      ADC: [
        {
          id: 'sbgr-adc-missing',
          icaoCode: 'SBGR',
          type: 'ADC',
          name: 'AERODROME CHART — SEM LINK',
          downloadurl: '',
        },
      ],
    }

    vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/charts') {
        return { data: makeChartsResponse('SBGR', 1, chartWithoutUrl) }
      }
      return {
        data: makeRotaerResponse('SBGR', 'Guarulhos', 'São Paulo', 'SP'),
      }
    })

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(
        screen.getByText('Link do PDF indisponível para esta carta.'),
      ).toBeTruthy()
    })

    expect(screen.queryByTestId('pdf-viewer')).toBeNull()
    const maximizeButton = screen.getByRole('button', {
      name: 'Maximizar PDF',
    }) as HTMLButtonElement
    expect(maximizeButton.disabled).toBe(true)
  })

  it('falls back to pt-BR error copy instead of leaking raw English Axios messages', async () => {
    const serverHtmlError = Object.assign(
      new Error('Request failed with status code 503'),
      {
        isAxiosError: true,
        response: {
          status: 503,
          data: '<html>Service Unavailable</html>',
        },
      },
    )

    vi.spyOn(apiClient, 'get').mockRejectedValue(serverHtmlError)

    renderCharts({ origin: 'SBGR' })

    await waitFor(() => {
      expect(
        screen.getByText('Não foi possível carregar as cartas'),
      ).toBeTruthy()
    })

    expect(screen.queryByText(/Request failed with status code/i)).toBeNull()
    expect(
      screen.getByText(
        /O serviço de cartas não respondeu ou retornou um código ICAO inválido/i,
      ),
    ).toBeTruthy()
  })
})
