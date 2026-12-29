// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker, SERVICE_WORKER_URL } from '@/lib/pwa'
import { applyThemeToDocument, THEME_META_COLORS } from '@/lib/theme'

describe('registerServiceWorker', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.head.innerHTML = ''
  })

  it('does not register when disabled', () => {
    const register = vi.fn().mockResolvedValue({})
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    })

    registerServiceWorker({ enabled: false })
    expect(register).not.toHaveBeenCalled()
  })

  it('registers /sw.js immediately when enabled and document is complete', () => {
    const register = vi.fn().mockResolvedValue({})
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    })
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'complete',
    })

    registerServiceWorker({ enabled: true })
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL)
  })

  it('defers registration until window load when document is loading', () => {
    const register = vi.fn().mockResolvedValue({})
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    })
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'loading',
    })

    const cleanup = registerServiceWorker({ enabled: true })
    expect(register).not.toHaveBeenCalled()

    window.dispatchEvent(new Event('load'))
    expect(register).toHaveBeenCalledTimes(1)
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL)
    cleanup()
  })

  it('swallows service worker registration failures cleanly', async () => {
    const register = vi.fn().mockRejectedValue(new Error('SecurityError'))
    Object.defineProperty(window.navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    })
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'complete',
    })

    expect(() => registerServiceWorker({ enabled: true })).not.toThrow()
    await Promise.resolve()
    expect(register).toHaveBeenCalledTimes(1)
  })
})

describe('applyThemeToDocument theme-color sync', () => {
  afterEach(() => {
    document.head.innerHTML = ''
    document.documentElement.classList.remove('dark')
    delete document.documentElement.dataset.theme
  })

  it('updates meta[name="theme-color"] for light and dark themes', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = THEME_META_COLORS.light
    document.head.appendChild(meta)

    applyThemeToDocument('dark')
    expect(meta.getAttribute('content')).toBe(THEME_META_COLORS.dark)
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    applyThemeToDocument('light')
    expect(meta.getAttribute('content')).toBe(THEME_META_COLORS.light)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
