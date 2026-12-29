import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { ChartDetailPane } from '@/components/charts/ChartDetailPane'
import { ChartsFilterBar } from '@/components/charts/ChartsFilterBar'
import { ChartsMasterList } from '@/components/charts/ChartsMasterList'
import {
  ChartsEmptyState,
  ChartsErrorState,
  ChartsLoadingSkeleton,
} from '@/components/charts/ChartsStateViews'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import type { ChartsSearchParams } from '@/components/charts/charts-workspace-helpers'
import { ChartsWorkspaceProvider } from '@/components/charts/ChartsWorkspaceProvider'
import { FlightAirportTabs } from '@/components/charts/FlightAirportTabs'
import { MetarBar } from '@/components/charts/MetarBar'

export type { ChartsSearchParams }

interface ChartsWorkspaceProps {
  search: ChartsSearchParams
}

function ChartsWorkspaceShell() {
  const {
    effectiveViewState,
    chartsErrorMessage,
    clearFilters,
    retry,
  } = useChartsWorkspace()

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        maxWidth="6xl"
        rightOfThemeToggle={
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-md py-1 text-xs leading-5 font-medium whitespace-nowrap text-secondary transition-colors hover:text-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring sm:gap-1 sm:text-sm"
          >
            <HugeiconsIcon
              icon={ArrowLeft01Icon}
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
              className="sm:size-[18px]"
            />
            <span>Nova busca</span>
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-4 sm:gap-4 sm:px-8 sm:py-6">
        <section
          aria-label="Aeródromos do voo e pasta de voo"
          className="flex flex-col gap-2.5 sm:gap-2"
        >
          <FlightAirportTabs />
          <MetarBar />
        </section>

        <ChartsFilterBar />

        {effectiveViewState === 'results' ? (
          <section
            aria-label="Lista de cartas e pré-visualização"
            className="grid grid-cols-12 items-start gap-4"
          >
            <ChartsMasterList />
            <ChartDetailPane />
          </section>
        ) : effectiveViewState === 'loading' ? (
          <ChartsLoadingSkeleton />
        ) : effectiveViewState === 'empty' ? (
          <ChartsEmptyState onClearFilters={clearFilters} />
        ) : (
          <ChartsErrorState message={chartsErrorMessage} onRetry={retry} />
        )}
      </main>

      <AppFooter maxWidth="6xl" />
    </div>
  )
}

export function ChartsWorkspace({ search }: ChartsWorkspaceProps) {
  return (
    <ChartsWorkspaceProvider search={search}>
      <ChartsWorkspaceShell />
    </ChartsWorkspaceProvider>
  )
}
