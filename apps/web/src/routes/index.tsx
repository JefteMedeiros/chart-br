import { zodResolver } from '@hookform/resolvers/zod'
import { Airplane01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const icaoSearchSchema = z.object({
  icao: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}$/, 'Informe um código ICAO válido (4 letras, ex: SBGR)'),
})

type IcaoSearchForm = z.infer<typeof icaoSearchSchema>

export const Route = createFileRoute('/')({
  component: HomeRoute,
})

function HomeRoute() {
  const [lastSubmittedIcao, setLastSubmittedIcao] = useState<string | null>(
    null,
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IcaoSearchForm>({
    resolver: zodResolver(icaoSearchSchema),
    defaultValues: {
      icao: '',
    },
  })

  const onSubmit = (data: IcaoSearchForm) => {
    setLastSubmittedIcao(data.icao)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 py-12">
      <header className="flex items-center gap-3">
        <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent-primary text-accent-on-primary">
          <HugeiconsIcon icon={Airplane01Icon} size={20} strokeWidth={1.8} />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-primary">
            Chart BR
          </h1>
          <p className="text-sm text-secondary">
            TanStack Router, Hugeicons, React Hook Form, Tailwind CSS e Zod
            configurados.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-6 shadow-card"
      >
        <label htmlFor="icao" className="text-sm font-medium text-primary">
          Código ICAO
        </label>
        <div className="flex gap-2">
          <input
            id="icao"
            type="text"
            maxLength={4}
            placeholder="SBGR"
            {...register('icao')}
            className="tabular-data w-full rounded-md border border-strong bg-surface px-3 py-2 font-mono text-sm uppercase text-primary outline-none transition-colors placeholder:text-muted focus:border-accent-primary focus:shadow-focus-ring"
          />
          <button
            type="submit"
            className="shrink-0 rounded-md bg-accent-primary px-4 py-2 text-sm font-medium text-accent-on-primary transition-colors hover:bg-accent-primary-hover focus-visible:outline-none focus-visible:shadow-focus-ring"
          >
            Buscar
          </button>
        </div>
        {errors.icao ? (
          <p role="alert" className="text-xs text-status-danger">
            {errors.icao.message}
          </p>
        ) : null}
        {lastSubmittedIcao ? (
          <p className="text-xs text-secondary">
            Último ICAO validado:{' '}
            <span className="tabular-data font-mono font-semibold text-primary">
              {lastSubmittedIcao}
            </span>
          </p>
        ) : null}
      </form>
    </main>
  )
}
