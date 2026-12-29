import { describe, expect, it } from 'vitest'
import {
  buildInitialAirports,
  getApiErrorMessage,
} from '@/components/charts/charts-workspace-helpers'

describe('charts-workspace-helpers', () => {
  describe('buildInitialAirports', () => {
    it('returns minimal flight airport entries from search params without mock payloads', () => {
      expect(
        buildInitialAirports({
          origin: 'SBGR',
          destination: 'SBGL',
          alternate: 'SBRJ',
        }),
      ).toEqual([
        { icao: 'SBGR', role: 'Origem' },
        { icao: 'SBGL', role: 'Destino' },
        { icao: 'SBRJ', role: 'Alternativo' },
      ])
    })

    it('deduplicates identical ICAO params while preserving first assigned role', () => {
      expect(
        buildInitialAirports({
          origin: 'SBGR',
          destination: 'SBGR',
          alternate: 'SBKP',
        }),
      ).toEqual([
        { icao: 'SBGR', role: 'Origem' },
        { icao: 'SBKP', role: 'Alternativo' },
      ])
    })
  })

  describe('getApiErrorMessage', () => {
    it('returns trimmed backend error message when present', () => {
      const error = Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: {
          data: {
            success: false,
            data: null,
            results: 0,
            error: '  O código ICAO deve conter exatamente quatro letras.  ',
            errorCode: 'Validation',
          },
        },
      })

      expect(getApiErrorMessage(error)).toBe(
        'O código ICAO deve conter exatamente quatro letras.',
      )
    })

    it('maps backend errorCode to pt-BR when error message is absent', () => {
      const error = Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: {
          data: {
            success: false,
            data: null,
            results: 0,
            error: null,
            errorCode: 'Timeout',
          },
        },
      })

      expect(getApiErrorMessage(error)).toBe(
        'A requisição excedeu o tempo limite. Tente novamente.',
      )
    })

    it('returns pt-BR timeout message for Axios timeout errors', () => {
      const error = Object.assign(new Error('timeout of 10000ms exceeded'), {
        isAxiosError: true,
        code: 'ECONNABORTED',
      })

      expect(getApiErrorMessage(error)).toBe(
        'A requisição excedeu o tempo limite. Tente novamente.',
      )
    })

    it('returns pt-BR connectivity message for network errors without response', () => {
      const error = Object.assign(new Error('Network Error'), {
        isAxiosError: true,
        code: 'ERR_NETWORK',
      })

      expect(getApiErrorMessage(error)).toBe(
        'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      )
    })

    it('returns undefined for non-API HTTP responses and generic JS errors so components use pt-BR fallbacks', () => {
      const htmlProxyError = Object.assign(
        new Error('Request failed with status code 502'),
        {
          isAxiosError: true,
          response: {
            status: 502,
            data: 'Bad Gateway',
          },
        },
      )

      expect(getApiErrorMessage(htmlProxyError)).toBeUndefined()
      expect(getApiErrorMessage(new Error('Unexpected failure'))).toBeUndefined()
    })
  })
})
