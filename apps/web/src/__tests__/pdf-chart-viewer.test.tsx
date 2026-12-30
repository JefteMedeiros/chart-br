// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PdfChartViewer } from '@/components/charts/PdfChartViewer'
import { apiClient } from '@/lib/api/client'

const { getDocumentMock } = vi.hoisted(() => ({
  getDocumentMock: vi.fn(),
}))

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: getDocumentMock,
}))

vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({
  default: 'mock-worker.mjs',
}))

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
}

function makeFakePdfDocument() {
  return {
    numPages: 1,
    getPage: vi.fn().mockResolvedValue({
      rotate: 0,
      getViewport: vi.fn().mockReturnValue({ width: 600, height: 800 }),
      render: vi.fn().mockReturnValue({
        promise: Promise.resolve(),
        cancel: vi.fn(),
      }),
    }),
  }
}

describe('PdfChartViewer caching and states', () => {
  beforeEach(() => {
    class MockResizeObserver {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)

    getDocumentMock.mockImplementation(() => ({
      promise: Promise.resolve(makeFakePdfDocument()),
      destroy: vi.fn().mockResolvedValue(undefined),
    }))
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    getDocumentMock.mockReset()
  })

  it('shows loading state while the PDF ArrayBuffer is pending', () => {
    vi.spyOn(apiClient, 'get').mockImplementation(
      () => new Promise(() => undefined),
    )

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <PdfChartViewer
          url="/charts/view/chart-1"
          title="SBGR ADC"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    expect(screen.getByText('Carregando carta em PDF...')).toBeTruthy()
    expect(getDocumentMock).not.toHaveBeenCalled()
  })

  it('fetches a PDF only once across inline and maximized viewers and passes cloned bytes to PDF.js', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]).buffer
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: pdfBytes })
    const queryClient = createTestQueryClient()

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <PdfChartViewer
          url="/charts/view/chart-1"
          title="SBGR ADC"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(screen.queryByText('Carregando carta em PDF...')).toBeNull()
    })

    // Mounting a second viewer for the same URL (e.g. Maximizar PDF) reuses cached bytes without refetching
    rerender(
      <QueryClientProvider client={queryClient}>
        <PdfChartViewer
          url="/charts/view/chart-1"
          title="SBGR ADC"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
        <PdfChartViewer
          url="/charts/view/chart-1"
          title="SBGR ADC (Maximizado)"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(getDocumentMock).toHaveBeenCalledTimes(2)
    })

    expect(getSpy).toHaveBeenCalledTimes(1)
    const firstArg = getDocumentMock.mock.calls[0]?.[0] as { data: Uint8Array }
    const secondArg = getDocumentMock.mock.calls[1]?.[0] as { data: Uint8Array }
    expect(firstArg.data).toBeInstanceOf(Uint8Array)
    expect(secondArg.data).toBeInstanceOf(Uint8Array)
    expect(firstArg.data.buffer).not.toBe(pdfBytes)
    expect(secondArg.data.buffer).not.toBe(pdfBytes)
    expect(firstArg.data.buffer).not.toBe(secondArg.data.buffer)
  })

  it('defers network fetch while deferFetch is true and fetches once enabled', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]).buffer
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: pdfBytes })
    const queryClient = createTestQueryClient()

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <PdfChartViewer
          url="/charts/view/chart-2"
          title="SBGR ILS"
          rotation={0}
          deferFetch={true}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    expect(getSpy).not.toHaveBeenCalled()
    expect(screen.getByText('Carregando carta em PDF...')).toBeTruthy()

    rerender(
      <QueryClientProvider client={queryClient}>
        <PdfChartViewer
          url="/charts/view/chart-2"
          title="SBGR ILS"
          rotation={0}
          deferFetch={false}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(1)
      expect(screen.queryByText('Carregando carta em PDF...')).toBeNull()
    })
  })

  it('centers the chart with auto margins so its left edge stays reachable when zoomed', () => {
    vi.spyOn(apiClient, 'get').mockImplementation(
      () => new Promise(() => undefined),
    )
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <PdfChartViewer
          url="/charts/view/chart-1"
          title="SBGR ADC"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    // justify-center would push the overflow to negative, unscrollable offsets
    const canvas = screen.getByLabelText('SBGR ADC')
    expect(canvas.className).toContain('mx-auto')
    expect(canvas.parentElement?.className).toContain('overflow-auto')
    expect(canvas.parentElement?.className).not.toContain('justify-center')
  })

  it('renders error copy when fetching the PDF fails', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('PDF unavailable'))

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <PdfChartViewer
          url="/charts/view/broken"
          title="SBGR ADC"
          rotation={0}
          onRotateLeft={vi.fn()}
          onRotateRight={vi.fn()}
          onResetRotation={vi.fn()}
        />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(
        screen.getByText('Não foi possível renderizar o PDF desta carta.'),
      ).toBeTruthy()
    })
  })
})
