---
name: add-aisweb-endpoint
description: >-
  End-to-end checklist for adding or updating an AISWEB-backed minimal API
  endpoint in apps/backend with validation, XML mapping, OutputCache policy,
  Cache-Control headers, security guardrails, and xUnit tests. Use when
  creating or modifying endpoints in apps/backend.
---

# Add or Update an AISWEB Endpoint in Chart BR Backend

Follow this procedure when adding or changing a minimal API endpoint in `apps/backend/`.

## Steps

1. **Define the AISWEB area and DTO contract**
   - Check or add the AISWEB `area` constant in `apps/backend/Integrations/Aisweb/EndpointArea.cs`.
   - Add or update DTO(s) in `apps/backend/Dtos/` with explicit `[JsonPropertyName]` attributes matching the intended JSON contract.
   - Wrap JSON responses in `StandardResponseDto<T>` and set `Results` on the backend (`0` on errors, item total for collection endpoints, `1` for single-resource endpoints).

2. **Add parameter normalization and validation**
   - Reuse `IcaoValidator` or add a focused validator in `apps/backend/Validation/`.
   - Return user-facing validation errors in **Brazilian Portuguese (`pt-BR`)** via `ApiErrorResponses.Create(StatusCodes.Status400BadRequest, message, ResponseErrorCode.Validation)`.

3. **Implement XML mapping and client fetch**
   - Add XML mapping in `apps/backend/Integrations/Aisweb/AiswebMappers.cs` using `AiswebXml` helpers (`ReadRequired`, `ReadOptional`, `ReadOptionalInt`, `ReadOptionalAttribute`).
   - Add the async fetch method in `apps/backend/Integrations/Aisweb/AiswebClient.cs` (with `Async` suffix), using `GetXmlAsync` where applicable.
   - Pass `CancellationToken` through every HTTP call and preserve caller cancellation.
   - Never log authenticated AISWEB request URLs or leak `ApiKey`/`ApiPass` in thrown public messages.

4. **Map the endpoint with explicit caching headers and `OutputCache`**
   - Add or update the route handler in `apps/backend/Endpoints/`.
   - Set `Cache-Control` explicitly on success:
     - JSON endpoints: `response.Headers.CacheControl = "no-store";` (TanStack Query owns in-tab caching; backend `OutputCache` handles reloads/shared traffic without double-cache conflicts).
     - Immutable binary assets (like chart PDFs): `response.Headers.CacheControl = "public, max-age=...";` with `enableRangeProcessing: false`.
   - Add a policy constant in `apps/backend/Api/CachePolicies.cs` and register it in `apps/backend/Program.cs`:
     - Set an explicit `.Expire(...)` matching the data volatility.
     - Always call `.SetLocking(false)` so an aborted caller never poisons concurrent callers with `TaskCanceledException`.
     - Vary by normalized query/route values (`.SetVaryByQuery(Array.Empty<string>())` + `.VaryByValue(...)`) so `sbgr` and `SBGR` share a cache entry.
   - If the endpoint returns IDs resolved later via `IMemoryCache`, ensure the `IMemoryCache` sliding/absolute TTL is strictly longer than the endpoint's `OutputCache` TTL.

5. **Write tests using `backend-testing-playbook`**
   - Add validator tests in `apps/backend/Tests/Validation/`.
   - Add mapper and client tests in `apps/backend/Tests/Integrations/Aisweb/`.
   - Add endpoint integration tests in `apps/backend/Tests/Endpoints/ApiEndpointsTests.cs` covering happy path (`Results` + `Cache-Control`), `OutputCache` deduplication, validation `400`, upstream errors, and no secret leakage.

6. **Verify**
   - In `apps/backend/`: run `dotnet test chart-br.slnx --no-restore` and `dotnet build --no-restore chart-br.slnx`.
   - At repo root: run `git diff --check`.
   - If the frontend consumes the new/updated endpoint, follow `.agents/skills/wire-api-endpoint/SKILL.md`.
