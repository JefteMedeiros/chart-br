export interface RecentAirport {
  icao: string
  name?: string
}

const RECENT_AIRPORTS_STORAGE_KEY = 'chart-br-recent-airports:v1'
const MAX_RECENT_AIRPORTS = 6

const KNOWN_AIRPORT_NAMES: Record<string, string> = {
  SBGR: 'Guarulhos',
  SBGL: 'Galeão',
  SBRJ: 'Santos Dumont',
  SBSP: 'Congonhas',
  SBKP: 'Viracopos',
  SBBR: 'Brasília',
  SBCF: 'Confins',
  SBPA: 'Porto Alegre',
  SBCT: 'Curitiba',
  SBSV: 'Salvador',
  SBRF: 'Recife',
  SBFZ: 'Fortaleza',
  SBFL: 'Florianópolis',
  SBVT: 'Vitória',
  SBGO: 'Goiânia',
  SBBE: 'Belém',
  SBEG: 'Manaus',
  SBNT: 'Natal',
  SBMO: 'Maceió',
  SBJP: 'João Pessoa',
  SBJV: 'Joinville',
  SBNF: 'Navegantes',
  SBUL: 'Uberlândia',
  SBRP: 'Ribeirão Preto',
  SBMT: 'Campo de Marte',
}

const DEFAULT_RECENT_AIRPORTS: RecentAirport[] = [
  { icao: 'SBGR', name: 'Guarulhos' },
  { icao: 'SBGL', name: 'Galeão' },
  { icao: 'SBRJ', name: 'Santos Dumont' },
  { icao: 'SBSP', name: 'Congonhas' },
]

const ICAO_PATTERN = /^[A-Z]{4}$/

function getAirportDisplayName(icao: string): string | undefined {
  return KNOWN_AIRPORT_NAMES[icao.toUpperCase()]
}

export function readRecentAirports(): RecentAirport[] {
  if (typeof window === 'undefined') {
    return DEFAULT_RECENT_AIRPORTS
  }

  try {
    const raw = window.localStorage.getItem(RECENT_AIRPORTS_STORAGE_KEY)
    if (!raw) {
      return DEFAULT_RECENT_AIRPORTS
    }

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return DEFAULT_RECENT_AIRPORTS
    }

    const valid = parsed
      .filter(
        (item): item is RecentAirport =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as RecentAirport).icao === 'string' &&
          ICAO_PATTERN.test((item as RecentAirport).icao),
      )
      .map((item) => ({
        icao: item.icao,
        name: item.name ?? getAirportDisplayName(item.icao),
      }))

    return valid.length > 0 ? valid.slice(0, MAX_RECENT_AIRPORTS) : DEFAULT_RECENT_AIRPORTS
  } catch {
    return DEFAULT_RECENT_AIRPORTS
  }
}

export function saveRecentAirports(
  current: RecentAirport[],
  icaos: string[],
): RecentAirport[] {
  const normalized = icaos
    .map((code) => code.trim().toUpperCase())
    .filter((code) => ICAO_PATTERN.test(code))

  if (normalized.length === 0) {
    return current
  }

  const seen = new Set<string>()
  const merged: RecentAirport[] = []

  for (const icao of normalized) {
    if (seen.has(icao)) {
      continue
    }
    seen.add(icao)
    merged.push({ icao, name: getAirportDisplayName(icao) })
  }

  for (const existing of current) {
    if (seen.has(existing.icao)) {
      continue
    }
    seen.add(existing.icao)
    merged.push(existing)
  }

  const next = merged.slice(0, MAX_RECENT_AIRPORTS)

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        RECENT_AIRPORTS_STORAGE_KEY,
        JSON.stringify(next),
      )
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  return next
}
