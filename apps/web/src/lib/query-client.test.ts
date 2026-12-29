import { describe, expect, it } from 'vitest'
import { shouldRetryQuery } from '@/lib/query-client'

function makeAxiosStatusError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true,
    response: { status },
  })
}

describe('shouldRetryQuery', () => {
  it('skips retries on non-retryable 4xx client errors', () => {
    expect(shouldRetryQuery(0, makeAxiosStatusError(400))).toBe(false)
    expect(shouldRetryQuery(0, makeAxiosStatusError(404))).toBe(false)
    expect(shouldRetryQuery(0, makeAxiosStatusError(422))).toBe(false)
  })

  it('allows one retry for transient HTTP statuses and network errors', () => {
    const networkError = Object.assign(new Error('Network Error'), {
      isAxiosError: true,
    })

    expect(shouldRetryQuery(0, makeAxiosStatusError(408))).toBe(true)
    expect(shouldRetryQuery(0, makeAxiosStatusError(429))).toBe(true)
    expect(shouldRetryQuery(0, makeAxiosStatusError(500))).toBe(true)
    expect(shouldRetryQuery(0, makeAxiosStatusError(503))).toBe(true)
    expect(shouldRetryQuery(0, networkError)).toBe(true)
  })

  it('stops retrying after the first retry attempt', () => {
    expect(shouldRetryQuery(1, makeAxiosStatusError(503))).toBe(false)
    expect(shouldRetryQuery(2, new Error('Unknown'))).toBe(false)
  })
})
