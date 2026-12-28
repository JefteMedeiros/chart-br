import { createFileRoute } from '@tanstack/react-router'
import {
  ChartsWorkspace,
  type ChartsSearchParams,
} from '@/components/charts/ChartsWorkspace'

const ICAO_REGEX = /^[A-Z]{4}$/

function parseIcaoParam(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const normalized = value.trim().toUpperCase()
  return ICAO_REGEX.test(normalized) ? normalized : undefined
}

export const Route = createFileRoute('/charts')({
  validateSearch: (search: Record<string, unknown>): ChartsSearchParams => ({
    origin: parseIcaoParam(search.origin),
    destination: parseIcaoParam(search.destination),
    alternate: parseIcaoParam(search.alternate),
  }),
  component: ChartsRoute,
})

function ChartsRoute() {
  const search = Route.useSearch()
  const searchKey = `${search.origin ?? ''}|${search.destination ?? ''}|${search.alternate ?? ''}`

  return <ChartsWorkspace key={searchKey} search={search} />
}
