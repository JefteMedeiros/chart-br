import { cn } from '@/lib/utils'

interface AvionicsBackdropCompassProps {
  variant?: 'default' | 'subtle'
}

export function AvionicsBackdropCompass({
  variant = 'default',
}: AvionicsBackdropCompassProps) {
  const isDefault = variant === 'default'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 hidden overflow-hidden select-none sm:block',
        isDefault ? 'opacity-100' : 'opacity-45',
      )}
    >
      {/* Top-left sweeping cartographic radial arc + VOR fix (Home lg+ screens) */}
      {isDefault ? (
        <svg
          viewBox="0 0 720 720"
          fill="none"
          className="absolute top-14 left-0 hidden size-[540px] lg:block xl:size-[720px]"
        >
          <circle
            cx="0"
            cy="0"
            r="540"
            stroke="var(--backdrop-compass-emerald)"
            strokeWidth="1.5"
            strokeDasharray="10 12"
          />
          <circle
            cx="0"
            cy="0"
            r="360"
            stroke="var(--backdrop-compass-line)"
            strokeWidth="1"
          />
          <circle
            cx="0"
            cy="0"
            r="180"
            stroke="var(--backdrop-compass-line)"
            strokeWidth="1"
            strokeDasharray="5 8"
          />
          <line
            x1="0"
            y1="0"
            x2="460"
            y2="460"
            stroke="var(--backdrop-compass-line)"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          {/* Waypoint fix diamond at the exact 45-deg intersection on r=540 (382, 382) */}
          <polygon
            points="382,371 393,382 382,393 371,382"
            stroke="var(--backdrop-compass-emerald)"
            strokeWidth="1.5"
          />
        </svg>
      ) : null}

      {/*
        Oversized bottom-right VOR compass rose locked to the 60px right-bottom grid (hidden on mobile):
        - Home lg+: 1080x1080 at (-180px, -180px) -> center at exact (right: 360px, bottom: 360px)
        - Home sm / Charts sm+: 720x720 at (-120px, -120px) -> center at exact (right: 240px, bottom: 240px)
      */}
      <svg
        viewBox="0 0 1080 1080"
        fill="none"
        className={cn(
          'absolute -right-[120px] -bottom-[120px] size-[720px]',
          isDefault && 'lg:-right-[180px] lg:-bottom-[180px] lg:size-[1080px]',
        )}
      >
        <circle
          cx="540.5"
          cy="540.5"
          r="480"
          stroke="var(--backdrop-compass-accent)"
          strokeWidth="1.5"
          strokeDasharray="12 12"
        />
        <circle
          cx="540.5"
          cy="540.5"
          r="360"
          stroke="var(--backdrop-compass-line)"
          strokeWidth="1"
        />
        <circle
          cx="540.5"
          cy="540.5"
          r="240"
          stroke="var(--backdrop-compass-line)"
          strokeWidth="1"
        />
        <circle
          cx="540.5"
          cy="540.5"
          r="120"
          stroke="var(--backdrop-compass-line)"
          strokeWidth="1"
          strokeDasharray="6 8"
        />
        <line
          x1="540.5"
          y1="0"
          x2="540.5"
          y2="1080"
          stroke="var(--backdrop-compass-line)"
          strokeWidth="1"
        />
        <line
          x1="0"
          y1="540.5"
          x2="1080"
          y2="540.5"
          stroke="var(--backdrop-compass-line)"
          strokeWidth="1"
        />
        {/* Cardinal ticks on the r=480 compass ring */}
        <line
          x1="540.5"
          y1="50"
          x2="540.5"
          y2="70"
          stroke="var(--backdrop-compass-accent)"
          strokeWidth="1.5"
        />
        <line
          x1="540.5"
          y1="1010"
          x2="540.5"
          y2="1030"
          stroke="var(--backdrop-compass-accent)"
          strokeWidth="1.5"
        />
        <line
          x1="50"
          y1="540.5"
          x2="70"
          y2="540.5"
          stroke="var(--backdrop-compass-accent)"
          strokeWidth="1.5"
        />
        <line
          x1="1010"
          y1="540.5"
          x2="1030"
          y2="540.5"
          stroke="var(--backdrop-compass-accent)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  )
}
