import { z } from 'zod'
import { ALTERNATE_MATCHES_DESTINATION_MESSAGE } from '@/lib/flight-session'

export const ROUTE_FIELDS = ['origin', 'destination', 'alternate'] as const
export type RouteField = (typeof ROUTE_FIELDS)[number]

const ICAO_REGEX = /^[A-Z]{4}$/

const optionalIcaoField = z
  .string()
  .trim()
  .toUpperCase()
  .refine(
    (value) => value === '' || ICAO_REGEX.test(value),
    'Código ICAO inválido (4 letras)',
  )

export const flightRouteSchema = z
  .object({
    origin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(ICAO_REGEX, 'Informe o ICAO de origem (4 letras)'),
    destination: optionalIcaoField,
    alternate: optionalIcaoField,
  })
  .refine(
    ({ destination, alternate }) =>
      !ICAO_REGEX.test(alternate) || alternate !== destination,
    {
      path: ['alternate'],
      message: ALTERNATE_MATCHES_DESTINATION_MESSAGE,
      // Report it together with the field errors instead of after they are fixed
      when: () => true,
    },
  )

export type FlightRouteFormValues = z.infer<typeof flightRouteSchema>

export interface RecentSelectionOutcome {
  targetField: RouteField
  nextActiveField: RouteField
  focusField: RouteField | null
}

export function resolveRecentSelection(
  fieldValues: Record<RouteField, string>,
  activeField: RouteField,
  icao: string,
): RecentSelectionOutcome {
  const activeIndex = ROUTE_FIELDS.indexOf(activeField)
  const orderedFromActive = [
    ...ROUTE_FIELDS.slice(activeIndex),
    ...ROUTE_FIELDS.slice(0, activeIndex),
  ]
  const targetField =
    orderedFromActive.find((field) => fieldValues[field].trim() === '') ??
    activeField

  const nextValues: Record<RouteField, string> = {
    ...fieldValues,
    [targetField]: icao,
  }
  const nextIndex =
    (ROUTE_FIELDS.indexOf(targetField) + 1) % ROUTE_FIELDS.length
  const nextOrdered = [
    ...ROUTE_FIELDS.slice(nextIndex),
    ...ROUTE_FIELDS.slice(0, nextIndex),
  ]
  const nextEmptyField = nextOrdered.find(
    (field) => nextValues[field].trim() === '',
  )

  return {
    targetField,
    nextActiveField: nextEmptyField ?? ROUTE_FIELDS[nextIndex],
    focusField: nextEmptyField ?? null,
  }
}
