// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { AvionicsBackdropCompass } from '@/components/AvionicsBackdropCompass'
import { BrandIcon } from '@/components/BrandIcon'
import { ThemeProvider } from '@/components/ThemeProvider'

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    to,
    ...props
  }: {
    children: ReactNode
    to?: string
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}))

describe('AppHeader responsive branding', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders the compact BrandIcon for mobile and the split-flap wordmark for sm+ screens inside the Chart BR home link', () => {
    render(
      <ThemeProvider>
        <AppHeader rightOfThemeToggle={<span>Nova busca</span>} />
      </ThemeProvider>,
    )

    const brandLink = screen.getByRole('link', { name: 'Chart BR' })
    const mobileLogo = brandLink.querySelector('svg')
    const desktopWordmark = brandLink.querySelector('span[aria-hidden="true"]')

    expect(mobileLogo).toBeTruthy()
    expect(mobileLogo?.getAttribute('aria-hidden')).toBe('true')
    expect(mobileLogo?.getAttribute('class')).toContain('sm:hidden')

    expect(desktopWordmark).toBeTruthy()
    expect(desktopWordmark?.getAttribute('class')).toContain('hidden')
    expect(desktopWordmark?.getAttribute('class')).toContain('sm:inline-flex')
    expect(desktopWordmark?.textContent).toBe('CHARTBR')

    expect(screen.getByText('Nova busca')).toBeTruthy()

    const header = screen.getByRole('banner')
    expect(header.querySelector('.bg-brand-strip-green')).toBeTruthy()
    expect(header.querySelector('.bg-brand-strip-gold')).toBeTruthy()
    expect(header.querySelector('.bg-brand-strip-blue')).toBeTruthy()
  })

  it('renders an opaque AppFooter surface', () => {
    render(<AppFooter />)
    const footer = screen.getByRole('contentinfo')
    expect(footer.className).toContain('bg-surface')
    expect(footer.className).not.toContain('bg-surface/60')
  })

  it('hides the decorative AvionicsBackdropCompass on mobile viewports', () => {
    const { container } = render(<AvionicsBackdropCompass />)
    const wrapper = container.firstElementChild
    expect(wrapper?.getAttribute('aria-hidden')).toBe('true')
    expect(wrapper?.className).toContain('hidden')
    expect(wrapper?.className).toContain('sm:block')
  })

  it('generates unique clipPath ids when multiple BrandIcon instances mount together', () => {
    const { container } = render(
      <div>
        <BrandIcon />
        <BrandIcon />
      </div>,
    )

    const clipPaths = Array.from(container.querySelectorAll('clipPath'))
    expect(clipPaths).toHaveLength(2)
    expect(clipPaths[0]?.id).toBeTruthy()
    expect(clipPaths[0]?.id).not.toBe(clipPaths[1]?.id)
  })
})
