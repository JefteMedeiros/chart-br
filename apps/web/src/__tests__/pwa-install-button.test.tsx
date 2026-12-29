// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppHeader } from '@/components/AppHeader'
import { ThemeProvider } from '@/components/ThemeProvider'
import {
  type BeforeInstallPromptEvent,
  INSTALLED_BANNER_DURATION_MS,
  resetPwaInstallStoreForTesting,
} from '@/lib/pwa-install'

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    to,
    ...props
  }: {
    children: ReactNode
    to?: string
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}))

function mockMatchMedia(matches: Record<string, boolean> = {}) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: Boolean(matches[query]),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

function setNavigatorProps(props: {
  userAgent: string
  platform: string
  maxTouchPoints: number
  standalone?: boolean
}) {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    value: props.userAgent,
  })
  Object.defineProperty(window.navigator, 'platform', {
    configurable: true,
    value: props.platform,
  })
  Object.defineProperty(window.navigator, 'maxTouchPoints', {
    configurable: true,
    value: props.maxTouchPoints,
  })
  Object.defineProperty(window.navigator, 'standalone', {
    configurable: true,
    value: props.standalone,
  })
}

function createDeferredPromptEvent() {
  const event = new Event('beforeinstallprompt', {
    cancelable: true,
  }) as BeforeInstallPromptEvent

  let resolveChoice!: (value: {
    outcome: 'accepted' | 'dismissed'
    platform: string
  }) => void

  const userChoice = new Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>((resolve) => {
    resolveChoice = resolve
  })

  const promptMock = vi.fn().mockResolvedValue(undefined)

  Object.defineProperties(event, {
    platforms: { value: ['web'] },
    prompt: { value: promptMock },
    userChoice: { value: userChoice },
  })

  return { event, promptMock, resolveChoice }
}

function renderHeader() {
  return render(
    <ThemeProvider>
      <AppHeader />
    </ThemeProvider>,
  )
}

describe('PwaInstallButton', () => {
  beforeEach(() => {
    mockMatchMedia()
    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
      platform: 'Win32',
      maxTouchPoints: 0,
      standalone: undefined,
    })
    resetPwaInstallStoreForTesting()
  })

  afterEach(() => {
    cleanup()
    resetPwaInstallStoreForTesting()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('stays hidden when install prompt is unavailable or app is already standalone', () => {
    renderHeader()

    expect(
      screen.queryByRole('button', { name: /Instalar aplicativo Chart BR/i }),
    ).toBeNull()

    cleanup()
    mockMatchMedia({ '(display-mode: standalone)': true })
    resetPwaInstallStoreForTesting()
    renderHeader()

    expect(
      screen.queryByRole('button', { name: /Instalar aplicativo Chart BR/i }),
    ).toBeNull()
  })

  it('appears on beforeinstallprompt, shows pending state while installing, and confirms installation before hiding', async () => {
    vi.useFakeTimers()
    renderHeader()

    const { event, promptMock, resolveChoice } = createDeferredPromptEvent()

    act(() => {
      window.dispatchEvent(event)
    })

    const installButton = screen.getByRole('button', {
      name: 'Instalar aplicativo Chart BR',
    }) as HTMLButtonElement
    expect(installButton.disabled).toBe(false)
    expect(installButton.textContent).toContain('Instalar app')

    fireEvent.click(installButton)

    expect(promptMock).toHaveBeenCalledTimes(1)
    expect(installButton.disabled).toBe(true)
    expect(installButton.getAttribute('aria-busy')).toBe('true')
    expect(installButton.textContent).toContain('Instalando...')

    await act(async () => {
      resolveChoice({ outcome: 'accepted', platform: 'web' })
      await Promise.resolve()
    })

    const statusBadge = screen.getByRole('status')
    expect(statusBadge.textContent).toContain('App instalado')
    expect(
      screen.queryByRole('button', { name: /Instalar aplicativo Chart BR/i }),
    ).toBeNull()

    act(() => {
      vi.advanceTimersByTime(INSTALLED_BANNER_DURATION_MS)
    })

    expect(screen.queryByRole('status')).toBeNull()
  })

  it('hides the button when the user dismisses the native install prompt', async () => {
    renderHeader()

    const { event, resolveChoice } = createDeferredPromptEvent()
    act(() => {
      window.dispatchEvent(event)
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Instalar aplicativo Chart BR' }),
    )

    await act(async () => {
      resolveChoice({ outcome: 'dismissed', platform: 'web' })
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Instalar aplicativo Chart BR/i }),
      ).toBeNull()
    })
  })

  it('shows the confirmation badge when appinstalled fires externally', () => {
    vi.useFakeTimers()
    renderHeader()

    const { event } = createDeferredPromptEvent()
    act(() => {
      window.dispatchEvent(event)
    })

    expect(
      screen.getByRole('button', { name: 'Instalar aplicativo Chart BR' }),
    ).toBeTruthy()

    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(screen.getByRole('status').textContent).toContain('App instalado')

    act(() => {
      vi.advanceTimersByTime(INSTALLED_BANNER_DURATION_MS)
    })

    expect(screen.queryByRole('status')).toBeNull()
  })

  it('opens the guided install dialog on iOS browsers and closes it via Entendi', async () => {
    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
      standalone: false,
    })
    resetPwaInstallStoreForTesting()

    renderHeader()

    const installButton = screen.getByRole('button', {
      name: 'Instalar aplicativo Chart BR',
    })
    expect(installButton.getAttribute('aria-haspopup')).toBe('dialog')

    fireEvent.click(installButton)

    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent).toContain('Instalar o Chart BR')
    expect(dialog.textContent).toContain('Compartilhar')
    expect(dialog.textContent).toContain('Adicionar à Tela de Início')

    fireEvent.click(screen.getByRole('button', { name: 'Entendi' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })

  it('hides the button on iOS when already launched in standalone mode', () => {
    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
      standalone: true,
    })
    resetPwaInstallStoreForTesting()

    renderHeader()

    expect(
      screen.queryByRole('button', { name: /Instalar aplicativo Chart BR/i }),
    ).toBeNull()
  })
})
