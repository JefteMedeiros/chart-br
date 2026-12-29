// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddAirportPopover } from '@/components/charts/AddAirportPopover'
import { MAX_ADDITIONAL_AIRPORTS } from '@/components/charts/charts-workspace-helpers'

describe('AddAirportPopover behaviors', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('validates missing category, invalid ICAO, and duplicate ICAO already in the flight', async () => {
    const onAddAirport = vi.fn()

    render(
      <AddAirportPopover
        existingIcaos={new Set(['SBGR'])}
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

    // Select Destino and enter an ICAO already in the flight -> duplicate error
    fireEvent.click(screen.getByRole('radio', { name: 'Destino' }))
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbgr' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(screen.getByText('SBGR já está neste voo')).toBeTruthy()
    })
    expect(onAddAirport).not.toHaveBeenCalled()

    // Enter a new valid ICAO -> calls onAddAirport with normalized code and role
    fireEvent.input(screen.getByLabelText(/Código ICAO/i), {
      target: { value: 'sbkp' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }))

    await waitFor(() => {
      expect(onAddAirport).toHaveBeenCalledWith('SBKP', 'Destino')
    })
  })

  it('auto-selects the only remaining role and disables the trigger when all slots are full', async () => {
    const onAddAirport = vi.fn()

    const { rerender } = render(
      <AddAirportPopover
        existingIcaos={new Set(['SBGR', 'SBGL', 'SBRJ'])}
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
        existingIcaos={new Set(['SBGR', 'SBGL', 'SBRJ', 'SBKP', 'SBSP'])}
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
