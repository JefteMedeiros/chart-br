---
name: wire-api-endpoint
description: >-
  End-to-end checklist for wiring a Chart BR backend API endpoint into the React
  frontend using Axios, TanStack Query, typesafe DTOs, loading/empty/error UI
  states, and Vitest unit tests. Use when integrating any backend endpoint (such
  as /metar, /charts, /rotaer, or new endpoints) into apps/web.
---

# Wire Backend Endpoint into Chart BR Web

Follow this procedure when connecting a backend endpoint in `apps/backend/` to `apps/web/`.

## Steps

1. **Inspect the backend contract first**
   - Read the endpoint file in `apps/backend/Endpoints/` and its DTO(s) in `apps/backend/Dtos/` (plus `StandardResponseDto.cs` and `Validation/`).
   - Note exact `[JsonPropertyName]` casing (for example `downloadurl`), query parameter names (`icaoCode`, `especie`, `tipo`), nullable fields, and how `Results` is populated.
   - Verify whether any backend count or status belongs in `StandardResponseDto<T>.Results` rather than being calculated on the frontend.

2. **Mirror types in `apps/web/src/lib/api/types.ts`**
   - Add or update TypeScript interfaces matching the backend JSON contract 1-to-1.
   - Respect `verbatimModuleSyntax` (`import type`) and `erasableSyntaxOnly` (union types instead of `enum`).

3. **Add a TanStack Query `queryOptions` factory in `apps/web/src/lib/api/queries.ts`**
   - Use `apiClient.get<StandardResponseDto<...>>(...)` from `@/lib/api/client` — do not add custom `fetch` wrappers or hardcode any base URL/port (`VITE_API_BASE_URL` lives only in `.env` / `.env.example`).
   - Pass `{ params, signal }` to `apiClient.get`.
   - Guard invalid inputs with `enabled` (for example `ICAO_PATTERN.test(normalizedIcao)`).
   - Return the full `StandardResponseDto<T>` so consumers can read both `data` and `results` directly.

4. **Wire the UI with all required view states**
   - **Loading:** Render matching pulsing skeletons (`animate-pulse bg-surface-subtle`) for async elements and disable dependent filter/search/select controls (`disabled={isLoading}`).
   - **Happy path:** Render backend fields directly (use `response.results` for counts and empty checks without recalculating totals).
   - **Empty:** Render a clear `pt-BR` empty state with safe recovery actions (avoid destructive navigation actions like resetting the flight workspace).
   - **Error:** Extract backend error messages via `axios.isAxiosError<StandardResponseDto<unknown>>(error)` (`error.response?.data?.error ?? error.message`) and wire retry buttons to `refetch()`.
   - Keep `src/routes/*.tsx` thin (exporting only `Route`); place feature components and pure helpers under `src/components/<feature>/`.

5. **Write tests using `web-testing-playbook`**
   - Add query option tests in `apps/web/src/lib/api/queries.test.ts`.
   - Add UI state tests in `apps/web/src/__tests__/` covering loading (skeletons + disabled controls), happy path (`results` used directly), empty state, error state + retry, and any explicit user-specified side effects.

6. **Verify**
   - If backend files changed: run `dotnet build --no-restore` in `apps/backend/`.
   - In `apps/web/`: run `pnpm test`, `pnpm lint`, and `pnpm build`.
   - At repo root: run `git diff --check`.
