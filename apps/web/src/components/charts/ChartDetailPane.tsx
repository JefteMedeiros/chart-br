import {
  ArrowLeft01Icon,
  Bookmark02Icon,
  BookmarkCheck02Icon,
  Maximize01Icon,
  Minimize01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import {
  PdfChartViewer,
  type ChartRotation,
} from '@/components/charts/PdfChartViewer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getChartTipoBadgeClass } from '@/components/charts/charts-workspace-helpers'
import { cn } from '@/lib/utils'

const SEARCH_PDF_DEBOUNCE_MS = 250

function stepRotation(current: ChartRotation, delta: 90 | -90): ChartRotation {
  return ((((current + delta) % 360) + 360) % 360) as ChartRotation
}

export function ChartDetailPane() {
  const {
    effectiveSelectedChart: chart,
    nameFilter,
    pinnedIds,
    isDesktop,
    isMobileViewerOpen,
    togglePin,
    closeMobileViewer,
  } = useChartsWorkspace()
  const [isMaximized, setIsMaximized] = useState(false)
  const [debouncedNameFilter, setDebouncedNameFilter] = useState(nameFilter)
  const [rotationsByChartId, setRotationsByChartId] = useState<
    Record<string, ChartRotation>
  >({})

  useEffect(() => {
    if (nameFilter === debouncedNameFilter) {
      return
    }

    const timer = window.setTimeout(() => {
      setDebouncedNameFilter(nameFilter)
    }, SEARCH_PDF_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [nameFilter, debouncedNameFilter])

  const isTypingNameFilter = nameFilter !== debouncedNameFilter

  if (!chart) {
    if (!isDesktop) {
      return null
    }

    return (
      <div className="col-span-12 flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-subtle bg-surface p-6 text-center shadow-card transition-colors lg:col-span-7">
        <p className="text-sm text-secondary">
          Selecione uma carta na lista ao lado para pré-visualizar.
        </p>
      </div>
    )
  }

  const isPinned = pinnedIds.has(chart.id)
  const pdfTitle = `${chart.icaoCode} ${chart.type} — ${chart.name}`
  const trimmedDownloadUrl = chart.downloadUrl.trim()
  const pdfUrl =
    trimmedDownloadUrl !== '' && !trimmedDownloadUrl.startsWith('#')
      ? trimmedDownloadUrl
      : null
  const rotation: ChartRotation = rotationsByChartId[chart.id] ?? 0
  const isDialogOpen = isDesktop ? isMaximized : isMobileViewerOpen

  const handleDialogOpenChange = (open: boolean) => {
    if (isDesktop) {
      setIsMaximized(open)
    } else if (!open) {
      closeMobileViewer()
    }
  }

  const handleRotate = (delta: 90 | -90) => {
    setRotationsByChartId((current) => ({
      ...current,
      [chart.id]: stepRotation(current[chart.id] ?? 0, delta),
    }))
  }

  const handleResetRotation = () => {
    setRotationsByChartId((current) => ({
      ...current,
      [chart.id]: 0,
    }))
  }

  return (
    <>
      {isDesktop ? (
        <div className="col-span-12 flex flex-col gap-4 rounded-lg border border-subtle bg-surface p-6 shadow-card transition-colors lg:col-span-7">
          <div className="flex flex-col gap-2 border-b border-subtle pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="px-2 py-1">
                  {chart.icaoCode}
                </Badge>
                <Badge
                  className={cn(
                    'px-2 py-1',
                    getChartTipoBadgeClass(chart.type),
                  )}
                >
                  {chart.type}
                </Badge>
                <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
                  {chart.meta}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => togglePin(chart.id)}
                  aria-pressed={isPinned}
                  className={cn(
                    'gap-1 px-2.5 tracking-[0.2px]',
                    isPinned
                      ? 'border-accent-fav bg-accent-fav-soft text-accent-fav hover:border-accent-fav'
                      : 'hover:border-accent-fav',
                  )}
                >
                  <HugeiconsIcon
                    icon={isPinned ? BookmarkCheck02Icon : Bookmark02Icon}
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>{isPinned ? 'Fixada' : 'Fixar'}</span>
                </Button>

                <Button
                  size="xs"
                  disabled={!pdfUrl}
                  onClick={() => setIsMaximized(true)}
                  className="gap-1 px-2.5 tracking-[0.2px]"
                >
                  <HugeiconsIcon
                    icon={Maximize01Icon}
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>Maximizar PDF</span>
                </Button>
              </div>
            </div>

            <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.3px] text-primary">
              {chart.name}
            </h3>
          </div>

          {pdfUrl ? (
            <PdfChartViewer
              url={pdfUrl}
              title={pdfTitle}
              rotation={rotation}
              deferFetch={isTypingNameFilter}
              onRotateLeft={() => handleRotate(-90)}
              onRotateRight={() => handleRotate(90)}
              onResetRotation={handleResetRotation}
              className="h-[620px]"
            />
          ) : (
            <div
              role="alert"
              className="flex h-[620px] items-center justify-center rounded-lg border border-subtle bg-pdf-stage p-6 text-center"
            >
              <span className="text-sm text-secondary">
                Link do PDF indisponível para esta carta.
              </span>
            </div>
          )}
        </div>
      ) : null}

      {/* Fullscreen Mobile Viewer & Desktop Maximized PDF Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent
          showCloseButton={false}
          aria-label={pdfTitle}
          className={cn(
            isDesktop
              ? 'h-[calc(100vh-3rem)] max-w-6xl'
              : 'inset-0 top-0 left-0 h-dvh w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0',
          )}
        >
          <DialogHeader className="flex-nowrap gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
            {!isDesktop ? (
              <DialogClose
                render={
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    aria-label="Voltar"
                    className="-ml-1.5 shrink-0 text-secondary hover:text-primary"
                  />
                }
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </DialogClose>
            ) : null}

            <div className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-row lg:items-center lg:gap-2">
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" className="px-1.5 py-0.5 lg:px-2">
                  {chart.icaoCode}
                </Badge>
                <Badge
                  className={cn(
                    'px-1.5 py-0.5 lg:px-2',
                    getChartTipoBadgeClass(chart.type),
                  )}
                >
                  {chart.type}
                </Badge>
              </div>
              <DialogTitle className="truncate text-xs leading-4 sm:text-sm sm:leading-5">
                {chart.name}
              </DialogTitle>
            </div>

            {!isDesktop ? (
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => togglePin(chart.id)}
                aria-pressed={isPinned}
                aria-label={
                  isPinned
                    ? `Remover ${chart.name} da Pasta de Voo`
                    : `Fixar ${chart.name} na Pasta de Voo`
                }
                className={cn(
                  '-mr-1.5 shrink-0',
                  isPinned
                    ? 'bg-accent-fav-soft text-accent-fav hover:bg-accent-fav-soft hover:text-accent-fav'
                    : 'text-secondary hover:text-accent-fav',
                )}
              >
                <HugeiconsIcon
                  icon={isPinned ? BookmarkCheck02Icon : Bookmark02Icon}
                  size={19}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </Button>
            ) : (
              <DialogClose
                render={
                  <Button variant="outline" size="sm" className="shrink-0" />
                }
              >
                <HugeiconsIcon
                  icon={Minimize01Icon}
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Minimizar</span>
              </DialogClose>
            )}
          </DialogHeader>

          <div
            className={cn(
              'flex-1 overflow-hidden',
              isDesktop ? 'p-2' : 'p-0',
            )}
          >
            {pdfUrl ? (
              <PdfChartViewer
                url={pdfUrl}
                title={isDesktop ? `${pdfTitle} (Maximizado)` : pdfTitle}
                rotation={rotation}
                onRotateLeft={() => handleRotate(-90)}
                onRotateRight={() => handleRotate(90)}
                onResetRotation={handleResetRotation}
                className={cn('h-full', !isDesktop && 'rounded-none border-0')}
              />
            ) : (
              <div
                role="alert"
                className={cn(
                  'flex h-full items-center justify-center bg-pdf-stage p-6 text-center',
                  isDesktop
                    ? 'rounded-lg border border-subtle'
                    : 'rounded-none border-0',
                )}
              >
                <span className="text-sm text-secondary">
                  Link do PDF indisponível para esta carta.
                </span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
