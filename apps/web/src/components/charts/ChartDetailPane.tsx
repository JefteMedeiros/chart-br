import {
  Bookmark02Icon,
  BookmarkCheck02Icon,
  Maximize01Icon,
  Minimize01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import {
  PdfChartViewer,
  type ChartRotation,
} from '@/components/charts/PdfChartViewer'
import {
  getChartTipoBadgeClass,
  SAMPLE_CHART_PDF_URL,
  type ChartItem,
} from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

interface ChartDetailPaneProps {
  chart: ChartItem | null
  isPinned: boolean
  onTogglePin: (chartId: string) => void
}

function stepRotation(current: ChartRotation, delta: 90 | -90): ChartRotation {
  return (((current + delta) % 360) + 360) % 360 as ChartRotation
}

export function ChartDetailPane({
  chart,
  isPinned,
  onTogglePin,
}: ChartDetailPaneProps) {
  const [isMaximized, setIsMaximized] = useState(false)
  const [rotationsByChartId, setRotationsByChartId] = useState<
    Record<string, ChartRotation>
  >({})

  useEffect(() => {
    if (!isMaximized) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMaximized(false)
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMaximized])

  if (!chart) {
    return (
      <div className="col-span-12 flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-subtle bg-surface p-6 text-center shadow-card transition-colors lg:col-span-7">
        <p className="text-sm text-secondary">
          Selecione uma carta na lista ao lado para pré-visualizar.
        </p>
      </div>
    )
  }

  const pdfTitle = `${chart.icaoCode} ${chart.type} — ${chart.name}`
  const pdfUrl =
    chart.downloadUrl && !chart.downloadUrl.startsWith('#')
      ? chart.downloadUrl
      : SAMPLE_CHART_PDF_URL
  const rotation: ChartRotation = rotationsByChartId[chart.id] ?? 0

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
      <div className="col-span-12 flex flex-col gap-4 rounded-lg border border-subtle bg-surface p-6 shadow-card transition-colors lg:col-span-7">
        <div className="flex flex-col gap-2 border-b border-subtle pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm border border-subtle bg-surface-subtle px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-primary">
                {chart.icaoCode}
              </span>
              <span
                className={cn(
                  'rounded-sm border px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px]',
                  getChartTipoBadgeClass(chart.type),
                )}
              >
                {chart.type}
              </span>
              <span className="font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-secondary">
                {chart.meta}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onTogglePin(chart.id)}
                aria-pressed={isPinned}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1 rounded-sm border px-2.5 py-1 text-xs leading-4 font-medium tracking-[0.2px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
                  isPinned
                    ? 'border-accent-fav bg-accent-fav-soft text-accent-fav'
                    : 'border-subtle bg-surface-subtle text-primary hover:border-accent-fav',
                )}
              >
                <HugeiconsIcon
                  icon={isPinned ? BookmarkCheck02Icon : Bookmark02Icon}
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{isPinned ? 'Fixada' : 'Fixar'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMaximized(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-accent-primary bg-accent-primary px-2.5 py-1 text-xs leading-4 font-medium tracking-[0.2px] text-accent-on-primary transition-colors hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <HugeiconsIcon
                  icon={Maximize01Icon}
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Maximizar PDF</span>
              </button>
            </div>
          </div>

          <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.3px] text-primary">
            {chart.name}
          </h3>
        </div>

        <PdfChartViewer
          url={pdfUrl}
          title={pdfTitle}
          rotation={rotation}
          onRotateLeft={() => handleRotate(-90)}
          onRotateRight={() => handleRotate(90)}
          onResetRotation={handleResetRotation}
          className="h-[620px]"
        />
      </div>

      {/* Maximized PDF Dialog */}
      {isMaximized ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pdfTitle}
          onClick={() => setIsMaximized(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-3 backdrop-blur-xs sm:p-6"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-subtle bg-surface shadow-floating"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle px-4 py-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="rounded-sm border border-subtle bg-surface-subtle px-2 py-0.5 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-primary">
                  {chart.icaoCode}
                </span>
                <span
                  className={cn(
                    'rounded-sm border px-2 py-0.5 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px]',
                    getChartTipoBadgeClass(chart.type),
                  )}
                >
                  {chart.type}
                </span>
                <span className="truncate text-sm font-semibold text-primary">
                  {chart.name}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsMaximized(false)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-strong bg-surface px-3 py-1.5 text-xs leading-4 font-medium text-primary transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:shadow-focus-ring"
              >
                <HugeiconsIcon
                  icon={Minimize01Icon}
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>Minimizar</span>
              </button>
            </div>

            <div className="flex-1 overflow-hidden p-2">
              <PdfChartViewer
                url={pdfUrl}
                title={`${pdfTitle} (Maximizado)`}
                rotation={rotation}
                onRotateLeft={() => handleRotate(-90)}
                onRotateRight={() => handleRotate(90)}
                onResetRotation={handleResetRotation}
                className="h-full"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
