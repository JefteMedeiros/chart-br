import {
  RefreshIcon,
  WifiDisconnected01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { recheckConnectivity, useOnlineStatus } from '@/lib/connectivity'

const WORDMARK_GROUPS = [
  ['C', 'H', 'A', 'R', 'T'],
  ['B', 'R'],
] as const

interface OfflineBlockingScreenProps {
  onRetry?: () => boolean
}

export function OfflineBlockingScreen({
  onRetry = recheckConnectivity,
}: OfflineBlockingScreenProps) {
  const [retryFailed, setRetryFailed] = useState(false)
  const retryButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    retryButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const handleRetry = () => {
    const isOnline = onRetry()
    setRetryFailed(!isOnline)
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="offline-blocking-title"
      aria-describedby="offline-blocking-description"
      className="fixed inset-0 z-[100] flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-8 text-primary"
    >
      <div className="flex w-full max-w-md flex-col items-center rounded-xl border border-subtle bg-surface p-6 text-center shadow-card sm:p-8">
        <span
          aria-hidden="true"
          className="mb-6 inline-flex items-center gap-1.5"
        >
          {WORDMARK_GROUPS.map((group, groupIndex) => (
            <span
              key={groupIndex}
              className="inline-flex items-center gap-[2px]"
            >
              {group.map((letter, letterIndex) => (
                <span
                  key={`${groupIndex}-${letterIndex}`}
                  className="font-board relative inline-flex h-6 w-[19px] items-center justify-center overflow-hidden rounded-[4px] border border-flap bg-flap text-[17px] leading-none font-semibold text-flap uppercase select-none"
                >
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/[0.05]" />
                  <span className="relative">{letter}</span>
                  <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-flap-seam" />
                </span>
              ))}
            </span>
          ))}
        </span>

        <HugeiconsIcon
          icon={WifiDisconnected01Icon}
          size={36}
          strokeWidth={1.6}
          aria-hidden="true"
          className="mb-3 text-secondary"
        />

        <span className="font-mono mb-2 text-[11px] font-semibold tracking-wider text-muted uppercase">
          Offline · Sem conexão
        </span>

        <h1
          id="offline-blocking-title"
          className="font-display mb-2 text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance text-primary"
        >
          Sem conexão com a internet
        </h1>

        <p
          id="offline-blocking-description"
          className="max-w-sm text-sm leading-5 text-pretty text-secondary"
        >
          Conecte-se à internet para realizar suas consultas.
        </p>

        <Button
          ref={retryButtonRef}
          onClick={handleRetry}
          className="mt-6"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Tentar novamente</span>
        </Button>

        <p
          role="status"
          aria-live="polite"
          className="mt-3.5 text-xs leading-4 text-muted"
        >
          {retryFailed
            ? 'Ainda sem conexão com a internet. Verifique sua rede e tente novamente.'
            : 'Aguardando reconexão automática…'}
        </p>
      </div>
    </div>
  )
}

interface ConnectivityGuardProps {
  children: ReactNode
}

export function ConnectivityGuard({ children }: ConnectivityGuardProps) {
  const isOnline = useOnlineStatus()

  return (
    <>
      <div aria-hidden={!isOnline || undefined} inert={!isOnline}>
        {children}
      </div>
      {!isOnline ? <OfflineBlockingScreen /> : null}
    </>
  )
}
