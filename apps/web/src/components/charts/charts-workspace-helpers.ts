import axios from 'axios'
import type {
  ChartsByTypeDto,
  ChartSpecies,
  ResponseErrorCode,
  RotaerDto,
  StandardResponseDto,
} from '@/lib/api/types'

export type ViewState = 'results' | 'loading' | 'empty' | 'error'
export type AirportRole = 'Origem' | 'Destino' | 'Alternativo' | 'Adicional'
export type AddableAirportRole = Exclude<AirportRole, 'Origem'>

export const MAX_ADDITIONAL_AIRPORTS = 2

export const TIPO_ORDER = [
  'ADC',
  'PDC',
  'GMC',
  'IAC',
  'SID',
  'STAR',
  'VAC',
  'ARC',
  'ENRC',
] as const

export interface FlightAirport {
  icao: string
  role?: AirportRole
}

export interface ChartItem {
  id: string
  icaoCode: string
  type: string
  species: ChartSpecies
  name: string
  meta: string
  downloadUrl: string
}

export interface ChartsSearchParams {
  origin?: string
  destination?: string
  alternate?: string
}

export const ICAO_REGEX = /^[A-Z]{4}$/

export const ROLE_SORT_ORDER: Record<AirportRole, number> = {
  Origem: 0,
  Destino: 1,
  Alternativo: 2,
  Adicional: 3,
}

const ERROR_CODE_FALLBACK_MESSAGES: Partial<Record<ResponseErrorCode, string>> =
  {
    Validation: 'Parâmetros de busca inválidos. Verifique o código ICAO.',
    NotFound: 'Recurso não encontrado na AISWEB.',
    EmptyResponse: 'O serviço AISWEB retornou uma resposta vazia.',
    Communication: 'Não foi possível se comunicar com o AISWEB.',
    Timeout: 'A requisição excedeu o tempo limite. Tente novamente.',
    InvalidResponse: 'Resposta inválida recebida do AISWEB.',
    UpstreamError: 'O serviço AISWEB retornou um erro. Tente novamente.',
  }

export function buildInitialAirports(
  search: ChartsSearchParams,
): FlightAirport[] {
  const entries: FlightAirport[] = []
  const seen = new Set<string>()

  const pushUnique = (icao: string | undefined, role: AirportRole) => {
    if (!icao || seen.has(icao)) {
      return
    }
    seen.add(icao)
    entries.push({ icao, role })
  }

  pushUnique(search.origin, 'Origem')
  pushUnique(search.destination, 'Destino')
  pushUnique(search.alternate, 'Alternativo')

  if (entries.length === 0) {
    return [
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBRJ', role: 'Alternativo' },
    ]
  }

  return entries
}

export function mapChartsByType(
  data: ChartsByTypeDto | null | undefined,
  species: ChartSpecies,
): ChartItem[] {
  if (!data) {
    return []
  }

  return Object.entries(data).flatMap(([typeKey, charts]) =>
    charts.map((chart) => {
      const type = (chart.type || typeKey).toUpperCase()
      return {
        id: chart.id,
        icaoCode: chart.icaoCode.toUpperCase(),
        type,
        species,
        name: chart.name,
        meta: species,
        downloadUrl: chart.downloadurl,
      }
    }),
  )
}

export function getChartTipoBadgeClass(tipo: string): string {
  switch (tipo.toUpperCase()) {
    case 'SID':
      return 'border-cat-sid/30 bg-cat-sid/10 text-cat-sid'
    case 'STAR':
      return 'border-cat-star/30 bg-cat-star/10 text-cat-star'
    case 'IAC':
      return 'border-cat-iac/35 bg-accent-fav-soft text-cat-iac'
    case 'ARC':
    case 'ERC':
    case 'ENRC':
      return 'border-cat-area/30 bg-cat-area/10 text-cat-area'
    case 'ADC':
    case 'PDC':
    case 'GMC':
    case 'VAC':
    default:
      return 'border-cat-ground/30 bg-cat-ground/10 text-cat-ground'
  }
}

export function getApiErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError<StandardResponseDto<unknown>>(error)) {
    return undefined
  }

  const backendMessage = error.response?.data?.error?.trim()
  if (backendMessage) {
    return backendMessage
  }

  const errorCode = error.response?.data?.errorCode
  if (errorCode && ERROR_CODE_FALLBACK_MESSAGES[errorCode]) {
    return ERROR_CODE_FALLBACK_MESSAGES[errorCode]
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'A requisição excedeu o tempo limite. Tente novamente.'
  }

  if (!error.response) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
  }

  return undefined
}

export function formatAirportSubtitle(
  rotaer: RotaerDto | undefined,
  role?: AirportRole,
): string {
  const location =
    rotaer?.city && rotaer?.state
      ? `${rotaer.city}/${rotaer.state}`
      : (rotaer?.city ?? null)

  const parts = [rotaer?.name || null, location, role ?? null].filter(
    (part): part is string => Boolean(part),
  )

  return parts.join(' · ')
}
