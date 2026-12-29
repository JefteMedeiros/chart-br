export const DEFAULT_SITE_URL = 'https://chart-br-web.up.railway.app'
export const SITE_URL_PLACEHOLDER = '__SITE_URL__'

export function resolveSiteUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim()
  if (!trimmed) {
    return DEFAULT_SITE_URL
  }
  return trimmed.replace(/\/+$/, '')
}

export function injectSiteUrl(html: string, rawUrl?: string): string {
  return html.replaceAll(SITE_URL_PLACEHOLDER, resolveSiteUrl(rawUrl))
}
