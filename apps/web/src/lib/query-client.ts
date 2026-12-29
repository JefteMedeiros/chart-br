import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 1) {
    return false
  }

  if (axios.isAxiosError(error) && error.response) {
    const { status } = error.response
    if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
      return false
    }
  }

  return true
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false,
    },
  },
})
