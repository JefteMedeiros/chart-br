// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddAirportPopover } from '@/components/charts/AddAirportPopover'
import {
  MAX_ADDITIONAL_AIRPORTS,
  type FlightAirport,
} from '@/components/charts/charts-workspace-helpers'

const fullRoute: FlightAirport[] = [
  { icao: 'SBGR', role: 'Origem' },
  { icao: 'SBGL', role: 'Destino' },
  { icao: 'SBRJ', role: 'Alternativo' },
]

function submitAirport(roleName: string, icao: string) {
  fireEvent.click(screen.getByRole('radio', { name: roleName }))
  fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
    target: { value: icao },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))
}

describe('AddAirportPopover behaviors', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('validates missing category, invalid ICAO, and duplicate ICAO already in the flight', async () => {
    const onAddAirport = vi.fn()

    render(
      <AddAirportPopover
        airports={[{ icao: 'SBGR', role: 'Origem' }]}
        hasDestination={false}
        hasAlternate={false}
        additionalCount={0}
        onAddAirport={onAddAirport}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))

    // Submit empty -> both category and ICAO errors
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(
        screen.getByText('Selecione a categoria do aeródromo'),
      ).toBeTruthy()
      expect(
        screen.getByText('Informe um ICAO válido (4 letras)'),
      ).toBeTruthy()
    })
    expect(onAddAirport).not.toHaveBeenCalled()

    // Select Adicional and enter an ICAO already in the flight -> duplicate error
    fireEvent.click(screen.getByRole('radio', { name: 'Adicional' }))
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbgr' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(screen.getByText('SBGR já está neste voo')).toBeTruthy()
    })
    expect(onAddAirport).not.toHaveBeenCalled()

    // Enter a new valid ICAO -> calls onAddAirport with normalized code and role
    submitAirport('Destino', 'sbkp')

    await waitFor(() => {
      expect(onAddAirport).toHaveBeenCalledWith('SBKP', 'Destino')
    })
  })

  it('accepts a destination equal to the origin', async () => {
    const onAddAirport = vi.fn()
    render(
      <AddAirportPopover
        airports={fullRoute.slice(0, 1)}
        hasDestination={false}
        hasAlternate={false}
        additionalCount={0}
        onAddAirport={onAddAirport}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))

    submitAirport('Destino', 'sbgr')
    await waitFor(() => {
      expect(onAddAirport).toHaveBeenCalledWith('SBGR', 'Destino')
    })
  })

  it('rejects an ALTN equal to the destination but accepts one equal to the origin', async () => {
    const onAddAirport = vi.fn()
    render(
      <AddAirportPopover
        airports={fullRoute.slice(0, 2)}
        hasDestination={true}
        hasAlternate={false}
        additionalCount={0}
        onAddAirport={onAddAirport}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))

    submitAirport('Alternativo (ALTN)', 'sbgl')
    await waitFor(() => {
      expect(
        screen.getByText('O alternativo deve ser diferente do destino'),
      ).toBeTruthy()
    })
    expect(onAddAirport).not.toHaveBeenCalled()

    submitAirport('Alternativo (ALTN)', 'sbgr')
    await waitFor(() => {
      expect(onAddAirport).toHaveBeenCalledWith('SBGR', 'Alternativo')
    })
  })

  it('rejects a destination equal to the existing ALTN', async () => {
    const onAddAirport = vi.fn()
    render(
      <AddAirportPopover
        airports={[fullRoute[0], fullRoute[2]]}
        hasDestination={false}
        hasAlternate={true}
        additionalCount={0}
        onAddAirport={onAddAirport}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))

    submitAirport('Destino', 'sbrj')
    await waitFor(() => {
      expect(
        screen.getByText('O alternativo deve ser diferente do destino'),
      ).toBeTruthy()
    })
    expect(onAddAirport).not.toHaveBeenCalled()
  })

  it('auto-selects the only remaining role and disables the trigger when all slots are full', async () => {
    const onAddAirport = vi.fn()

    const { rerender } = render(
      <AddAirportPopover
        airports={fullRoute}
        hasDestination={true}
        hasAlternate={true}
        additionalCount={0}
        onAddAirport={onAddAirport}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Adicionar aeródromo/i }))

    const additionalRadio = screen.getByRole('radio', { name: 'Adicional' })
    expect(additionalRadio.getAttribute('aria-checked')).toBe('true')

    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbkp' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(onAddAirport).toHaveBeenCalledWith('SBKP', 'Adicional')
    })

    // Once all slots (Destino, Alternativo, 2/2 Adicional) are filled, trigger is disabled
    rerender(
      <AddAirportPopover
        airports={[
          ...fullRoute,
          { icao: 'SBKP', role: 'Adicional' },
          { icao: 'SBSP', role: 'Adicional' },
        ]}
        hasDestination={true}
        hasAlternate={true}
        additionalCount={MAX_ADDITIONAL_AIRPORTS}
        onAddAirport={onAddAirport}
      />,
    )

    const trigger = screen.getByRole('button', {
      name: /Adicionar aeródromo/i,
    }) as HTMLButtonElement
    expect(trigger.disabled).toBe(true)
  })
})
