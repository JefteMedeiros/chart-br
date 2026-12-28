export type ResponseErrorCode =
  | 'Unknown'
  | 'Validation'
  | 'NotFound'
  | 'EmptyResponse'
  | 'Communication'
  | 'Timeout'
  | 'InvalidResponse'
  | 'UpstreamError'

export interface StandardResponseDto<T> {
  success: boolean
  data: T | null
  results: number
  error: string | null
  errorCode: ResponseErrorCode
}

export type ChartSpecies = 'IFR' | 'VFR' | 'ROTA'

export interface ChartDto {
  id: string
  icaoCode: string
  type: string
  name: string
  downloadurl: string
}

export type ChartsByTypeDto = Record<string, ChartDto[]>

export interface RotaerRunwayDto {
  ident: string
  lengthM: number | null
  widthM: number | null
  surface: string | null
  strength: string | null
}

export interface RotaerCommunicationDto {
  type: string
  callsign: string | null
  frequencies: string[]
}

export interface RotaerDto {
  icaoCode: string | null
  name: string
  city: string | null
  state: string | null
  elevationFt: number | null
  elevationM: number | null
  utcOffset: string | null
  operationType: string | null
  category: string | null
  runways: RotaerRunwayDto[]
  communications: RotaerCommunicationDto[]
}

export interface MetarDto {
  loc: string
  metar: string
  taf: string | null
}
