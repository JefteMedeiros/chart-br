// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConnectivityGuard } from '@/components/OfflineBlockingScreen'

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  })
}

function StatefulWorkspace() {
  const [note, setNote] = useState('')
  return (
    <main>
      <h1>Workspace</h1>
      <input
        aria-label="Código ICAO"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </main>
  )
}

describe('ConnectivityGuard & OfflineBlockingScreen', () => {
  beforeEach(() => {
    setNavigatorOnline(true)
    document.body.style.overflow = ''
  })

  afterEach(() => {
    cleanup()
    setNavigatorOnline(true)
    document.body.style.overflow = ''
    vi.restoreAllMocks()
  })

  it('renders application content without blocking screen while online', () => {
    render(
      <ConnectivityGuard>
        <StatefulWorkspace />
      </ConnectivityGuard>,
    )

    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeTruthy()
    expect(screen.queryByRole('alertdialog')).toBeNull()

    const wrapper = screen.getByRole('main').parentElement
    expect(wrapper?.hasAttribute('inert')).toBe(false)
    expect(wrapper?.getAttribute('aria-hidden')).toBeNull()
  })

  it('shows the full-screen blocking dialog when starting offline and blocks background interaction', () => {
    setNavigatorOnline(false)

    render(
      <ConnectivityGuard>
        <StatefulWorkspace />
      </ConnectivityGuard>,
    )

    const dialog = screen.getByRole('alertdialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(
      screen.getByRole('heading', { name: 'Sem conexão com a internet' }),
    ).toBeTruthy()
    expect(
      screen.getByText('Conecte-se à internet para realizar suas consultas.'),
    ).toBeTruthy()
    expect(dialog.innerHTML).not.toContain('text-status-danger')
    expect(dialog.innerHTML).not.toContain('bg-status-danger')

    const retryButton = screen.getByRole('button', {
      name: 'Tentar novamente',
    })
    expect(document.activeElement).toBe(retryButton)
    expect(document.body.style.overflow).toBe('hidden')

    const wrapper = screen.getByText('Workspace').closest('main')?.parentElement
    expect(wrapper?.hasAttribute('inert')).toBe(true)
    expect(wrapper?.getAttribute('aria-hidden')).toBe('true')
  })

  it('blocks on offline event, preserves mounted state, and unblocks automatically on online event', () => {
    render(
      <ConnectivityGuard>
        <StatefulWorkspace />
      </ConnectivityGuard>,
    )

    const input = screen.getByLabelText('Código ICAO') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'SBGR' } })
    expect(input.value).toBe('SBGR')

    act(() => {
      setNavigatorOnline(false)
      window.dispatchEvent(new Event('offline'))
    })

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')

    act(() => {
      setNavigatorOnline(true)
      window.dispatchEvent(new Event('online'))
    })

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(
      (screen.getByLabelText('Código ICAO') as HTMLInputElement).value,
    ).toBe('SBGR')
  })

  it('shows feedback when retrying while still offline and unblocks when navigator.onLine recovers', () => {
    setNavigatorOnline(false)

    render(
      <ConnectivityGuard>
        <StatefulWorkspace />
      </ConnectivityGuard>,
    )

    expect(screen.getByRole('status').textContent).toContain(
      'Aguardando reconexão automática',
    )

    const retryButton = screen.getByRole('button', {
      name: 'Tentar novamente',
    })
    fireEvent.click(retryButton)

    expect(screen.getByRole('alertdialog')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain(
      'Ainda sem conexão com a internet',
    )

    setNavigatorOnline(true)
    fireEvent.click(retryButton)

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
  })
})
