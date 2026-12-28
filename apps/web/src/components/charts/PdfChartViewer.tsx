import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  MinusSignIcon,
  PlusSignIcon,
  RotateLeft01Icon,
  RotateRight01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useRef, useState } from 'react'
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
  className?: string
}

interface LoadedPdfState {
  url: string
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
  className,
}: PdfChartViewerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [loadedPdf, setLoadedPdf] = useState<LoadedPdfState | null>(null)
  const [pageState, setPageState] = useState<PageState>({ url, page: 1 })
  const [zoom, setZoom] = useState<number>(1)
  const [stageWidth, setStageWidth] = useState<number>(0)

  const isCurrentUrl = loadedPdf?.url === url
  const status: 'loading' | 'ready' | 'error' = isCurrentUrl
    ? loadedPdf.status
    : 'loading'
  const pdfDoc = isCurrentUrl ? loadedPdf.doc : null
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

  // Load PDF document when url changes
  useEffect(() => {
    let cancelled = false
    const loadingTask = pdfjsLib.getDocument({ url })

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          return
        }
        setLoadedPdf({ url, status: 'ready', doc })
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedPdf({ url, status: 'error', doc: null })
        }
      })

    return () => {
      cancelled = true
      void loadingTask.destroy()
    }
  }, [url])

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
        if (!cancelled) {
          setLoadedPdf({ url, status: 'error', doc: null })
        }
      })

    return () => {
      cancelled = true
      if (renderTask) {
        renderTask.cancel()
      }
    }
  }, [pdfDoc, pageNumber, rotation, zoom, stageWidth, url])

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-surface px-3 py-2">
        {/* Rotation Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRotateLeft}
            title="Girar 90° à esquerda"
            aria-label="Girar carta 90° à esquerda"
            className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1.5 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            <HugeiconsIcon
              icon={RotateLeft01Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onRotateRight}
            title="Girar 90° à direita (paisagem)"
            aria-label="Girar carta 90° à direita"
            className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1.5 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            <HugeiconsIcon
              icon={RotateRight01Icon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onResetRotation}
            disabled={rotation === 0}
            title="Redefinir orientação (0°)"
            className={cn(
              'rounded-sm border px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.5px] transition-colors focus-visible:outline-none focus-visible:shadow-focus-ring',
              rotation === 0
                ? 'cursor-default border-transparent text-muted'
                : 'cursor-pointer border-accent-primary/40 bg-accent-primary-soft text-accent-primary hover:border-accent-primary',
            )}
          >
            {rotation}°
          </button>
        </div>

        {/* Multi-page Controls */}
        {numPages > 1 ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setPageState({ url, page: Math.max(1, pageNumber - 1) })
              }
              disabled={pageNumber <= 1}
              aria-label="Página anterior"
              className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:shadow-focus-ring"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
            <span className="px-1.5 font-mono tabular-data text-xs leading-4 font-semibold text-secondary">
              {pageNumber} / {numPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPageState({ url, page: Math.min(numPages, pageNumber + 1) })
              }
              disabled={pageNumber >= numPages}
              aria-label="Próxima página"
              className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:shadow-focus-ring"
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          </div>
        ) : null}

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
            className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1.5 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            <HugeiconsIcon
              icon={MinusSignIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            title="Ajustar à largura (100%)"
            className="min-w-12 cursor-pointer rounded-sm border border-subtle bg-surface px-2 py-1 font-mono tabular-data text-xs leading-4 font-semibold text-primary transition-colors hover:border-strong hover:bg-surface-subtle focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-subtle bg-surface p-1.5 text-secondary transition-colors hover:border-strong hover:bg-surface-subtle hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            <HugeiconsIcon
              icon={PlusSignIcon}
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Scrollable Canvas Stage */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-start justify-center overflow-auto p-3"
      >
        {status === 'loading' ? (
          <div className="flex h-full min-h-72 w-full items-center justify-center">
            <span className="font-mono tabular-data text-xs font-semibold tracking-[0.5px] text-secondary">
              Carregando carta PDF...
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
            'block rounded-sm shadow-card',
            status === 'ready' ? 'opacity-100' : 'hidden',
          )}
        />
      </div>
    </div>
  )
}
