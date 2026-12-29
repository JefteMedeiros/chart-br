import { Delete02Icon, HistoryIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import type { RecentAirport } from '@/lib/recent-airports'

interface RecentAirportsSectionProps {
  recentAirports: ReadonlyArray<RecentAirport>
  onSelect: (airport: RecentAirport) => void
  onClear: () => void
}

export function RecentAirportsSection({
  recentAirports,
  onSelect,
  onClear,
}: RecentAirportsSectionProps) {
  return (
    <section
      aria-label="Aeródromos recentes"
      className="flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex shrink-0 items-center gap-1 text-xs leading-4 font-medium tracking-wider text-secondary uppercase">
          <HugeiconsIcon
            icon={HistoryIcon}
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Aeródromos recentes</span>
        </span>

        {recentAirports.length > 0 ? (
          <Button
            variant="ghost"
            size="xs"
            onClick={onClear}
            aria-label="Limpar aeródromos recentes"
            className="gap-1 px-1.5 py-0.5"
          >
            <HugeiconsIcon
              icon={Delete02Icon}
              size={14}
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>Limpar</span>
          </Button>
        ) : null}
      </div>

      {recentAirports.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {recentAirports.map((airport) => (
            <Button
              key={airport.icao}
              variant="outline"
              size="sm"
              onClick={() => onSelect(airport)}
              className="min-h-9 max-w-full border-subtle hover:border-strong sm:min-h-0"
            >
              <span className="shrink-0 font-mono tabular-data text-xs leading-4 font-semibold tracking-[0.65px] text-accent-primary">
                {airport.icao}
              </span>
              {airport.name ? (
                <>
                  <span className="shrink-0 text-muted" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate text-[13px] leading-[18px] font-medium text-secondary">
                    {airport.name}
                  </span>
                </>
              ) : null}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-xs leading-5 text-muted">
          Os aeródromos consultados aparecerão aqui.
        </p>
      )}
    </section>
  )
}
