// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type BeforeInstallPromptEvent,
  INSTALLED_BANNER_DURATION_MS,
  initPwaInstallListener,
  isIosDevice,
  isStandaloneDisplayMode,
  promptPwaInstall,
  resetPwaInstallStoreForTesting,
} from '@/lib/pwa-install'

function createBeforeInstallPromptEvent(
  outcome: 'accepted' | 'dismissed' = 'accepted',
  promptImpl?: () => Promise<void>,
) {
  const event = new Event('beforeinstallprompt', {
    cancelable: true,
  }) as BeforeInstallPromptEvent & {
    prompt: ReturnType<typeof vi.fn>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
    platforms: ReadonlyArray<string>
  }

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

  const promptMock = vi.fn(
    promptImpl ??
      (async () => {
        resolveChoice({ outcome, platform: 'web' })
      }),
  )

  Object.defineProperties(event, {
    platforms: { value: ['web'] },
    prompt: { value: promptMock },
    userChoice: { value: userChoice },
  })

  return { event, promptMock, resolveChoice }
}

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
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
  standalone?: boolean | undefined
}) {
  if ('userAgent' in props) {
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value: props.userAgent,
    })
  }
  if ('platform' in props) {
    Object.defineProperty(window.navigator, 'platform', {
      configurable: true,
      value: props.platform,
    })
  }
  if ('maxTouchPoints' in props) {
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      configurable: true,
      value: props.maxTouchPoints,
    })
  }
  if ('standalone' in props) {
    Object.defineProperty(window.navigator, 'standalone', {
      configurable: true,
      value: props.standalone,
    })
  }
}

describe('pwa-install detection helpers', () => {
  beforeEach(() => {
    mockMatchMedia()
    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
      platform: 'MacIntel',
      maxTouchPoints: 0,
      standalone: undefined,
    })
  })

  afterEach(() => {
    resetPwaInstallStoreForTesting()
    vi.restoreAllMocks()
  })

  it('detects standalone display modes via matchMedia and iOS navigator.standalone', () => {
    expect(isStandaloneDisplayMode(window)).toBe(false)

    mockMatchMedia({ '(display-mode: standalone)': true })
    expect(isStandaloneDisplayMode(window)).toBe(true)

    mockMatchMedia({ '(display-mode: window-controls-overlay)': true })
    expect(isStandaloneDisplayMode(window)).toBe(true)

    mockMatchMedia()
    setNavigatorProps({ standalone: true })
    expect(isStandaloneDisplayMode(window)).toBe(true)
  })

  it('detects iPhone, iPad, and iPadOS desktop-mode browsers', () => {
    expect(isIosDevice(window.navigator)).toBe(false)

    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
    })
    expect(isIosDevice(window.navigator)).toBe(true)

    // iPadOS 13+ desktop Safari reports MacIntel with multi-touch
    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5,
    })
    expect(isIosDevice(window.navigator)).toBe(true)

    setNavigatorProps({
      userAgent:
        'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/134.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    })
    expect(isIosDevice(window.navigator)).toBe(false)
  })
})

describe('pwa-install store lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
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
    resetPwaInstallStoreForTesting()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('prevents default on beforeinstallprompt and completes install when accepted', async () => {
    const cleanup = initPwaInstallListener()
    const { event, promptMock } = createBeforeInstallPromptEvent('accepted')

    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    const result = await promptPwaInstall()
    expect(promptMock).toHaveBeenCalledTimes(1)
    expect(result).toBe('accepted')

    // Second prompt call is unavailable because the prompt event was consumed
    expect(await promptPwaInstall()).toBe('unavailable')

    vi.advanceTimersByTime(INSTALLED_BANNER_DURATION_MS)
    cleanup()
  })

  it('returns dismissed cleanly and recovers if a new prompt event arrives later', async () => {
    const cleanup = initPwaInstallListener()
    const first = createBeforeInstallPromptEvent('dismissed')

    window.dispatchEvent(first.event)
    expect(await promptPwaInstall()).toBe('dismissed')
    expect(await promptPwaInstall()).toBe('unavailable')

    const second = createBeforeInstallPromptEvent('accepted')
    window.dispatchEvent(second.event)
    expect(await promptPwaInstall()).toBe('accepted')

    cleanup()
  })

  it('handles prompt() errors gracefully without throwing', async () => {
    const cleanup = initPwaInstallListener()
    const failing = createBeforeInstallPromptEvent('dismissed', async () => {
      throw new Error('Prompt failed')
    })

    window.dispatchEvent(failing.event)
    expect(await promptPwaInstall()).toBe('unavailable')

    cleanup()
  })
})
