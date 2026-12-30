import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  MinusSignIcon,
  PlusSignIcon,
  RotateLeft01Icon,
  RotateRight01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQuery } from '@tanstack/react-query'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { chartPdfQueryOptions } from '@/lib/api/queries'
import { cn } from '@/lib/utils'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export type ChartRotation = 0 | 90 | 180 | 270

const MIN_ZOOM = 0.5
const MAX_ZOOM = 2.5
const ZOOM_STEP = 0.25

interface PdfChartViewerProps {
  url: string
  title: string
  rotation: ChartRotation
  onRotateLeft: () => void
  onRotateRight: () => void
  onResetRotation: () => void
  deferFetch?: boolean
  className?: string
}

interface ParsedPdfState {
  url: string
  bytes: ArrayBuffer
  status: 'ready' | 'error'
  doc: PDFDocumentProxy | null
}

interface PageState {
  url: string
  page: number
}

export function PdfChartViewer({
  url,
  title,
  rotation,
  onRotateLeft,
  onRotateRight,
  onResetRotation,
  deferFetch = false,
  className,
}: PdfChartViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [parsedPdf, setParsedPdf] = useState<ParsedPdfState | null>(null)
  const [pageState, setPageState] = useState<PageState>({ url, page: 1 })
  const [zoom, setZoom] = useState<number>(1)
  const [stageWidth, setStageWidth] = useState<number>(0)

  const pdfQueryOptions = chartPdfQueryOptions(url)
  const pdfDataQuery = useQuery({
    ...pdfQueryOptions,
    enabled: pdfQueryOptions.enabled && !deferFetch,
  })
  const pdfBytes = pdfDataQuery.data

  const isCurrentParsed =
    parsedPdf !== null &&
    parsedPdf.url === url &&
    parsedPdf.bytes === pdfBytes
  const status: 'loading' | 'ready' | 'error' = pdfDataQuery.isError
    ? 'error'
    : !pdfBytes || !isCurrentParsed
      ? 'loading'
      : parsedPdf.status
  const pdfDoc = isCurrentParsed ? parsedPdf.doc : null
  const numPages = pdfDoc?.numPages ?? 0
  const pageNumber = pageState.url === url ? pageState.page : 1

  // Observe available stage width for responsive fit-to-width scaling
  useEffect(() => {
    const element = stageRef.current
    if (!element) {
      return
    }

    const updateWidth = () => {
      const nextWidth = Math.max(240, Math.floor(element.clientWidth - 24))
      setStageWidth((prev) => (prev === nextWidth ? prev : nextWidth))
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Parse cached PDF bytes in PDF.js whenever the downloaded buffer changes
  useEffect(() => {
    if (!pdfBytes) {
      return
    }

    let cancelled = false
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(pdfBytes.slice(0)),
    })

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          return
        }
        setParsedPdf({ url, bytes: pdfBytes, status: 'ready', doc })
      })
      .catch(() => {
        if (!cancelled) {
          setParsedPdf({ url, bytes: pdfBytes, status: 'error', doc: null })
        }
      })

    return () => {
      cancelled = true
      void loadingTask.destroy()
    }
  }, [pdfBytes, url])

  // Render active page onto HiDPI canvas whenever page, rotation, zoom, or container width changes
  useEffect(() => {
    const canvas = canvasRef.current
    if (!pdfDoc || !canvas || stageWidth <= 0) {
      return
    }

    let cancelled = false
    let renderTask: RenderTask | null = null

    const clampedPage = Math.min(Math.max(1, pageNumber), pdfDoc.numPages)

    void pdfDoc
      .getPage(clampedPage)
      .then((page) => {
        if (cancelled) {
          return
        }

        const totalRotation = (page.rotate + rotation) % 360
        const baseViewport = page.getViewport({
          scale: 1,
          rotation: totalRotation,
        })
        const fitScale = stageWidth / baseViewport.width
        const viewport = page.getViewport({
          scale: fitScale * zoom,
          rotation: totalRotation,
        })

        const outputScale = Math.min(window.devicePixelRatio || 1, 2.5)
        canvas.width = Math.floor(viewport.width * outputScale)
        canvas.height = Math.floor(viewport.height * outputScale)
        canvas.style.width = `${Math.floor(viewport.width)}px`
        canvas.style.height = `${Math.floor(viewport.height)}px`

        renderTask = page.render({
          canvas,
          viewport,
          transform:
            outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : undefined,
        })

        return renderTask.promise
      })
      .catch((error: unknown) => {
        if (
          error &&
          typeof error === 'object' &&
          'name' in error &&
          error.name === 'RenderingCancelledException'
        ) {
          return
        }
        if (!cancelled && pdfBytes) {
          setParsedPdf({ url, bytes: pdfBytes, status: 'error', doc: null })
        }
      })

    return () => {
      cancelled = true
      if (renderTask) {
        renderTask.cancel()
      }
    }
  }, [pdfDoc, pdfBytes, pageNumber, rotation, zoom, stageWidth, url])

  const handleZoomOut = () => {
    setZoom((current) =>
      Math.max(MIN_ZOOM, Number((current - ZOOM_STEP).toFixed(2))),
    )
  }

  const handleZoomIn = () => {
    setZoom((current) =>
      Math.min(MAX_ZOOM, Number((current + ZOOM_STEP).toFixed(2))),
    )
  }

  const handleResetZoom = () => {
    setZoom(1)
  }

  const zoomPercent = Math.round(zoom * 100)

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-subtle bg-pdf-stage transition-colors',
        className,
      )}
    >
      {/* EFB PDF Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-surface px-2.5 py-2 sm:px-3">
        {/* Rotation Controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onRotateLeft}
            title="Girar 90° à esquerda"
            aria-label="Girar carta 90° à esquerda"
            className="border-subtle text-secondary hover:border-strong hover:text-primary"
          >
            <HugeiconsIcon
              icon={RotateLeft01Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onRotateRight}
            title="Girar 90° à direita (paisagem)"
            aria-label="Girar carta 90° à direita"
            className="border-subtle text-secondary hover:border-strong hover:text-primary"
          >
            <HugeiconsIcon
              icon={RotateRight01Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={onResetRotation}
            disabled={rotation === 0}
            title="Redefinir orientação (0°)"
            className={cn(
              'font-mono tabular-data font-semibold tracking-[0.5px]',
              rotation === 0
                ? 'cursor-default border-transparent text-muted opacity-100'
                : 'border-accent-primary/40 bg-accent-primary-soft text-accent-primary hover:border-accent-primary hover:bg-accent-primary-soft hover:text-accent-primary',
            )}
          >
            {rotation}°
          </Button>
        </div>

        {/* Multi-page Controls */}
        {numPages > 1 ? (
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-xs"
              onClick={() =>
                setPageState({ url, page: Math.max(1, pageNumber - 1) })
              }
              disabled={pageNumber <= 1}
              aria-label="Página anterior"
              className="border-subtle text-secondary hover:border-strong hover:text-primary"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </Button>
            <span className="px-1.5 font-mono tabular-data text-xs leading-4 font-semibold text-secondary">
              {pageNumber} / {numPages}
            </span>
            <Button
              variant="outline"
              size="icon-xs"
              onClick={() =>
                setPageState({ url, page: Math.min(numPages, pageNumber + 1) })
              }
              disabled={pageNumber >= numPages}
              aria-label="Próxima página"
              className="border-subtle text-secondary hover:border-strong hover:text-primary"
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </Button>
          </div>
        ) : null}

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
            className="border-subtle text-secondary hover:border-strong hover:text-primary"
          >
            <HugeiconsIcon
              icon={MinusSignIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={handleResetZoom}
            title="Ajustar à largura (100%)"
            className="min-w-12 border-subtle font-mono tabular-data font-semibold hover:border-strong"
          >
            {zoomPercent}%
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            className="border-subtle text-secondary hover:border-strong hover:text-primary"
          >
            <HugeiconsIcon
              icon={PlusSignIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {/* Scrollable Canvas Stage */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-start overflow-auto p-2 sm:p-3"
      >
        {status === 'loading' ? (
          <div className="flex h-full min-h-72 w-full items-center justify-center">
            <span className="font-mono tabular-data text-xs font-semibold tracking-[0.5px] text-secondary">
              Carregando carta em PDF...
            </span>
          </div>
        ) : status === 'error' ? (
          <div className="flex h-full min-h-72 w-full items-center justify-center text-center">
            <span className="text-sm text-secondary">
              Não foi possível renderizar o PDF desta carta.
            </span>
          </div>
        ) : null}

        <canvas
          ref={canvasRef}
          aria-label={title}
          className={cn(
            // Auto margins (not justify-center) keep the left edge scrollable when zoomed
            'mx-auto block shrink-0 rounded-sm shadow-card',
            status === 'ready' ? 'opacity-100' : 'hidden',
          )}
        />
      </div>
    </div>
  )
}
