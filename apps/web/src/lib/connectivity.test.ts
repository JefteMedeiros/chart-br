// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getOnlineSnapshot,
  recheckConnectivity,
  subscribeToConnectivity,
} from '@/lib/connectivity'

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  })
}

describe('connectivity', () => {
  afterEach(() => {
    setNavigatorOnline(true)
    vi.restoreAllMocks()
  })

  it('returns navigator.onLine from getOnlineSnapshot', () => {
    setNavigatorOnline(true)
    expect(getOnlineSnapshot()).toBe(true)

    setNavigatorOnline(false)
    expect(getOnlineSnapshot()).toBe(false)
  })

  it('notifies subscribers on offline/online events and unsubscribes cleanly', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToConnectivity(listener)

    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    window.dispatchEvent(new Event('offline'))
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('recheckConnectivity returns current status and notifies listeners', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToConnectivity(listener)

    setNavigatorOnline(false)
    expect(recheckConnectivity()).toBe(false)
    expect(listener).toHaveBeenCalledTimes(1)

    setNavigatorOnline(true)
    expect(recheckConnectivity()).toBe(true)
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
  })
})
