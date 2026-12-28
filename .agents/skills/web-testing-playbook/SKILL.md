---
name: web-testing-playbook
description: >-
  Testing patterns and mandatory coverage matrix for Chart BR frontend unit and
  component tests using Vitest, Testing Library, and happy-dom. Use when adding
  or updating features, fixing UI bugs, or documenting explicit behaviors in
  apps/web.
---

# Chart BR Web Testing Playbook

Use this playbook whenever adding a feature, changing user-facing behavior, or fixing a bug in `apps/web/`.

## Test Placement & Environment

- **Pure library/API tests:** Co-locate under `src/lib/**/*.test.ts` (default Node environment; mock `window.localStorage` with an in-memory stub if needed).
- **Component & feature behavior tests:** Place under `apps/web/src/__tests__/*.test.tsx` with `// @vitest-environment happy-dom` on line 1.
- **Never** place `*.test.tsx` files inside `src/routes/` — `@tanstack/router-plugin` scans `src/routes/` to generate `src/routeTree.gen.ts`.
- Keep route files thin (exporting only `Route`) and import the tested component from `src/components/<feature>/`.

## Default Feature Test Matrix

Every data-driven or interactive UI feature should include focused tests for:

1. **Loading state:**
   - Async regions render skeletons (no stale/mock data shown).
   - Dependent inputs, selects, or action buttons are `disabled`.
   - Side effects that require loaded data (such as saving recent aerodromes) do not fire while pending.
2. **Happy path:**
   - Real data from mocked `apiClient.get` responses renders accurately.
   - Backend-owned fields like `StandardResponseDto<T>.results` are displayed directly without frontend recalculation (prove it by passing a distinct `results` value).
3. **Empty state:**
   - Backend `results: 0` (or empty storage) renders the empty state copy.
   - Safe recovery actions work and destructive actions (such as leaving the workspace) are absent.
4. **Error state:**
   - Rejected Axios calls surface the backend `error` message.
   - Clicking retry triggers a new request via `refetch()`.
5. **Explicit interactions & edge guards:**
   - Form buttons disabled until filled; clear/reset clears only intended state (and actually clears DOM values under React Compiler).
   - Focus transitions (for example sequential field fill → submit button focus).
   - Storage caps, deduplication, last-write-wins ordering, and invalid input guards.

## Standard Test Patterns

- **TanStack Query:** Create a fresh `new QueryClient({ defaultOptions: { queries: { retry: false } } })` per test and wrap rendered components in `<QueryClientProvider>` and `<ThemeProvider>`.
- **Axios mocking:** Spy on `apiClient.get` (`vi.spyOn(apiClient, 'get')`) instead of mocking global `fetch`. Restore mocks with `vi.restoreAllMocks()` and call `cleanup()` in `afterEach`.
- **Router mocking:** Mock `@tanstack/react-router` (`useNavigate`, `Link`) cleanly in `vi.mock`.
- **PDF viewer mocking:** Mock `@/components/charts/PdfChartViewer` in workspace tests so `pdfjs-dist` worker/canvas setup does not run in `happy-dom`.

## Verification

Run in `apps/web/`:

```bash
pnpm test && pnpm lint && pnpm build
```

Then run `git diff --check` at the repository root.
