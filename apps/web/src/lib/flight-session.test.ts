import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildFlightAirports,
  clearFlightAirports,
  FLIGHT_SESSION_STORAGE_KEY,
  normalizeFlightAirports,
  readFlightAirports,
  saveFlightAirports,
} from '@/lib/flight-session'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return [...store.keys()][index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

describe('flight-session', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { sessionStorage: createMemoryStorage() })
    clearFlightAirports()
  })

  afterEach(() => {
    clearFlightAirports()
    vi.unstubAllGlobals()
  })

  it('starts empty when sessionStorage has no data or invalid JSON', () => {
    expect(readFlightAirports()).toEqual([])

    window.sessionStorage.setItem(FLIGHT_SESSION_STORAGE_KEY, '{invalid')
    expect(readFlightAirports()).toEqual([])
  })

  it('builds normalized flight airports from route input, keeping a destination equal to the origin', () => {
    expect(
      buildFlightAirports({
        origin: ' sbgr ',
        destination: 'sbgl',
        alternate: 'sbrj',
      }),
    ).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBRJ', role: 'Alternativo' },
    ])

    expect(
      buildFlightAirports({
        origin: 'SBGR',
        destination: 'SBGR',
        alternate: 'SBKP',
      }),
    ).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGR', role: 'Destino' },
      { icao: 'SBKP', role: 'Alternativo' },
    ])

    expect(buildFlightAirports({})).toEqual([])
  })

  it('allows the alternate to repeat the origin but never the destination', () => {
    expect(
      buildFlightAirports({
        origin: 'SBGR',
        destination: 'SBGL',
        alternate: 'SBGR',
      }),
    ).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBGR', role: 'Alternativo' },
    ])

    expect(
      buildFlightAirports({
        origin: 'SBGR',
        destination: 'SBGL',
        alternate: 'SBGL',
      }),
    ).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
    ])
  })

  it('persists all airport roles including Adicional in sessionStorage and sorts by role order', () => {
    const saved = saveFlightAirports([
      { icao: 'sbbh', role: 'Adicional' },
      { icao: 'sbrj', role: 'Alternativo' },
      { icao: 'sbkp', role: 'Adicional' },
      { icao: 'sbgl', role: 'Destino' },
      { icao: 'sbgr', role: 'Origem' },
    ])

    const expected = [
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBRJ', role: 'Alternativo' },
      { icao: 'SBBH', role: 'Adicional' },
      { icao: 'SBKP', role: 'Adicional' },
    ]

    expect(saved).toEqual(expected)
    expect(readFlightAirports()).toEqual(expected)
  })

  it('enforces single Origem/Destino/Alternativo slots, max 2 Adicional, and ignores invalid entries', () => {
    expect(
      normalizeFlightAirports([
        { icao: 'SBGR', role: 'Origem' },
        { icao: 'SBSP', role: 'Origem' },
        { icao: 'SBGL', role: 'Destino' },
        { icao: 'SBCF', role: 'Destino' },
        { icao: 'SBRJ', role: 'Alternativo' },
        { icao: 'SBPA', role: 'Alternativo' },
        { icao: 'SBKP', role: 'Adicional' },
        { icao: 'SBCT', role: 'Adicional' },
        { icao: 'SBSV', role: 'Adicional' },
        { icao: '123', role: 'Adicional' },
        { icao: 'SBRF', role: 'Invalido' },
        null,
      ]),
    ).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
      { icao: 'SBRJ', role: 'Alternativo' },
      { icao: 'SBKP', role: 'Adicional' },
      { icao: 'SBCT', role: 'Adicional' },
    ])
  })

  it('falls back to in-memory storage when sessionStorage writes fail', () => {
    const throwingStorage = createMemoryStorage()
    throwingStorage.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    vi.stubGlobal('window', { sessionStorage: throwingStorage })

    saveFlightAirports([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
    ])

    expect(readFlightAirports()).toEqual([
      { icao: 'SBGR', role: 'Origem' },
      { icao: 'SBGL', role: 'Destino' },
    ])

    clearFlightAirports()
    expect(readFlightAirports()).toEqual([])
  })

  it('clears stored flight airports from sessionStorage', () => {
    saveFlightAirports([{ icao: 'SBGR', role: 'Origem' }])

    expect(clearFlightAirports()).toEqual([])
    expect(readFlightAirports()).toEqual([])
    expect(
      window.sessionStorage.getItem(FLIGHT_SESSION_STORAGE_KEY),
    ).toBeNull()
  })
})
