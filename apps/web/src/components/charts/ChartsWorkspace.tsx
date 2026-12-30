import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { AppFooter } from '@/components/AppFooter'
import { AppHeader } from '@/components/AppHeader'
import { AvionicsBackdropCompass } from '@/components/AvionicsBackdropCompass'
import { ChartDetailPane } from '@/components/charts/ChartDetailPane'
import { ChartsFilterBar } from '@/components/charts/ChartsFilterBar'
import { ChartsMasterList } from '@/components/charts/ChartsMasterList'
import {
  ChartsEmptyState,
  ChartsErrorState,
  ChartsLoadingSkeleton,
} from '@/components/charts/ChartsStateViews'
import { useChartsWorkspace } from '@/components/charts/charts-workspace-context'
import { ChartsWorkspaceProvider } from '@/components/charts/ChartsWorkspaceProvider'
import { FlightAirportTabs } from '@/components/charts/FlightAirportTabs'
import { MetarBar } from '@/components/charts/MetarBar'

function ChartsWorkspaceShell() {
  const {
    effectiveViewState,
    chartsErrorMessage,
    isDesktop,
    clearFilters,
    retry,
  } = useChartsWorkspace()

  return (
    <div className="bg-avionics-backdrop-subtle relative flex h-dvh flex-col lg:h-auto lg:min-h-dvh">
      <AvionicsBackdropCompass variant="subtle" />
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

      {/* Below lg the page is locked to the viewport and only the chart list
          scrolls; main scrolls as a fallback when the list hits its min height. */}
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 *:shrink-0 sm:gap-4 sm:px-8 sm:py-6 lg:overflow-visible">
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
            className="flex min-h-64 flex-1 flex-col lg:grid lg:min-h-0 lg:flex-none lg:grid-cols-12 lg:items-start lg:gap-4"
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

      {/* Mobile gives this space to the chart list; the home page keeps the footer */}
      {isDesktop ? <AppFooter maxWidth="6xl" /> : null}
    </div>
  )
}

export function ChartsWorkspace() {
  return (
    <ChartsWorkspaceProvider>
      <ChartsWorkspaceShell />
    </ChartsWorkspaceProvider>
  )
}
