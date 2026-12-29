import { useSyncExternalStore } from 'react'

type ConnectivityListener = () => void

const listeners = new Set<ConnectivityListener>()

export function getOnlineSnapshot(): boolean {
  if (typeof navigator === 'undefined') {
    return true
  }
  return navigator.onLine
}

export function subscribeToConnectivity(
  listener: ConnectivityListener,
): () => void {
  listeners.add(listener)

  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener)
    }
  }

  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

export function recheckConnectivity(): boolean {
  const isOnline = getOnlineSnapshot()
  for (const listener of listeners) {
    listener()
  }
  return isOnline
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeToConnectivity,
    getOnlineSnapshot,
    () => true,
  )
}
