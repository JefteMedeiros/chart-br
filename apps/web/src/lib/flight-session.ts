export const ICAO_REGEX = /^[A-Z]{4}$/

export const FLIGHT_SESSION_STORAGE_KEY = 'chart-br-flight-session:v1'
export const MAX_ADDITIONAL_AIRPORTS = 2

export const AIRPORT_ROLES = [
  'Origem',
  'Destino',
  'Alternativo',
  'Adicional',
] as const

export type AirportRole = (typeof AIRPORT_ROLES)[number]
export type AddableAirportRole = Exclude<AirportRole, 'Origem'>

export interface FlightAirport {
  icao: string
  role?: AirportRole
}

export interface FlightRouteInput {
  origin?: string
  destination?: string
  alternate?: string
}

export const ROLE_SORT_ORDER: Record<AirportRole, number> = {
  Origem: 0,
  Destino: 1,
  Alternativo: 2,
  Adicional: 3,
}

export const ALTERNATE_MATCHES_DESTINATION_MESSAGE =
  'O alternativo deve ser diferente do destino'

const VALID_ROLES = new Set<string>(AIRPORT_ROLES)

/** Identifies a flight slot: Origem may repeat as Destino or Alternativo. */
export function getAirportKey(airport: FlightAirport): string {
  return `${airport.icao}:${airport.role ?? ''}`
}

function canShareIcao(
  first: AirportRole | undefined,
  second: AirportRole | undefined,
): boolean {
  const isRouteEnd = (role: AirportRole | undefined) =>
    role === 'Destino' || role === 'Alternativo'
  return (
    (first === 'Origem' && isRouteEnd(second)) ||
    (isRouteEnd(first) && second === 'Origem')
  )
}

/**
 * Finds the airport that prevents `icao` from joining the flight as `role`.
 * Only the origin can repeat, as Destino (local flight) or Alternativo (return).
 */
export function findIcaoConflict(
  airports: readonly FlightAirport[],
  icao: string,
  role: AirportRole,
): FlightAirport | undefined {
  return airports.find(
    (airport) => airport.icao === icao && !canShareIcao(airport.role, role),
  )
}

let memoryFallback: FlightAirport[] | null = null

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function isAirportRole(value: unknown): value is AirportRole {
  return typeof value === 'string' && VALID_ROLES.has(value)
}

export function normalizeFlightAirports(
  entries: readonly unknown[],
): FlightAirport[] {
  const valid: FlightAirport[] = []
  let hasOrigin = false
  let hasDestination = false
  let hasAlternate = false
  let additionalCount = 0

  for (const entry of entries) {
    if (typeof entry !== 'object' || entry === null) {
      continue
    }

    const rawIcao = (entry as { icao?: unknown }).icao
    const rawRole = (entry as { role?: unknown }).role

    if (typeof rawIcao !== 'string' || !isAirportRole(rawRole)) {
      continue
    }

    const icao = rawIcao.trim().toUpperCase()
    if (!ICAO_REGEX.test(icao) || findIcaoConflict(valid, icao, rawRole)) {
      continue
    }

    if (rawRole === 'Origem') {
      if (hasOrigin) continue
      hasOrigin = true
    } else if (rawRole === 'Destino') {
      if (hasDestination) continue
      hasDestination = true
    } else if (rawRole === 'Alternativo') {
      if (hasAlternate) continue
      hasAlternate = true
    } else {
      if (additionalCount >= MAX_ADDITIONAL_AIRPORTS) continue
      additionalCount += 1
    }

    valid.push({ icao, role: rawRole })
  }

  return valid.sort(
    (a, b) =>
      (a.role ? ROLE_SORT_ORDER[a.role] : 99) -
      (b.role ? ROLE_SORT_ORDER[b.role] : 99),
  )
}

export function buildFlightAirports(route: FlightRouteInput): FlightAirport[] {
  const candidates: Array<{ icao: string; role: AirportRole }> = []

  if (route.origin) {
    candidates.push({ icao: route.origin, role: 'Origem' })
  }
  if (route.destination) {
    candidates.push({ icao: route.destination, role: 'Destino' })
  }
  if (route.alternate) {
    candidates.push({ icao: route.alternate, role: 'Alternativo' })
  }

  return normalizeFlightAirports(candidates)
}

export function readFlightAirports(): FlightAirport[] {
  const storage = getSessionStorage()
  if (storage) {
    let raw: string | null
    try {
      raw = storage.getItem(FLIGHT_SESSION_STORAGE_KEY)
    } catch {
      return memoryFallback ? [...memoryFallback] : []
    }

    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw)
        return Array.isArray(parsed) ? normalizeFlightAirports(parsed) : []
      } catch {
        return []
      }
    }
  }

  return memoryFallback ? [...memoryFallback] : []
}

export function saveFlightAirports(
  airports: readonly FlightAirport[],
): FlightAirport[] {
  const normalized = normalizeFlightAirports(airports)
  const storage = getSessionStorage()

  if (storage) {
    try {
      if (normalized.length === 0) {
        storage.removeItem(FLIGHT_SESSION_STORAGE_KEY)
      } else {
        storage.setItem(FLIGHT_SESSION_STORAGE_KEY, JSON.stringify(normalized))
      }
      memoryFallback = null
      return normalized
    } catch {
      // Fall back to in-memory storage when sessionStorage is unavailable or blocked
    }
  }

  memoryFallback = normalized.length > 0 ? normalized : null
  return normalized
}

export function clearFlightAirports(): FlightAirport[] {
  memoryFallback = null
  const storage = getSessionStorage()

  if (storage) {
    try {
      storage.removeItem(FLIGHT_SESSION_STORAGE_KEY)
    } catch {
      // Ignore storage failures
    }
  }

  return []
}
