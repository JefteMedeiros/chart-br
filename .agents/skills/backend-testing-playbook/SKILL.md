---
name: backend-testing-playbook
description: >-
  Testing patterns and mandatory coverage matrix for Chart BR backend unit and
  endpoint integration tests using xUnit, WebApplicationFactory, and stubbed
  HttpMessageHandler. Use when adding or updating endpoints, mappers,
  validation, caching, or error handling in apps/backend.
---

# Chart BR Backend Testing Playbook

Use this playbook whenever adding a feature, changing endpoint contracts, tuning caching, or fixing a bug in `apps/backend/`.

## Test Placement & Isolation

- **Project location:** `apps/backend/Tests/chart-br.Tests.csproj` (included in `apps/backend/chart-br.slnx`, excluded from `chart-br.csproj` compilation and Docker builds via `.dockerignore`).
- **Folder mirroring:** Mirror source namespaces beneath `apps/backend/Tests/`:
  - `Validation/` — ICAO and query parameter validators
  - `Integrations/Aisweb/` — `AiswebXml`, `AiswebMappers`, and `AiswebClient`
  - `Endpoints/` — end-to-end HTTP pipeline tests via `WebApplicationFactory<Program>`
  - `Helpers/` — `StubHttpMessageHandler`, `ChartBrWebApplicationFactory`
- **Naming convention:** `MethodOrEndpoint_Scenario_ExpectedResult` (for example `MapMetar_MissingOrEmptyMetar_ThrowsInvalidResponse`).
- **Zero live credentials or network calls:** Always use `StubHttpMessageHandler` and `ChartBrWebApplicationFactory` with dummy `AiswebOptions` (`TestApiKey` / `TestApiPass`). Never depend on .NET user secrets, `.env`, or live AISWEB traffic.

## Default Feature Test Matrix

Every endpoint, mapper, or integration change should cover:

1. **Validation & edge guards:**
   - Missing, blank, or malformed parameters return `400 BadRequest`, `Success = false`, `Results = 0`, `ErrorCode = ResponseErrorCode.Validation`, and localized `pt-BR` error messages without calling AISWEB.
   - Input normalization (trimming + uppercase ICAO, species, and `tipo`).
2. **XML parsing & mapping:**
   - Representative valid XML populates DTOs accurately (including bulletin terminator trimming, grouping, and case normalization).
   - Optional fields missing or blank map to `null` or empty collections cleanly.
   - Malformed XML, wrong root elements, and missing required fields throw `AiswebException(AiswebFailureKind.InvalidResponse)`.
3. **AISWEB client error mapping & cancellation:**
   - Non-2xx status → `UpstreamError`, empty/whitespace body → `EmptyResponse`, `HttpRequestException` → `Communication`, `HttpClient` timeout → `Timeout`, missing/expired chart ID → `NotFound`, non-PDF or unsafe link → `InvalidResponse`.
   - Caller `CancellationToken` cancellation is preserved (`OperationCanceledException` is rethrown, never misclassified as `Timeout`).
4. **Endpoint contracts & caching:**
   - Happy path returns `200 OK` and backend-owned `StandardResponseDto<T>.Results` (`1` for single-resource endpoints, total chart count for `/charts`).
   - Explicit `Cache-Control` headers (`no-store` for JSON endpoints; `public, max-age=7200` and inline/nosniff/no `Accept-Ranges: bytes` for `/charts/view/{id}`).
   - `OutputCache` serves repeated normalized requests with 1 upstream call, never caches error responses (`4xx`/`5xx`), and does not let an aborted request poison a concurrent request (`.SetLocking(false)`).
5. **Security:**
   - Unexpected exceptions return `500 InternalServerError` with `ErrorCode = ResponseErrorCode.Unknown` and generic `pt-BR` copy — never leaking `apiKey`, `apiPass`, authenticated AISWEB URLs, or raw exception messages.

## Verification

Run in `apps/backend/`:

```bash
dotnet test chart-br.slnx --no-restore && dotnet build --no-restore chart-br.slnx
```

Then run `git diff --check` at the repository root.
