import sampleChartPdfUrl from '@/assets/sbgr_rnav-akrer-3a-rwy-28r-28l_sid_20261001.pdf?url'

export type ChartSpecies = 'IFR' | 'VFR' | 'ROTA'
export type ChartSpeciesFilter = 'Todas' | ChartSpecies
export type AirportRole = 'Origem' | 'Destino' | 'Alternativo' | 'Adicional'
export type AddableAirportRole = Exclude<AirportRole, 'Origem'>

export const MAX_ADDITIONAL_AIRPORTS = 2

export const SAMPLE_CHART_PDF_URL: string = sampleChartPdfUrl

export interface ChartItem {
  id: string
  icaoCode: string
  type: string
  species: ChartSpecies
  name: string
  meta: string
  downloadUrl: string
}

export interface AirportChartBundle {
  icao: string
  name: string
  role?: AirportRole
  metar: string
  metarTime: string
  charts: ChartItem[]
}

const FLAGSHIP_AIRPORTS: Record<string, Omit<AirportChartBundle, 'role'>> = {
  SBGR: {
    icao: 'SBGR',
    name: 'São Paulo / Guarulhos',
    metar: 'SBGR 271900Z 14012KT 9999 FEW035 26/16 Q1018 NOSIG',
    metarTime: '271900Z',
    charts: [
      {
        id: 'sbgr-adc-1',
        icaoCode: 'SBGR',
        type: 'ADC',
        species: 'IFR',
        name: 'AERODROME CHART — GUARULHOS',
        meta: 'AD',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-pdc-1',
        icaoCode: 'SBGR',
        type: 'PDC',
        species: 'IFR',
        name: 'PARKING / DOCKING CHART — TERMINALS 1, 2 & 3',
        meta: 'PÁTIOS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-iac-1',
        icaoCode: 'SBGR',
        type: 'IAC',
        species: 'IFR',
        name: 'ILS Z OR LOC Z RWY 10R',
        meta: 'RWY 10R · ILS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-iac-2',
        icaoCode: 'SBGR',
        type: 'IAC',
        species: 'IFR',
        name: 'ILS Y OR LOC Y RWY 10L',
        meta: 'RWY 10L · ILS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-iac-3',
        icaoCode: 'SBGR',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 28R',
        meta: 'RWY 28R · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-sid-1',
        icaoCode: 'SBGR',
        type: 'SID',
        species: 'IFR',
        name: 'PUKRO 1A (RNAV)',
        meta: 'RWY 10L/R · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-sid-2',
        icaoCode: 'SBGR',
        type: 'SID',
        species: 'IFR',
        name: 'VUREP 1A (RNAV)',
        meta: 'RWY 28L/R · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-star-1',
        icaoCode: 'SBGR',
        type: 'STAR',
        species: 'IFR',
        name: 'GEVEK 1A (RNAV)',
        meta: 'RWY 10L/R · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgr-vac-1',
        icaoCode: 'SBGR',
        type: 'VAC',
        species: 'VFR',
        name: 'VISUAL APPROACH CHART — SBGR',
        meta: 'VFR/IFR',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
    ],
  },
  SBGL: {
    icao: 'SBGL',
    name: 'Rio de Janeiro / Galeão',
    metar: 'SBGL 271900Z 17010KT 9999 SCT030 29/20 Q1015 NOSIG',
    metarTime: '271900Z',
    charts: [
      {
        id: 'sbgl-adc-1',
        icaoCode: 'SBGL',
        type: 'ADC',
        species: 'IFR',
        name: 'AERODROME CHART — GALEÃO',
        meta: 'AD',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-pdc-1',
        icaoCode: 'SBGL',
        type: 'PDC',
        species: 'IFR',
        name: 'PARKING / DOCKING CHART — SBGL',
        meta: 'PÁTIOS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-iac-1',
        icaoCode: 'SBGL',
        type: 'IAC',
        species: 'IFR',
        name: 'ILS Z OR LOC Z RWY 15',
        meta: 'RWY 15 · ILS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-iac-2',
        icaoCode: 'SBGL',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 10',
        meta: 'RWY 10 · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-iac-3',
        icaoCode: 'SBGL',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 28',
        meta: 'RWY 28 · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-star-1',
        icaoCode: 'SBGL',
        type: 'STAR',
        species: 'IFR',
        name: 'VUTRO 1A (RNAV)',
        meta: 'RWY 10/15 · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbgl-sid-1',
        icaoCode: 'SBGL',
        type: 'SID',
        species: 'IFR',
        name: 'GIG 1A (RNAV)',
        meta: 'TODAS RWY · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
    ],
  },
  SBRJ: {
    icao: 'SBRJ',
    name: 'Rio de Janeiro / Santos Dumont',
    metar: 'SBRJ 271900Z 16014KT 9999 FEW025 28/21 Q1015 NOSIG',
    metarTime: '271900Z',
    charts: [
      {
        id: 'sbrj-adc-1',
        icaoCode: 'SBRJ',
        type: 'ADC',
        species: 'IFR',
        name: 'AERODROME CHART — SANTOS DUMONT',
        meta: 'AD',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbrj-iac-1',
        icaoCode: 'SBRJ',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 02R',
        meta: 'RWY 02R · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbrj-iac-2',
        icaoCode: 'SBRJ',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 20L',
        meta: 'RWY 20L · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbrj-sid-1',
        icaoCode: 'SBRJ',
        type: 'SID',
        species: 'IFR',
        name: 'UTBAU 1A (RNAV)',
        meta: 'RWY 02R/L · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbrj-vac-1',
        icaoCode: 'SBRJ',
        type: 'VAC',
        species: 'VFR',
        name: 'VISUAL APPROACH CHART — SBRJ',
        meta: 'BAÍA GUANABARA',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
    ],
  },
  SBSP: {
    icao: 'SBSP',
    name: 'São Paulo / Congonhas',
    metar: 'SBSP 271900Z 15011KT 9999 SCT032 25/16 Q1018 NOSIG',
    metarTime: '271900Z',
    charts: [
      {
        id: 'sbsp-adc-1',
        icaoCode: 'SBSP',
        type: 'ADC',
        species: 'IFR',
        name: 'AERODROME CHART — CONGONHAS',
        meta: 'AD',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbsp-pdc-1',
        icaoCode: 'SBSP',
        type: 'PDC',
        species: 'IFR',
        name: 'PARKING / DOCKING CHART — SBSP',
        meta: 'PÁTIOS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbsp-iac-1',
        icaoCode: 'SBSP',
        type: 'IAC',
        species: 'IFR',
        name: 'ILS Z OR LOC Z RWY 17R',
        meta: 'RWY 17R · ILS',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbsp-iac-2',
        icaoCode: 'SBSP',
        type: 'IAC',
        species: 'IFR',
        name: 'RNP RWY 35L',
        meta: 'RWY 35L · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbsp-sid-1',
        icaoCode: 'SBSP',
        type: 'SID',
        species: 'IFR',
        name: 'USABA 1A (RNAV)',
        meta: 'RWY 17R/L · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: 'sbsp-star-1',
        icaoCode: 'SBSP',
        type: 'STAR',
        species: 'IFR',
        name: 'ELVUK 1A (RNAV)',
        meta: 'RWY 17R/L · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
    ],
  },
}

const KNOWN_FULL_NAMES: Record<string, string> = {
  SBKP: 'Campinas / Viracopos',
  SBBR: 'Brasília / Pres. Juscelino Kubitschek',
  SBCF: 'Belo Horizonte / Confins',
  SBPA: 'Porto Alegre / Salgado Filho',
  SBCT: 'Curitiba / Afonso Pena',
  SBSV: 'Salvador / Dep. Luís Eduardo Magalhães',
  SBRF: 'Recife / Guararapes',
  SBFZ: 'Fortaleza / Pinto Martins',
  SBFL: 'Florianópolis / Hercílio Luz',
  SBVT: 'Vitória / Eurico de Aguiar Salles',
  SBGO: 'Goiânia / Santa Genoveva',
  SBBE: 'Belém / Val-de-Cans',
  SBEG: 'Manaus / Eduardo Gomes',
}

export const DEFAULT_PINNED_CHART_IDS: string[] = [
  'sbgr-adc-1',
  'sbgr-sid-1',
  'sbgl-iac-1',
  'sbgl-adc-1',
  'sbrj-iac-1',
]

export const TIPO_ORDER = ['ADC', 'PDC', 'GMC', 'IAC', 'SID', 'STAR', 'VAC', 'ARC', 'ENRC'] as const

export function buildAirportBundle(
  icaoInput: string,
  role?: AirportRole,
): AirportChartBundle {
  const icao = icaoInput.trim().toUpperCase()
  const preset = FLAGSHIP_AIRPORTS[icao]

  if (preset) {
    return {
      ...preset,
      role,
    }
  }

  const slug = icao.toLowerCase()
  return {
    icao,
    name: KNOWN_FULL_NAMES[icao] ?? `Aeródromo ${icao}`,
    role,
    metar: `${icao} 271900Z 12008KT 9999 FEW040 25/15 Q1016 NOSIG`,
    metarTime: '271900Z',
    charts: [
      {
        id: `${slug}-adc-1`,
        icaoCode: icao,
        type: 'ADC',
        species: 'IFR',
        name: `AERODROME CHART — ${icao}`,
        meta: 'AD',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: `${slug}-iac-1`,
        icaoCode: icao,
        type: 'IAC',
        species: 'IFR',
        name: `RNP RWY 12 — ${icao}`,
        meta: 'RWY 12 · RNP',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
      {
        id: `${slug}-sid-1`,
        icaoCode: icao,
        type: 'SID',
        species: 'IFR',
        name: `SID RNAV — ${icao}`,
        meta: 'TODAS RWY · RNAV',
        downloadUrl: SAMPLE_CHART_PDF_URL,
      },
    ],
  }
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
