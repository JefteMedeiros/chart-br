import {
  CheckmarkCircle02Icon,
  Download04Icon,
  PlusSignSquareIcon,
  Share08Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { BrandIcon } from '@/components/BrandIcon'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { promptPwaInstall, usePwaInstall } from '@/lib/pwa-install'
import { cn } from '@/lib/utils'

interface PwaInstallButtonProps {
  className?: string
  compactOnMobile?: boolean
}

export function PwaInstallButton({
  className,
  compactOnMobile = false,
}: PwaInstallButtonProps) {
  const { availability, status } = usePwaInstall()
  const [iosGuideOpen, setIosGuideOpen] = useState(false)

  if (status === 'installed-recently') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={cn(
          'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-status-success/35 bg-status-success/10 px-2.5 text-xs leading-4 font-semibold tracking-[0.15px] whitespace-nowrap text-status-success select-none sm:h-[30px]',
          className,
        )}
      >
        <HugeiconsIcon
          icon={CheckmarkCircle02Icon}
          size={15}
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className="sm:hidden">Instalado</span>
        <span className="hidden sm:inline">App instalado</span>
      </span>
    )
  }

  if (availability !== 'prompt' && availability !== 'ios') {
    return null
  }

  const isInstalling = status === 'installing'
  const isIosGuide = availability === 'ios'

  const handleClick = () => {
    if (isIosGuide) {
      setIosGuideOpen(true)
      return
    }
    void promptPwaInstall()
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={isInstalling}
        onClick={handleClick}
        aria-busy={isInstalling || undefined}
        aria-haspopup={isIosGuide ? 'dialog' : undefined}
        aria-expanded={isIosGuide ? iosGuideOpen : undefined}
        aria-label={
          isInstalling
            ? 'Instalando aplicativo Chart BR'
            : 'Instalar aplicativo Chart BR'
        }
        title="Instalar o Chart BR como aplicativo"
        className={cn(
          'group/install h-9 border-accent-primary/30 bg-surface py-0 text-xs leading-4 font-semibold tracking-[0.15px] text-primary shadow-card transition-all duration-fast ease-avionics hover:border-accent-primary/60 hover:bg-accent-primary-soft hover:text-accent-primary active:scale-[0.98] disabled:border-accent-primary/25 disabled:bg-surface disabled:text-secondary motion-reduce:transition-none motion-reduce:active:scale-100 sm:h-auto sm:w-auto sm:gap-2 sm:py-1 sm:pr-2.5 sm:pl-1.5',
          compactOnMobile ? 'size-9 gap-0 px-0' : 'gap-1.5 pr-2.5 pl-1.5',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="relative inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-accent-primary text-accent-on-primary transition-colors duration-fast ease-avionics group-hover/install:bg-accent-primary-hover sm:size-5"
        >
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/10" />
          <HugeiconsIcon
            icon={Download04Icon}
            size={13}
            strokeWidth={2.2}
            className={cn(
              'relative transition-transform duration-fast ease-avionics motion-reduce:transition-none',
              isInstalling
                ? 'animate-pulse'
                : 'group-hover/install:translate-y-[1px]',
            )}
          />
        </span>
        {isInstalling ? (
          <span className={compactOnMobile ? 'hidden sm:inline' : undefined}>
            Instalando...
          </span>
        ) : (
          <>
            {!compactOnMobile ? (
              <span className="sm:hidden">Instalar</span>
            ) : null}
            <span className="hidden sm:inline">Instalar app</span>
          </>
        )}
      </Button>

      {isIosGuide ? (
        <Dialog open={iosGuideOpen} onOpenChange={setIosGuideOpen}>
          <DialogContent className="max-w-md">
            <div aria-hidden="true" className="flex h-[3px] w-full shrink-0">
              <span className="flex-[58] bg-brand-strip-green" />
              <span className="flex-[20] bg-brand-strip-gold" />
              <span className="flex-[22] bg-brand-strip-blue" />
            </div>

            <DialogHeader className="pr-11">
              <div className="flex flex-col gap-0.5">
                <DialogTitle className="font-display text-base leading-6 font-semibold tracking-[-0.01em]">
                  Instalar o Chart BR
                </DialogTitle>
                <DialogDescription className="text-xs leading-4">
                  Adicione à Tela de Início para usar como aplicativo dedicado.
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="flex flex-col gap-4 p-4">
              <div className="flex items-center gap-3 rounded-lg border border-subtle bg-canvas px-3.5 py-3">
                <BrandIcon className="size-11 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-primary">
                      Chart BR
                    </span>
                    <span className="rounded-sm border border-accent-primary/25 bg-accent-primary-soft px-1.5 py-0.5 font-mono tabular-data text-[10px] leading-none font-semibold tracking-[0.5px] text-accent-primary uppercase">
                      PWA
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-4 text-secondary">
                    Acesso em tela cheia, sem abas ou barras do navegador.
                  </p>
                </div>
              </div>

              <ol className="flex flex-col gap-3">
                <li className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] border border-accent-primary/25 bg-accent-primary-soft font-mono tabular-data text-[11px] font-semibold text-accent-primary"
                  >
                    01
                  </span>
                  <p className="text-xs leading-5 text-primary">
                    Toque no botão{' '}
                    <span className="mx-0.5 inline-flex items-center gap-1 rounded-sm border border-subtle bg-surface-subtle px-1.5 py-0.5 align-middle font-medium text-primary">
                      <HugeiconsIcon
                        icon={Share08Icon}
                        size={13}
                        strokeWidth={2}
                        aria-hidden="true"
                        className="text-accent-primary"
                      />
                      <span>Compartilhar</span>
                    </span>{' '}
                    na barra do navegador.
                  </p>
                </li>

                <li className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] border border-accent-primary/25 bg-accent-primary-soft font-mono tabular-data text-[11px] font-semibold text-accent-primary"
                  >
                    02
                  </span>
                  <p className="text-xs leading-5 text-primary">
                    Selecione{' '}
                    <span className="mx-0.5 inline-flex items-center gap-1 rounded-sm border border-subtle bg-surface-subtle px-1.5 py-0.5 align-middle font-medium text-primary">
                      <HugeiconsIcon
                        icon={PlusSignSquareIcon}
                        size={13}
                        strokeWidth={2}
                        aria-hidden="true"
                        className="text-accent-primary"
                      />
                      <span>Adicionar à Tela de Início</span>
                    </span>{' '}
                    e toque em <strong className="font-semibold">Adicionar</strong>.
                  </p>
                </li>
              </ol>
            </div>

            <DialogFooter>
              <DialogClose
                render={<Button size="sm" className="w-full sm:w-auto" />}
              >
                Entendi
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
