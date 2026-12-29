import { useSyncExternalStore } from 'react'

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

function subscribeToDesktopMedia(callback: () => void): () => void {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return () => {}
  }

  const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY)
  mediaQuery.addEventListener('change', callback)
  return () => mediaQuery.removeEventListener('change', callback)
}

function getIsDesktopSnapshot(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return true
  }

  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribeToDesktopMedia,
    getIsDesktopSnapshot,
    () => true,
  )
}
