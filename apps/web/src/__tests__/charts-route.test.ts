// @vitest-environment happy-dom
import { isRedirect } from '@tanstack/react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearFlightAirports, saveFlightAirports } from '@/lib/flight-session'
import { Route } from '@/routes/charts'

describe('/charts route guard', () => {
  beforeEach(() => {
    clearFlightAirports()
  })

  afterEach(() => {
    clearFlightAirports()
  })

  it('redirects to / when no flight airports exist in sessionStorage', () => {
    const beforeLoad = Route.options.beforeLoad
    expect(beforeLoad).toBeTypeOf('function')

    let caught: unknown
    try {
      beforeLoad?.({} as never)
    } catch (error) {
      caught = error
    }

    expect(isRedirect(caught)).toBe(true)
    if (isRedirect(caught)) {
      expect(caught.options.to).toBe('/')
      expect(caught.options.replace).toBe(true)
    }
  })

  it('allows entering /charts without URL search params when a flight session exists', () => {
    saveFlightAirports([{ icao: 'SBGR', role: 'Origem' }])

    expect(Route.options.validateSearch).toBeUndefined()
    expect(() => Route.options.beforeLoad?.({} as never)).not.toThrow()
  })
})
