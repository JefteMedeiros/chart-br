import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addRecentAirports,
  clearRecentAirports,
  MAX_RECENT_AIRPORTS,
  readRecentAirports,
  RECENT_AIRPORTS_STORAGE_KEY,
} from '@/lib/recent-airports'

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

describe('recent-airports', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: createMemoryStorage() })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts empty when storage has no data or invalid JSON', () => {
    expect(readRecentAirports()).toEqual([])

    window.localStorage.setItem(RECENT_AIRPORTS_STORAGE_KEY, '{invalid')
    expect(readRecentAirports()).toEqual([])
  })

  it('saves loaded aerodromes with ICAO and name, normalizing and ignoring invalid codes', () => {
    const result = addRecentAirports([
      { icao: ' sbgr ', name: '  Guarulhos  ' },
      { icao: '123', name: 'Invalid' },
      { icao: '' },
    ])

    expect(result).toEqual([{ icao: 'SBGR', name: 'Guarulhos' }])
    expect(readRecentAirports()).toEqual([{ icao: 'SBGR', name: 'Guarulhos' }])
  })

  it('prepends each newly loaded aerodrome to the top of the list (last write wins)', () => {
    addRecentAirports([{ icao: 'SBGR', name: 'Guarulhos' }])
    addRecentAirports([{ icao: 'SBGL', name: 'Galeão' }])

    const result = addRecentAirports([{ icao: 'SBKP', name: 'Viracopos' }])

    expect(result).toEqual([
      { icao: 'SBKP', name: 'Viracopos' },
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBGR', name: 'Guarulhos' },
    ])
  })

  it('caps the list at 10 aerodromes and evicts the oldest entry when a new one is loaded', () => {
    const initialTen = [
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBRJ', name: 'Santos Dumont' },
      { icao: 'SBSP', name: 'Congonhas' },
      { icao: 'SBKP', name: 'Viracopos' },
      { icao: 'SBBR', name: 'Brasília' },
      { icao: 'SBCF', name: 'Confins' },
      { icao: 'SBPA', name: 'Porto Alegre' },
      { icao: 'SBCT', name: 'Curitiba' },
      { icao: 'SBSV', name: 'Salvador' },
    ]
    addRecentAirports(initialTen)

    const result = addRecentAirports([{ icao: 'SBRF', name: 'Recife' }])

    expect(result).toHaveLength(MAX_RECENT_AIRPORTS)
    expect(result[0]).toEqual({ icao: 'SBRF', name: 'Recife' })
    expect(result.map((a) => a.icao)).toEqual([
      'SBRF',
      'SBGR',
      'SBGL',
      'SBRJ',
      'SBSP',
      'SBKP',
      'SBBR',
      'SBCF',
      'SBPA',
      'SBCT',
    ])
  })

  it('moves an already-recent aerodrome to the top without duplicates and updates or preserves its name', () => {
    addRecentAirports([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL' },
      { icao: 'SBRJ', name: 'Santos Dumont' },
    ])

    const updated = addRecentAirports([{ icao: 'SBGL', name: 'Galeão' }])
    expect(updated).toEqual([
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBRJ', name: 'Santos Dumont' },
    ])

    const preserved = addRecentAirports([{ icao: 'SBRJ' }])
    expect(preserved).toEqual([
      { icao: 'SBRJ', name: 'Santos Dumont' },
      { icao: 'SBGL', name: 'Galeão' },
      { icao: 'SBGR', name: 'Guarulhos' },
    ])
  })

  it('clears all stored recent aerodromes', () => {
    addRecentAirports([
      { icao: 'SBGR', name: 'Guarulhos' },
      { icao: 'SBGL', name: 'Galeão' },
    ])

    expect(clearRecentAirports()).toEqual([])
    expect(readRecentAirports()).toEqual([])
    expect(window.localStorage.getItem(RECENT_AIRPORTS_STORAGE_KEY)).toBeNull()
  })
})
