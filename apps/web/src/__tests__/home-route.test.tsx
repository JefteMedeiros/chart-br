// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/components/ThemeProvider'
import { apiClient } from '@/lib/api/client'
import { clearFlightAirports, readFlightAirports } from '@/lib/flight-session'
import { addRecentAirports, clearRecentAirports } from '@/lib/recent-airports'
import { HomePage } from '@/components/home/HomePage'

const navigateMock = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
  Link: ({ children, ...props }: { children: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
}))

function renderHome(queryClient = new QueryClient()) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <HomePage />
        </ThemeProvider>
      </QueryClientProvider>,
    ),
  }
}

describe('HomeRoute behaviors', () => {
  beforeEach(() => {
    clearRecentAirports()
    clearFlightAirports()
    navigateMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('starts with no mocked recent aerodromes and hides the recent clear button', () => {
    renderHome()

    expect(
      screen.getByText('Os aeródromos consultados aparecerão aqui.'),
    ).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Limpar aeródromos recentes' }),
    ).toBeNull()
  })

  it('keeps the form Limpar button disabled until a field is filled, then clears only form fields', () => {
    addRecentAirports([{ icao: 'SBGR', name: 'Guarulhos' }])
    renderHome()

    const clearFormButton = screen.getByRole('button', { name: 'Limpar' }) as HTMLButtonElement
    const originInput = screen.getByLabelText(/DEP · Origem/i) as HTMLInputElement
    const destInput = screen.getByLabelText(/DEST · Opcional/i) as HTMLInputElement
    const altInput = screen.getByLabelText(/ALTN · Opcional/i) as HTMLInputElement

    expect(clearFormButton.disabled).toBe(true)

    fireEvent.input(originInput, { target: { value: 'SBRB' } })
    fireEvent.input(destInput, { target: { value: 'SBAC' } })
    fireEvent.input(altInput, { target: { value: 'SBFZ' } })

    expect(clearFormButton.disabled).toBe(false)

    fireEvent.click(clearFormButton)

    expect(originInput.value).toBe('')
    expect(destInput.value).toBe('')
    expect(altInput.value).toBe('')
    expect(clearFormButton.disabled).toBe(true)
    // Recent aerodromes remain untouched
    expect(screen.getByText('Guarulhos')).toBeTruthy()
  })

  it('clears stored recent aerodromes via the recent clear button', () => {
    addRecentAirports([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL', name: 'Galeão' },
    ])
    renderHome()

    const clearRecentButton = screen.getByRole('button', {
      name: 'Limpar aeródromos recentes',
    })
    fireEvent.click(clearRecentButton)

    expect(
      screen.getByText('Os aeródromos consultados aparecerão aqui.'),
    ).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Limpar aeródromos recentes' }),
    ).toBeNull()
  })

  it('fills origin -> destination -> alternate sequentially from recent chips and focuses next inputs then Buscar cartas on desktop', async () => {
    addRecentAirports([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBRJ', name: 'Santos Dumont' },
    ])
    renderHome()

    const originInput = screen.getByLabelText(/DEP · Origem/i) as HTMLInputElement
    const destInput = screen.getByLabelText(/DEST · Opcional/i) as HTMLInputElement
    const altInput = screen.getByLabelText(/ALTN · Opcional/i) as HTMLInputElement
    const submitButton = screen.getByRole('button', { name: 'Buscar cartas' })

    fireEvent.click(screen.getByRole('button', { name: /SBGR/i }))
    expect(originInput.value).toBe('SBGR')
    expect(destInput.value).toBe('')
    await waitFor(() => {
      expect(document.activeElement).toBe(destInput)
    })

    fireEvent.click(screen.getByRole('button', { name: /SBGL/i }))
    expect(destInput.value).toBe('SBGL')
    expect(altInput.value).toBe('')
    await waitFor(() => {
      expect(document.activeElement).toBe(altInput)
    })

    fireEvent.click(screen.getByRole('button', { name: /SBRJ/i }))
    expect(altInput.value).toBe('SBRJ')
    expect(document.activeElement).toBe(submitButton)
  })

  it('does not focus inputs on mobile when selecting recent aerodromes until the user taps an input', async () => {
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
    const inputFocusSpy = vi.spyOn(HTMLInputElement.prototype, 'focus')

    addRecentAirports([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBRJ', name: 'Santos Dumont' },
    ])
    renderHome()

    const originInput = screen.getByLabelText(/DEP · Origem/i) as HTMLInputElement
    const destInput = screen.getByLabelText(/DEST · Opcional/i) as HTMLInputElement
    const altInput = screen.getByLabelText(/ALTN · Opcional/i) as HTMLInputElement

    fireEvent.click(screen.getByRole('button', { name: /SBGR/i }))
    fireEvent.click(screen.getByRole('button', { name: /SBGL/i }))
    fireEvent.click(screen.getByRole('button', { name: /SBRJ/i }))

    // Flush react-hook-form's internal setTimeout-based setFocus queue
    await new Promise((resolve) => setTimeout(resolve, 25))

    expect(originInput.value).toBe('SBGR')
    expect(destInput.value).toBe('SBGL')
    expect(altInput.value).toBe('SBRJ')
    expect(inputFocusSpy).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(originInput)
    expect(document.activeElement).not.toBe(destInput)
    expect(document.activeElement).not.toBe(altInput)

    // Explicitly tapping/focusing an input still works normally on mobile
    destInput.focus()
    expect(inputFocusSpy).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(destInput)
  })

  it('does not auto-focus inputs on coarse-pointer touch devices when selecting recent aerodromes', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(min-width: 1024px)' || query === '(pointer: coarse)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    const inputFocusSpy = vi.spyOn(HTMLInputElement.prototype, 'focus')

    addRecentAirports([{ icao: 'SBGR', name: 'Guarulhos' }])
    renderHome()

    const originInput = screen.getByLabelText(/DEP · Origem/i) as HTMLInputElement
    const destInput = screen.getByLabelText(/DEST · Opcional/i) as HTMLInputElement

    fireEvent.click(screen.getByRole('button', { name: /SBGR/i }))
    await new Promise((resolve) => setTimeout(resolve, 25))

    expect(originInput.value).toBe('SBGR')
    expect(inputFocusSpy).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(destInput)
  })

  it('saves flight airports to session storage, navigates cleanly to /charts without URL params, and prefetches /charts and /rotaer', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        success: true,
        data: {},
        results: 0,
        error: null,
        errorCode: 'Unknown',
      },
    })

    renderHome()

    fireEvent.input(screen.getByLabelText(/DEP · Origem/i), {
      target: { value: 'sbgr' },
    })
    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: 'sbgl' },
    })
    fireEvent.input(screen.getByLabelText(/ALTN · Opcional/i), {
      target: { value: 'sbrj' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/charts',
      })
    })

    expect(readFlightAirports()).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBRJ', role: 'Alternativo' },
    ])

    expect(getSpy).toHaveBeenCalledWith(
      '/charts',
      expect.objectContaining({
        params: { icaoCode: 'SBGR', especie: 'IFR' },
      }),
    )
    expect(getSpy).toHaveBeenCalledWith(
      '/rotaer',
      expect.objectContaining({
        params: { icaoCode: 'SBGR' },
      }),
    )
  })

  it('displays validation errors for empty/invalid ICAO inputs and blocks navigation', async () => {
    const getSpy = vi.spyOn(apiClient, 'get')
    renderHome()

    // Empty submit -> origin error
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    await waitFor(() => {
      expect(
        screen.getByText('Informe o ICAO de origem (4 letras)'),
      ).toBeTruthy()
    })
    expect(navigateMock).not.toHaveBeenCalled()
    expect(getSpy).not.toHaveBeenCalled()

    // Valid origin + invalid destination and alternate -> optional field errors
    fireEvent.input(screen.getByLabelText(/DEP · Origem/i), {
      target: { value: 'SBGR' },
    })
    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: '12' },
    })
    fireEvent.input(screen.getByLabelText(/ALTN · Opcional/i), {
      target: { value: 'SB1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    await waitFor(() => {
      expect(screen.getAllByText('Código ICAO inválido (4 letras)')).toHaveLength(
        2,
      )
    })
    expect(navigateMock).not.toHaveBeenCalled()
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('blocks an alternate equal to the destination and clears the error when the destination changes', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} })
    renderHome()

    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: 'sbgl' },
    })
    fireEvent.input(screen.getByLabelText(/ALTN · Opcional/i), {
      target: { value: 'SBGL' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    // Reported together with the missing origin
    await waitFor(() => {
      expect(
        screen.getByText('Informe o ICAO de origem (4 letras)'),
      ).toBeTruthy()
      expect(
        screen.getByText('O alternativo deve ser diferente do destino'),
      ).toBeTruthy()
    })
    expect(navigateMock).not.toHaveBeenCalled()

    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: 'SBRJ' },
    })
    await waitFor(() => {
      expect(
        screen.queryByText('O alternativo deve ser diferente do destino'),
      ).toBeNull()
    })
  })

  it('keeps a destination equal to the origin instead of dropping it', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} })
    renderHome()

    fireEvent.input(screen.getByLabelText(/DEP · Origem/i), {
      target: { value: 'SBGR' },
    })
    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: 'sbgr' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/charts' })
    })
    expect(readFlightAirports()).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGR', role: 'Destino' },
    ])
  })

  it('accepts an alternate equal to the origin', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} })
    renderHome()

    fireEvent.input(screen.getByLabelText(/DEP · Origem/i), {
      target: { value: 'SBGR' },
    })
    fireEvent.input(screen.getByLabelText(/DEST · Opcional/i), {
      target: { value: 'SBGL' },
    })
    fireEvent.input(screen.getByLabelText(/ALTN · Opcional/i), {
      target: { value: 'sbgr' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar cartas' }))

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/charts' })
    })
    expect(readFlightAirports()).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBGR', role: 'Alternativo' },
    ])
  })

  it('fills the next empty field when origin was manually typed before clicking a recent chip', () => {
    addRecentAirports([{ icao: 'SBGL', name: 'Galeão' }])
    renderHome()

    const originInput = screen.getByLabelText(/DEP · Origem/i) as HTMLInputElement
    const destInput = screen.getByLabelText(/DEST · Opcional/i) as HTMLInputElement

    fireEvent.focus(originInput)
    fireEvent.input(originInput, { target: { value: 'SBGR' } })
    fireEvent.click(screen.getByRole('button', { name: /SBGL/i }))

    expect(originInput.value).toBe('SBGR')
    expect(destInput.value).toBe('SBGL')
  })

  it('configures mobile-friendly ICAO input hints and keeps the header theme toggle accessible', () => {
    renderHome()

    for (const label of [/DEP · Origem/i, /DEST · Opcional/i, /ALTN · Opcional/i]) {
      const input = screen.getByLabelText(label)
      expect(input.getAttribute('autocapitalize')).toBe('characters')
      expect(input.getAttribute('enterkeyhint')).toBe('search')
      expect(input.getAttribute('maxlength')).toBe('4')
    }

    const themeButton = screen.getByRole('button', {
      name: /Alternar para Modo (Claro|Escuro)/i,
    })
    const initialPressed = themeButton.getAttribute('aria-pressed')
    fireEvent.click(themeButton)
    expect(themeButton.getAttribute('aria-pressed')).not.toBe(initialPressed)

    const pageShell = screen.getByRole('main').parentElement
    expect(pageShell?.className).toContain('bg-avionics-backdrop')
  })
})
