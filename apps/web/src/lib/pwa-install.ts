import { useSyncExternalStore } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: ReadonlyArray<string>
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export type PwaInstallAvailability =
  | 'unsupported'
  | 'prompt'
  | 'ios'
  | 'installed'

export type PwaInstallStatus = 'idle' | 'installing' | 'installed-recently'

export interface PwaInstallSnapshot {
  availability: PwaInstallAvailability
  status: PwaInstallStatus
}

export const INSTALLED_BANNER_DURATION_MS = 4500

interface StandaloneNavigator extends Navigator {
  standalone?: boolean
}

export function isStandaloneDisplayMode(
  win: Window | undefined = typeof window === 'undefined' ? undefined : window,
): boolean {
  if (!win) {
    return false
  }

  const standaloneMedia =
    win.matchMedia?.('(display-mode: standalone)').matches === true
  const overlayMedia =
    win.matchMedia?.('(display-mode: window-controls-overlay)').matches === true
  const iosStandalone =
    (win.navigator as StandaloneNavigator | undefined)?.standalone === true

  return standaloneMedia || overlayMedia || iosStandalone
}

export function isIosDevice(
  nav: Navigator | undefined = typeof navigator === 'undefined'
    ? undefined
    : navigator,
): boolean {
  if (!nav) {
    return false
  }

  const ua = nav.userAgent ?? ''
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return true
  }

  // iPadOS 13+ reports Macintosh / MacIntel in desktop-mode Safari
  const platform = nav.platform ?? ''
  return platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
let isListening = false
let installedTimer: ReturnType<typeof setTimeout> | null = null
let displayModeCleanup: (() => void) | null = null

const listeners = new Set<() => void>()

let snapshot: PwaInstallSnapshot = {
  availability: computeAvailability(),
  status: 'idle',
}

function computeAvailability(): PwaInstallAvailability {
  if (isStandaloneDisplayMode()) {
    return 'installed'
  }
  if (deferredPrompt) {
    return 'prompt'
  }
  if (isIosDevice()) {
    return 'ios'
  }
  return 'unsupported'
}

function emit(next: PwaInstallSnapshot) {
  if (
    next.availability === snapshot.availability &&
    next.status === snapshot.status
  ) {
    return
  }
  snapshot = next
  for (const listener of listeners) {
    listener()
  }
}

function clearInstalledTimer() {
  if (installedTimer !== null) {
    clearTimeout(installedTimer)
    installedTimer = null
  }
}

function markInstalledRecently() {
  deferredPrompt = null
  clearInstalledTimer()
  emit({
    availability: 'installed',
    status: 'installed-recently',
  })

  installedTimer = setTimeout(() => {
    installedTimer = null
    emit({
      availability: 'installed',
      status: 'idle',
    })
  }, INSTALLED_BANNER_DURATION_MS)
}

function handleBeforeInstallPrompt(event: Event) {
  const installEvent = event as BeforeInstallPromptEvent
  if (typeof installEvent.prompt !== 'function') {
    return
  }

  installEvent.preventDefault()
  deferredPrompt = installEvent
  clearInstalledTimer()
  emit({
    availability: 'prompt',
    status: 'idle',
  })
}

function handleAppInstalled() {
  markInstalledRecently()
}

function handleDisplayModeChange() {
  if (isStandaloneDisplayMode()) {
    deferredPrompt = null
    clearInstalledTimer()
    emit({
      availability: 'installed',
      status: 'idle',
    })
    return
  }

  emit({
    availability: computeAvailability(),
    status: snapshot.status === 'installing' ? 'installing' : 'idle',
  })
}

export function initPwaInstallListener(): () => void {
  if (typeof window === 'undefined') {
    return () => {}
  }

  if (!isListening) {
    isListening = true
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    const standaloneMql = window.matchMedia?.('(display-mode: standalone)')
    if (standaloneMql && typeof standaloneMql.addEventListener === 'function') {
      standaloneMql.addEventListener('change', handleDisplayModeChange)
      displayModeCleanup = () => {
        standaloneMql.removeEventListener('change', handleDisplayModeChange)
      }
    }

    emit({
      availability: computeAvailability(),
      status: snapshot.status,
    })
  }

  return () => {
    if (!isListening) {
      return
    }
    isListening = false
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
    displayModeCleanup?.()
    displayModeCleanup = null
  }
}

export async function promptPwaInstall(): Promise<
  'accepted' | 'dismissed' | 'unavailable'
> {
  if (!deferredPrompt || snapshot.status === 'installing') {
    return 'unavailable'
  }

  const promptEvent = deferredPrompt
  deferredPrompt = null

  emit({
    availability: 'prompt',
    status: 'installing',
  })

  try {
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice

    if (choice.outcome === 'accepted') {
      markInstalledRecently()
      return 'accepted'
    }

    emit({
      availability: computeAvailability(),
      status: 'idle',
    })
    return 'dismissed'
  } catch {
    emit({
      availability: computeAvailability(),
      status: 'idle',
    })
    return 'unavailable'
  }
}

function subscribePwaInstall(listener: () => void): () => void {
  initPwaInstallListener()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getPwaInstallSnapshot(): PwaInstallSnapshot {
  return snapshot
}

const SERVER_SNAPSHOT: PwaInstallSnapshot = {
  availability: 'unsupported',
  status: 'idle',
}

function getServerSnapshot(): PwaInstallSnapshot {
  return SERVER_SNAPSHOT
}

export function usePwaInstall(): PwaInstallSnapshot {
  return useSyncExternalStore(
    subscribePwaInstall,
    getPwaInstallSnapshot,
    getServerSnapshot,
  )
}

export function resetPwaInstallStoreForTesting() {
  if (isListening && typeof window !== 'undefined') {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
    displayModeCleanup?.()
    displayModeCleanup = null
    isListening = false
  }
  deferredPrompt = null
  clearInstalledTimer()
  listeners.clear()
  snapshot = {
    availability: computeAvailability(),
    status: 'idle',
  }
}
