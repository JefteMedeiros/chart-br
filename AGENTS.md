# AGENTS.md

## Overview

**Chart BR** is a non-commercial flight simulator companion for viewing Brazilian AISWEB aeronautical charts and weather reports (METAR/TAF). User-facing UI copy is in **Brazilian Portuguese (`pt-BR`)**; code, types, and technical identifiers are in English (except AISWEB query parameters such as `especie` and `tipo`).

## Project Guides (Routing)

Antigravity does not auto-load `AGENTS.md` files from subdirectories when opened at the repository root. **Read the relevant app guide before making changes inside that workspace:**

| Scope | Guide | Stack |
| --- | --- | --- |
| Backend API (`apps/backend/`) | `apps/backend/AGENTS.md` | .NET 10 ASP.NET Core minimal API, AISWEB XML integration, Scalar/OpenAPI |
| Web Frontend (`apps/web/`) | `apps/web/AGENTS.md` | React 19, TypeScript, Vite 8, Tailwind CSS v4, TanStack Router, Base UI, Hugeicons |

## Repository Structure

- `apps/backend/` — .NET 10 minimal API exposing `GET /charts`, `GET /charts/view/{token}` (inline PDF proxy), and `GET /metar`.
- `apps/web/` — Web application using `pnpm` and the "Avionics Editorial" light/dark design system.
- `screens/` — Local static HTML reference mockups (not part of the runtime build).

## Quick Verification

No automated test suite is currently configured in either app. Before finishing changes:

- **Web (`apps/web`):** run `pnpm lint` and `pnpm build`.
- **Backend (`apps/backend`):** run `dotnet build --no-restore` and verify affected endpoints.
- **Repo root:** run `git diff --check` to catch whitespace issues.

## Security & Configuration

- Never commit AISWEB credentials, `.env` files, or secrets, and never log authenticated AISWEB request URLs.
- Backend credentials bind to `AiswebOptions` via .NET user secrets or environment variables (`AiswebOptions__ApiKey`, `AiswebOptions__ApiPass`). `.env` is not loaded automatically by ASP.NET Core.
- Do not commit temporary Playwright screenshots/logs from `.playwright-mcp/`.

## Commits

- Use single-line Conventional Commits with optional scope (`feat(web): ...`, `fix(backend): ...`, `refactor:`, `chore:`, `docs:`).
- Separate refactors and documentation updates from feature changes. Do not add co-author trailers.
