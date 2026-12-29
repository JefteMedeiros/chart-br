# Web Frontend Guidelines

## Project Structure & Module Organization

This is the React 19 + TypeScript + Vite 8 + Tailwind CSS v4 frontend for Chart BR (`apps/web/`).

- `src/routes/`: Thin file-based TanStack Router routes (`__root.tsx`, `index.tsx`, `charts.tsx`). Route files must export **only** `Route` so `@tanstack/router-plugin` auto code-splitting works without warnings. Route tree is generated into `src/routeTree.gen.ts` — **never edit `src/routeTree.gen.ts` manually**.
- `src/components/`: Shared layout (`AppHeader.tsx`, `AppFooter.tsx`, `ThemeProvider.tsx`, `ThemeToggle.tsx`), reusable UI primitives (`ui/`), and feature folders (`home/`, `charts/`, with workspace state managed via `ChartsWorkspaceProvider` / `useChartsWorkspace`). Split large pages into focused subcomponents and pure helper modules rather than monolithic files.
- `src/lib/`: Utilities, storage helpers (`theme.ts`, `recent-airports.ts`, `query-client.ts`, `utils.ts`), and the typed API layer (`src/lib/api/types.ts`, `client.ts`, `queries.ts`).
- `src/__tests__/`: Component and route-behavior tests (never put `*.test.tsx` inside `src/routes/`, which the router plugin scans). Pure library tests live alongside their module (`src/lib/**/*.test.ts`).
- `src/index.css`: Avionics Editorial design system tokens (light/dark), font imports, and custom Tailwind v4 utilities.
- `index.html`: Document shell with inline no-flicker theme initialization (`chart-br-theme`).
- `components.json`: shadcn and UIAble (`@uiable`) registry configuration.

## Build, Lint, Test, and Development Commands

Use `pnpm` (keep `pnpm-lock.yaml`; do not mix `npm` or `yarn` lockfiles).

- `pnpm install`: install dependencies.
- `pnpm dev`: start Vite dev server.
- `pnpm test`: run unit and component tests (`vitest run`).
- `pnpm build`: run TypeScript type-check (`tsc -b`) and production build (`vite build`).
- `pnpm lint`: run ESLint (`eslint .`).
- `pnpm preview`: preview production build locally.

## Coding Style & Conventions

- **Language:** User-facing UI copy must be in **Brazilian Portuguese (`pt-BR`)**; code, types, and technical identifiers in English.
- **Imports & TypeScript:** Use the `@/*` path alias for `src/*`. TypeScript enforces `verbatimModuleSyntax` (`import type` for type-only imports), `erasableSyntaxOnly` (use union types or `as const` objects instead of `enum` or constructor parameter properties), `noUnusedLocals`, and `noUnusedParameters`.
- **API & Data Fetching:**
  - Use the shared Axios instance (`apiClient` in `src/lib/api/client.ts`) and TanStack Query `queryOptions` factories in `src/lib/api/queries.ts`.
  - Keep `VITE_API_BASE_URL` strictly in `.env` (gitignored) / `.env.example` — never hardcode fallback API URLs or ports in `src/`.
  - Mirror backend DTOs in `src/lib/api/types.ts` (note exact JSON property names such as `ChartDto.downloadurl` and `StandardResponseDto<T>.results`).
  - Use `results` from `StandardResponseDto<T>` directly for counts and empty checks; do not recalculate totals on the frontend.
  - Chart `especie` options (`IFR`, `VFR`, `ROTA`) are frontend-only (`CHART_SPECIES_OPTIONS`).
- **React Compiler & Forms:**
  - `babel-plugin-react-compiler` is active in Vite. Avoid manual `useMemo`/`useCallback` unless required for a concrete effect or external-library identity boundary.
  - Use React Hook Form with Zod (`@hookform/resolvers/zod`) and `useWatch` for reactive values.
  - **Gotcha:** When calling `reset(...)` on mounted forms under React Compiler, always pass `{ keepFieldsRef: true }` so DOM inputs stay synced (React Compiler memoizes `register(...)` and uncontrolled `<input>` elements).
- **UI, Icons & PDF Viewer:** Prefer Base UI primitives (`@base-ui/react`), shadcn/UIAble components (`@uiable`) in `src/components/ui/`, and Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`). Aeronautical chart PDFs are rendered on canvas via `pdfjs-dist` (`PdfChartViewer.tsx`) using the Vite `?url` worker import (`pdfjs-dist/build/pdf.worker.min.mjs?url`).
- Keep unused starter assets, dead exports, and empty directories out of `src/` and `public/`.

## Design System ("Avionics Editorial")

Defined in `src/index.css` with light (`:root`) and dark (`.dark` / `[data-theme="dark"]`) themes managed via `ThemeProvider` and `useTheme` in `src/lib/theme.ts`.

- **Tokens:** Use semantic tokens (`bg-canvas`, `bg-surface`, `bg-surface-subtle`, `bg-pdf-stage`, `bg-flap`, `bg-flap-seam`, `border-subtle`, `border-strong`, `border-flap`, `text-primary`, `text-secondary`, `text-muted`, `text-flap`, `accent-primary`, `accent-primary-hover`, `accent-primary-soft`, `accent-on-primary`, `accent-fav`, `status-success`, `status-danger`, and chart category tokens `cat-ground`, `cat-sid`, `cat-star`, `cat-iac`, `cat-area`) and utilities (`shadow-card`, `shadow-floating`, `tabular-data`, `focus-ring-avionics`) instead of raw hex values or generic Tailwind palette colors.
- **Error & Offline States:** Use neutral gray styling (`text-secondary` for icons and body copy, `text-muted` for secondary status labels, matching `ChartsErrorState`) instead of red (`status-danger`) for error, empty, and offline blocking screens. Reserve `status-danger` for destructive actions or inline form validation errors.
- **Typography:**
  - `Inter` (`font-sans`) — UI body and controls.
  - `IBM Plex Serif` (`font-display`) — editorial display headlines.
  - `Barlow Condensed` (`font-board`) — airport split-flap `CHART BR` wordmark.
  - `JetBrains Mono` (`font-mono tabular-data`) — ICAO codes, METAR/TAF strings, frequencies, and numeric aviation data.

## Testing Standards

Tests run with Vitest (`pnpm test`), `@testing-library/react`, and `happy-dom`.

- Always write unit/component tests for explicit user-specified behaviors so features stay documented and regression-safe.
- Default required test coverage for data-driven UI features:
  1. **Loading state:** skeletons rendered for async regions; dependent inputs/selects disabled.
  2. **Happy path:** rendered data matches backend DTOs (using backend `results` directly).
  3. **Empty state:** empty UI renders with safe recovery action and no destructive CTAs.
  4. **Error state:** backend error message is surfaced and retry triggers refetch.
  5. **Explicit interactions & edge guards:** disabled-until-filled buttons, clear/reset isolation, storage caps/eviction, invalid ICAO guards.

## Verification

Before finishing changes in `apps/web`:

- Run `pnpm test`, `pnpm lint`, and `pnpm build`.
- Run `git diff --check` at the repo root to catch whitespace issues.
