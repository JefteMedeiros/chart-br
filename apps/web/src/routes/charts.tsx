import { createFileRoute, redirect } from '@tanstack/react-router'
import { ChartsWorkspace } from '@/components/charts/ChartsWorkspace'
import { readFlightAirports } from '@/lib/flight-session'

export const Route = createFileRoute('/charts')({
  beforeLoad: () => {
    if (readFlightAirports().length === 0) {
      throw redirect({ to: '/', replace: true })
    }
  },
  component: ChartsWorkspace,
})
