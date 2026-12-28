import {
  Bookmark02Icon,
  BookmarkCheck02Icon,
  Maximize01Icon,
  Minimize01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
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
import {
  getChartTipoBadgeClass,
  SAMPLE_CHART_PDF_URL,
} from '@/lib/charts-mock'
import { cn } from '@/lib/utils'

function stepRotation(current: ChartRotation, delta: 90 | -90): ChartRotation {
  return ((((current + delta) % 360) + 360) % 360) as ChartRotation
}

export function ChartDetailPane() {
  const { effectiveSelectedChart: chart, pinnedIds, togglePin } =
    useChartsWorkspace()
  const [isMaximized, setIsMaximized] = useState(false)
  const [rotationsByChartId, setRotationsByChartId] = useState<
    Record<string, ChartRotation>
  >({})

  if (!chart) {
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
      <Dialog open={isMaximized} onOpenChange={setIsMaximized}>
        <DialogContent
          showCloseButton={false}
          aria-label={pdfTitle}
          className="h-[calc(100vh-1.5rem)] max-w-6xl sm:h-[calc(100vh-3rem)]"
        >
          <DialogHeader>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Badge variant="secondary" className="px-2 py-0.5">
                {chart.icaoCode}
              </Badge>
              <Badge
                className={cn(
                  'px-2 py-0.5',
                  getChartTipoBadgeClass(chart.type),
                )}
              >
                {chart.type}
              </Badge>
              <DialogTitle className="truncate">{chart.name}</DialogTitle>
            </div>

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
          </DialogHeader>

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
        </DialogContent>
      </Dialog>
    </>
  )
}
