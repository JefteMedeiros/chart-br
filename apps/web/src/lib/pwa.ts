export const SERVICE_WORKER_URL = '/sw.js'

interface RegisterServiceWorkerOptions {
  enabled?: boolean
  serviceWorkerUrl?: string
}

export function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {},
): () => void {
  const {
    enabled = import.meta.env.PROD,
    serviceWorkerUrl = SERVICE_WORKER_URL,
  } = options

  if (
    !enabled ||
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator)
  ) {
    return () => {}
  }

  const register = () => {
    void navigator.serviceWorker.register(serviceWorkerUrl).catch(() => {
      // Ignore registration failures in restricted browser contexts
    })
  }

  if (document.readyState === 'complete') {
    register()
    return () => {}
  }

  window.addEventListener('load', register, { once: true })
  return () => window.removeEventListener('load', register)
}
