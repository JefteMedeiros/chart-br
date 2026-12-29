# AGENTS.md

## Overview

**Chart BR** is a non-commercial flight simulator companion for viewing Brazilian AISWEB aeronautical charts and weather reports (METAR/TAF). User-facing UI copy is in **Brazilian Portuguese (`pt-BR`)**; code, types, and technical identifiers are in English (except AISWEB query parameters such as `especie` and `tipo`).

## Project Guides (Routing)

Antigravity does not auto-load `AGENTS.md` files from subdirectories when opened at the repository root. **Read the relevant app guide before making changes inside that workspace:**

| Scope | Guide | Stack |
| --- | --- | --- |
| Backend API (`apps/backend/`) | `apps/backend/AGENTS.md` | .NET 10 ASP.NET Core minimal API, AISWEB XML integration, OutputCache, Scalar/OpenAPI, xUnit |
| Web Frontend (`apps/web/`) | `apps/web/AGENTS.md` | React 19, TypeScript, Vite 8, Tailwind CSS v4, TanStack Router, TanStack Query, Axios, Base UI, Hugeicons, Vitest |

## Repository Structure

- `apps/backend/` — .NET 10 minimal API exposing `GET /charts`, `GET /charts/view/{id}` (inline PDF proxy), `GET /rotaer`, and `GET /metar`, with xUnit unit and endpoint integration tests under `apps/backend/Tests/`.
- `apps/web/` — Web application using `pnpm` and the "Avionics Editorial" light/dark design system.
- `.agents/skills/` — Project-specific agent skills (`add-aisweb-endpoint`, `backend-testing-playbook`, `wire-api-endpoint`, `web-testing-playbook`).

## Cross-App Contracts & Testing

- `StandardResponseDto<T>` owns the `results` count on the backend (`0` on errors, total items for `/charts`, `1` for single-resource endpoints). The frontend must render `results` directly and must not recalculate totals from payloads.
- Always write unit/integration tests for new features, bug fixes, and explicit user-specified behaviors across both apps (see `apps/backend/AGENTS.md`, `.agents/skills/backend-testing-playbook/SKILL.md`, `apps/web/AGENTS.md`, and `.agents/skills/web-testing-playbook/SKILL.md`).

## Quick Verification

Before finishing changes:

- **Web (`apps/web`):** run `pnpm test`, `pnpm lint`, and `pnpm build`.
- **Backend (`apps/backend`):** run `dotnet test chart-br.slnx --no-restore` and `dotnet build --no-restore chart-br.slnx`.
- **Repo root:** run `git diff --check` to catch whitespace issues.

## Security & Configuration

- Never commit AISWEB credentials, `.env` files, or secrets, and never log authenticated AISWEB request URLs.
- Backend credentials bind to `AiswebOptions` via .NET user secrets or environment variables (`AiswebOptions__ApiKey`, `AiswebOptions__ApiPass`). `.env` is not loaded automatically by ASP.NET Core.
- Frontend API configuration (`VITE_API_BASE_URL`) lives only in `apps/web/.env` (gitignored) and is documented in `apps/web/.env.example` — never hardcode API URLs in source files.
- Do not commit temporary Playwright screenshots/logs from `.playwright-mcp/`.

## Commits

- Use single-line Conventional Commits with optional scope (`feat(web): ...`, `fix(backend): ...`, `refactor:`, `chore:`, `docs:`).
- Separate refactors and documentation updates from feature changes. Do not add co-author trailers.
