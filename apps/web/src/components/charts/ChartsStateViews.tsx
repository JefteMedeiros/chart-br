import {
  AlertCircleIcon,
  RefreshIcon,
  SearchRemoveIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Link } from '@tanstack/react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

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
          <Skeleton className="h-4 w-16 bg-border" />
          <Skeleton className="h-4 w-14 bg-border" />
        </div>
        <div className="divide-y divide-subtle">
          {SKELETON_ROWS.map((row, index) => (
            <div key={index} className="flex flex-col gap-1.5 p-4">
              <Skeleton className={cn('h-4', row.title)} />
              <Skeleton className={cn('h-3', row.sub)} />
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 hidden flex-col gap-4 rounded-lg border border-subtle bg-surface p-6 lg:col-span-7 lg:flex">
        <div className="flex items-start justify-between gap-4 border-b border-subtle pb-4">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-7 w-64" />
          </div>
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
        <Skeleton className="min-h-[380px] rounded-md border border-subtle bg-pdf-stage" />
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
      className="flex flex-col items-center gap-2 rounded-lg border border-subtle bg-surface p-6 text-center sm:p-8"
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
        <Button onClick={onClearFilters}>Limpar filtros</Button>
      </div>
    </section>
  )
}

interface ChartsErrorStateProps {
  message?: string
  onRetry: () => void
}

export function ChartsErrorState({
  message,
  onRetry,
}: ChartsErrorStateProps) {
  return (
    <section
      aria-label="Erro ao carregar cartas"
      className="flex flex-col items-center gap-2 rounded-lg border border-subtle bg-surface p-6 text-center sm:p-8"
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
        {message ??
          'O serviço de cartas não respondeu ou retornou um código ICAO inválido. Verifique o código do aeródromo e tente novamente.'}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onRetry}>
          <HugeiconsIcon
            icon={RefreshIcon}
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span>Tentar novamente</span>
        </Button>
        <Link
          to="/"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'border-subtle hover:border-accent-primary',
          )}
        >
          Nova busca
        </Link>
      </div>
    </section>
  )
}
