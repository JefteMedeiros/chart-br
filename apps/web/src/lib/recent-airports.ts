export interface RecentAirport {
  icao: string
  name?: string
}

export const RECENT_AIRPORTS_STORAGE_KEY = 'chart-br-recent-airports:v1'
export const MAX_RECENT_AIRPORTS = 10

const ICAO_PATTERN = /^[A-Z]{4}$/

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readRecentAirports(): RecentAirport[] {
  const storage = getStorage()
  if (!storage) {
    return []
  }

  try {
    const raw = storage.getItem(RECENT_AIRPORTS_STORAGE_KEY)
    if (!raw) {
      return []
    }

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }

    const seen = new Set<string>()
    const valid: RecentAirport[] = []

    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) {
        continue
      }

      const rawIcao = (item as { icao?: unknown }).icao
      if (typeof rawIcao !== 'string') {
        continue
      }

      const icao = rawIcao.trim().toUpperCase()
      if (!ICAO_PATTERN.test(icao) || seen.has(icao)) {
        continue
      }

      seen.add(icao)

      const rawName = (item as { name?: unknown }).name
      const name =
        typeof rawName === 'string' && rawName.trim() !== ''
          ? rawName.trim()
          : undefined

      valid.push(name ? { icao, name } : { icao })

      if (valid.length === MAX_RECENT_AIRPORTS) {
        break
      }
    }

    return valid
  } catch {
    return []
  }
}

export function addRecentAirports(airports: RecentAirport[]): RecentAirport[] {
  const current = readRecentAirports()
  const normalized: RecentAirport[] = []

  for (const airport of airports) {
    const icao = airport.icao.trim().toUpperCase()
    if (!ICAO_PATTERN.test(icao)) {
      continue
    }
    const name = airport.name?.trim() || undefined
    normalized.push(name ? { icao, name } : { icao })
  }

  if (normalized.length === 0) {
    return current
  }

  const existingByIcao = new Map(
    current.map((airport) => [airport.icao, airport]),
  )
  const seen = new Set<string>()
  const merged: RecentAirport[] = []

  for (const entry of normalized) {
    if (seen.has(entry.icao)) {
      continue
    }
    seen.add(entry.icao)
    const name = entry.name ?? existingByIcao.get(entry.icao)?.name
    merged.push(name ? { icao: entry.icao, name } : { icao: entry.icao })
  }

  for (const existing of current) {
    if (seen.has(existing.icao)) {
      continue
    }
    seen.add(existing.icao)
    merged.push(existing)
  }

  const next = merged.slice(0, MAX_RECENT_AIRPORTS)
  const storage = getStorage()

  if (storage) {
    try {
      storage.setItem(RECENT_AIRPORTS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  return next
}

export function clearRecentAirports(): RecentAirport[] {
  const storage = getStorage()

  if (storage) {
    try {
      storage.removeItem(RECENT_AIRPORTS_STORAGE_KEY)
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  return []
}
