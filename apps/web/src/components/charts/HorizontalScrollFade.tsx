import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface HorizontalScrollFadeProps {
  children: ReactNode
  fadeFrom: 'canvas' | 'surface'
  contentKey?: string | number
  className?: string
  scrollClassName?: string
  role?: string
  'aria-label'?: string
  'aria-hidden'?: boolean
}

export function HorizontalScrollFade({
  children,
  fadeFrom,
  contentKey,
  className,
  scrollClassName,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
}: HorizontalScrollFadeProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  useEffect(() => {
    const element = scrollRef.current
    if (!element) {
      return
    }

    const updateScrollEdges = () => {
      const nextLeft = element.scrollLeft > 2
      const nextRight =
        element.scrollLeft + element.clientWidth < element.scrollWidth - 2

      setCanScrollLeft((prev) => (prev === nextLeft ? prev : nextLeft))
      setCanScrollRight((prev) => (prev === nextRight ? prev : nextRight))
    }

    const frameId = window.requestAnimationFrame(updateScrollEdges)
    element.addEventListener('scroll', updateScrollEdges, { passive: true })

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollEdges)
      observer.observe(element)
    }

    return () => {
      window.cancelAnimationFrame(frameId)
      element.removeEventListener('scroll', updateScrollEdges)
      observer?.disconnect()
    }
  }, [contentKey])

  const leftFadeClass =
    fadeFrom === 'canvas'
      ? 'bg-gradient-to-r from-background via-background/85 to-transparent'
      : 'bg-gradient-to-r from-card via-card/85 to-transparent'

  const rightFadeClass =
    fadeFrom === 'canvas'
      ? 'bg-gradient-to-l from-background via-background/85 to-transparent'
      : 'bg-gradient-to-l from-card via-card/85 to-transparent'

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={scrollRef}
        role={role}
        aria-label={ariaLabel}
        aria-hidden={ariaHidden}
        className={cn(
          'flex flex-nowrap items-center overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden',
          scrollClassName,
        )}
      >
        {children}
      </div>

      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 w-7 transition-opacity duration-150 sm:hidden',
          leftFadeClass,
          canScrollLeft ? 'opacity-100' : 'opacity-0',
        )}
      />

      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 right-0 w-9 transition-opacity duration-150 sm:hidden',
          rightFadeClass,
          canScrollRight ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}
