import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SITE_URL,
  injectSiteUrl,
  resolveSiteUrl,
} from '@/lib/site-url'

describe('site-url helpers', () => {
  it('falls back to DEFAULT_SITE_URL when raw value is missing or blank', () => {
    expect(resolveSiteUrl(undefined)).toBe(DEFAULT_SITE_URL)
    expect(resolveSiteUrl('')).toBe(DEFAULT_SITE_URL)
    expect(resolveSiteUrl('   ')).toBe(DEFAULT_SITE_URL)
  })

  it('trims whitespace and strips trailing slashes from custom URLs', () => {
    expect(resolveSiteUrl(' https://chartbr.com.br/ ')).toBe(
      'https://chartbr.com.br',
    )
    expect(resolveSiteUrl('https://chartbr.com.br///')).toBe(
      'https://chartbr.com.br',
    )
  })

  it('replaces all __SITE_URL__ placeholders in HTML metadata', () => {
    const template =
      '<link rel="canonical" href="__SITE_URL__/" /><meta property="og:image" content="__SITE_URL__/og-image.png" />'

    expect(injectSiteUrl(template, 'https://chartbr.com.br/')).toBe(
      '<link rel="canonical" href="https://chartbr.com.br/" /><meta property="og:image" content="https://chartbr.com.br/og-image.png" />',
    )
    expect(injectSiteUrl(template)).toBe(
      `<link rel="canonical" href="${DEFAULT_SITE_URL}/" /><meta property="og:image" content="${DEFAULT_SITE_URL}/og-image.png" />`,
    )
  })
})
