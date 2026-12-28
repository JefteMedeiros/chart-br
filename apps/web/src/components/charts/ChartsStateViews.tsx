import {
  AlertCircleIcon,
  RefreshIcon,
  SearchRemoveIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'

const SKELETON_ROWS = [
  { title: 'w-3/4', sub: 'w-1/3' },
  { title: 'w-2/3', sub: 'w-1/4' },
  { title: 'w-4/5', sub: 'w-2/5' },
  { title: 'w-1/2', sub: 'w-1/3' },
] as const

export function ChartsLoadingSkeleton() {
  return (
    <section
      aria-label="Carregando cartas"
      className="grid grid-cols-12 items-start gap-4"
    >
      <div className="col-span-12 overflow-hidden rounded-lg border border-subtle bg-surface lg:col-span-5">
        <div className="flex items-center justify-between border-b border-subtle bg-surface-subtle px-4 py-2">
          <div className="h-4 w-16 animate-pulse rounded-sm bg-border-subtle" />
          <div className="h-4 w-14 animate-pulse rounded-sm bg-border-subtle" />
        </div>
        <div className="divide-y divide-subtle">
          {SKELETON_ROWS.map((row, index) => (
            <div key={index} className="flex flex-col gap-1.5 p-4">
              <div
                className={`h-4 animate-pulse rounded-sm bg-surface-subtle ${row.title}`}
              />
              <div
                className={`h-3 animate-pulse rounded-sm bg-surface-subtle ${row.sub}`}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 flex flex-col gap-4 rounded-lg border border-subtle bg-surface p-6 lg:col-span-7">
        <div className="flex items-start justify-between gap-4 border-b border-subtle pb-4">
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-5 w-32 animate-pulse rounded-sm bg-surface-subtle" />
            <div className="h-7 w-64 animate-pulse rounded-sm bg-surface-subtle" />
          </div>
          <div className="h-9 w-28 animate-pulse rounded-md bg-surface-subtle" />
        </div>
        <div className="min-h-[380px] animate-pulse rounded-md border border-subtle bg-pdf-stage" />
      </div>
    </section>
  )
}

interface ChartsEmptyStateProps {
  onClearFilters: () => void
}

export function ChartsEmptyState({ onClearFilters }: ChartsEmptyStateProps) {
  return (
    <section
      aria-label="Nenhuma carta encontrada"
      className="flex flex-col items-center gap-2 rounded-lg border border-subtle bg-surface p-8 text-center"
    >
      <HugeiconsIcon
        icon={SearchRemoveIcon}
        size={36}
        strokeWidth={1.6}
        aria-hidden="true"
        className="text-secondary"
      />
      <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.3px] text-primary">
        Nenhuma carta encontrada
      </h3>
      <p className="max-w-md text-sm leading-5 text-secondary">
        Nenhuma carta aeronáutica corresponde ao aeródromo selecionado ou aos
        filtros de Espécie e Tipo ativos.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-accent-primary bg-accent-primary px-4 py-2 text-sm leading-5 font-medium text-accent-on-primary transition-colors hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          Limpar filtros
        </button>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-surface px-4 py-2 text-sm leading-5 font-medium text-primary transition-colors hover:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
        >
          Nova busca
        </Link>
      </div>
    </section>
  )
}

interface ChartsErrorStateProps {
  onRetry: () => void
}

export function ChartsErrorState({ onRetry }: ChartsErrorStateProps) {
  return (
    <section
      aria-label="Erro ao carregar cartas"
      className="flex flex-col items-center gap-2 rounded-lg border border-subtle bg-surface p-8 text-center"
    >
      <HugeiconsIcon
        icon={AlertCircleIcon}
        size={36}
        strokeWidth={1.6}
        aria-hidden="true"
        className="text-secondary"
      />
      <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.3px] text-primary">
        Não foi possível carregar as cartas
      </h3>
      <p className="max-w-md text-sm leading-5 text-secondary">
        O serviço de cartas não respondeu ou retornou um código ICAO inválido.
        Verifique o código do aeródromo e tente novamente.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-accent-primary bg-accent-primary px-4 py-2 text-sm leading-5 font-medium text-accent-on-primary transition-colors hover:border-accent-primary-hover hover:bg-accent-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Tentar novamente</span>
        </button>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-surface px-4 py-2 text-sm leading-5 font-medium text-primary transition-colors hover:border-accent-primary focus-visible:outline-none focus-visible:shadow-focus-ring"
        >
          Nova busca
        </Link>
      </div>
    </section>
  )
}
