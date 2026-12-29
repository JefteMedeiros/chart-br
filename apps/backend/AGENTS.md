# Backend API Guidelines

## Project Structure & Module Organization

This is the .NET 10 ASP.NET Core minimal API for AISWEB navigation charts, ROTAER aerodrome info, and weather reports (METAR/TAF).

- `chart-br.slnx`: solution containing the API project (`chart-br.csproj`) and the xUnit test project (`Tests/chart-br.Tests.csproj`).
- `Program.cs`: dependency injection, CORS (with preflight max-age), forwarded headers, request timeouts, rate limiting, `OutputCache` policies (200 MB limit, 15 MB max body size), exception handling, OpenAPI/Scalar, and endpoint registration (`public partial class Program;` for `WebApplicationFactory<Program>`).
- `Endpoints/`: minimal API route handlers (`ChartEndpoints.cs` for `GET /charts` and `GET /charts/view/{id}`, `MetarEndpoints.cs` for `GET /metar`, and `RotaerEndpoints.cs` for `GET /rotaer`).
- `Integrations/Aisweb/`: HTTP client (`AiswebClient.cs`), configuration (`AiswebClientConfig.cs`), endpoint areas (`EndpointArea.cs`), allowed chart types (`ChartTypes.cs`), and XML parsing/mapping (`AiswebXml.cs`, `AiswebMappers.cs`). `Errors/` defines `AiswebException` and `AiswebFailureKind`.
- `Dtos/`: shared response and data contracts (`StandardResponseDto<T>`, `ChartDto`, `MetarDto`, `RotaerDto`). Use `StandardResponseDto<T>` with `ResponseErrorCode.Unknown` as the default code; `Results` is owned by the backend (`0` on errors, total chart items for `/charts`, `1` for single-resource endpoints).
- `Validation/`: request parameter validation (`IcaoValidator.cs`, `ChartParameters.cs`) with user-facing error copy in Brazilian Portuguese (`pt-BR`).
- `Api/`: shared API error messages (`ApiErrors.cs`), error response builder (`ApiErrorResponses.cs`), cache policy names (`CachePolicies.cs`), and centralized exception mapping (`GlobalExceptionHandler.cs`).
- `Tests/`: xUnit unit and endpoint integration tests (`Validation/`, `Integrations/Aisweb/`, `Endpoints/`, `Helpers/`). Excluded from `chart-br.csproj` compilation and Docker image builds (`.dockerignore`).
- `Properties/launchSettings.json`: local launch profiles (`http` at `http://localhost:5118`; `https` at `https://localhost:7113;http://localhost:5118`). `Dockerfile`, `docker-compose.yml`, and `DEPLOYMENT.md` define the container build and deployment setup.

## Build, Test, and Development Commands

Use the .NET 10 SDK (run from `apps/backend/`):

- `dotnet restore chart-br.slnx`: restore NuGet dependencies for API and tests.
- `dotnet test chart-br.slnx --no-restore`: run all unit and endpoint integration tests.
- `dotnet build --no-restore chart-br.slnx`: compile API and tests after restoring.
- `dotnet run --launch-profile https`: run locally at `https://localhost:7113`.
- `dotnet watch run --launch-profile https`: restart automatically during development.
- `git diff --check`: check patch whitespace at the repository root.

OpenAPI and Scalar are enabled in Development.

## Coding Style, Caching & Conventions

- Use four-space indentation, file-scoped namespaces, PascalCase types and properties, camelCase parameters, and `Async` suffixes for asynchronous methods. Match namespaces to folders beneath `chart_br` (and `chart_br.Tests` for tests). Nullable reference types are enabled.
- Keep endpoint handlers in `Endpoints/`, DTOs in `Dtos/`, validation in `Validation/`, and provider details in `Integrations/Aisweb/`. Prefer straightforward code over extra service layers or generic parser wrappers.
- **Cancellation:** Pass `CancellationToken` through all HTTP calls and preserve caller cancellation (`OperationCanceledException` when `cancellationToken.IsCancellationRequested` must not be wrapped as `AiswebFailureKind.Timeout`).
- **Caching & HTTP headers:**
  - Server-side caching uses ASP.NET Core `OutputCache` (`Api/CachePolicies.cs` + `Program.cs`) with normalized `VaryByValue` keys so case differences (`sbgr` vs `SBGR`) share cache entries.
  - Always set `.SetLocking(false)` on `OutputCache` policies so an aborted client request cannot poison concurrent callers with `TaskCanceledException` via `WorkDispatcher`.
  - JSON endpoints (`/charts`, `/rotaer`, `/metar`) set `Cache-Control: no-store` so browser HTTP cache does not conflict with TanStack Query or manual METAR refresh, while backend `OutputCache` shields AISWEB across reloads.
  - `GET /charts/view/{id}` serves PDFs with `enableRangeProcessing: false`, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, and `Cache-Control: public, max-age=7200` (matching the 2h `ChartPdf` `OutputCache`). Keep `aisweb:chart:{id}` TTL in `IMemoryCache` strictly longer than `/charts` `OutputCache` TTL (currently 4h sliding / 8h absolute vs 2h).

## Testing Standards

Tests run with xUnit (`dotnet test chart-br.slnx --no-restore`) using `StubHttpMessageHandler` and `ChartBrWebApplicationFactory` (`WebApplicationFactory<Program>`). Follow `.agents/skills/backend-testing-playbook/SKILL.md`.

- Always write unit/endpoint tests for new endpoints, mappers, validation rules, caching policies, and bug fixes.
- Use descriptive names (`MethodOrEndpoint_Scenario_ExpectedResult`) and never depend on live AISWEB credentials or external network calls.
- Required coverage for backend features:
  1. **Validation:** invalid/missing parameters return `400` with `Results = 0`, `ResponseErrorCode.Validation`, and `pt-BR` messages without hitting AISWEB.
  2. **XML parsing & mapping:** representative XML, missing/blank optional fields, malformed XML, and missing required fields.
  3. **Client resilience:** upstream errors, empty bodies, timeouts, `HttpRequestException`, invalid/unsafe URLs, and caller cancellation preservation.
  4. **Endpoint contracts & caching:** backend-owned `Results`, `Cache-Control` headers, `OutputCache` deduplication, non-caching of errors, and cancellation isolation.
  5. **Security:** unexpected exceptions never leak `ApiKey`, `ApiPass`, authenticated URLs, or raw exception messages.

## Security & Configuration

Configuration binds to `AiswebOptions`, despite the class name `AiswebClientConfig`. Supply credentials through .NET user secrets or environment variables such as `AiswebOptions__ApiKey` and `AiswebOptions__ApiPass`. CORS origins (`Cors:AllowedOrigins`) and trusted reverse proxies (`ForwardedHeaders:KnownProxies`) are also configured via settings/environment variables. Never commit credentials or log authenticated request URLs (`GlobalExceptionHandler` intentionally omits unexpected exception messages for this reason). A `.env` file is not automatically loaded by this application.

## Verification

Before finishing changes in `apps/backend`:

- Run `dotnet test chart-br.slnx --no-restore` and `dotnet build --no-restore chart-br.slnx`.
- Run `git diff --check` at the repo root to catch whitespace issues.
