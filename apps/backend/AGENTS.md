# Repository Guidelines

## Project Structure & Module Organization

This is a .NET 10 ASP.NET Core minimal API for AISWEB navigation charts, ROTAER aerodrome info, and weather reports (METAR/TAF).

- `Program.cs`: dependency injection, CORS, forwarded headers, request timeouts, rate limiting, exception handling, OpenAPI/Scalar, and endpoint registration.
- `Endpoints/`: minimal API route handlers (`ChartEndpoints.cs` for `GET /charts` and `GET /charts/view/{id}`, `MetarEndpoints.cs` for `GET /metar`, and `RotaerEndpoints.cs` for `GET /rotaer`).
- `Integrations/Aisweb/`: HTTP client (`AiswebClient.cs`), configuration (`AiswebClientConfig.cs`), endpoint areas (`EndpointArea.cs`), allowed chart types (`ChartTypes.cs`), and XML parsing/mapping (`AiswebXml.cs`, `AiswebMappers.cs`). `Errors/` defines `AiswebException` and `AiswebFailureKind`.
- `Dtos/`: shared response and data contracts (`StandardResponseDto<T>`, `ChartDto`, `MetarDto`, `RotaerDto`). Use `StandardResponseDto<T>` with `ResponseErrorCode.Unknown` as the default code; `Results` is owned by the backend (`0` on errors, total chart items for `/charts`, `1` for single-resource endpoints).
- `Validation/`: request parameter validation (`IcaoValidator.cs`, `ChartParameters.cs`).
- `Api/`: shared API error messages (`ApiErrors.cs`), error response builder (`ApiErrorResponses.cs`), and centralized exception mapping (`GlobalExceptionHandler.cs`).
- `Properties/launchSettings.json`: local launch profiles (`http` at `http://localhost:5118`; `https` at `https://localhost:7113;http://localhost:5118`). `Dockerfile`, `docker-compose.yml`, and `DEPLOYMENT.md` define the container build and deployment setup.

There is no dedicated test project.

## Build, Test, and Development Commands

Use the .NET 10 SDK.

- `dotnet restore`: restore NuGet dependencies.
- `dotnet build --no-restore`: compile after restoring.
- `dotnet run --launch-profile https`: run locally at `https://localhost:7113`.
- `dotnet watch run --launch-profile https`: restart automatically during development.
- `git diff --check`: check patch whitespace.

OpenAPI and Scalar are enabled in Development.

## Coding Style & Naming Conventions

Use four-space indentation, file-scoped namespaces, PascalCase types and properties, camelCase parameters, and `Async` suffixes for asynchronous methods. Match namespaces to folders beneath `chart_br`. Nullable reference types are enabled.

Keep endpoint handlers in `Endpoints/`, DTOs in `Dtos/`, and provider details in `Integrations/Aisweb/`. Prefer straightforward code over extra service layers or generic parser wrappers. Pass cancellation tokens through HTTP calls and preserve caller cancellation. No repository-specific formatter or lint configuration is present.

## Testing Guidelines

No test framework, coverage threshold, or automated test suite is configured. Build changes and verify affected endpoints. Mapper/XML checks should cover representative XML, malformed responses, missing fields, and optional TAF/ROTAER data. Mock HTTP responses rather than requiring live credentials. If adding tests, use descriptive names such as `MapMetar_MissingMetar_ReturnsInvalidResponse` and document their run command.

## Commit & Pull Request Guidelines

Use single-line Conventional Commits with optional scope (`feat(backend):`, `fix(backend):`, `refactor:`, `chore:`, `docs:`). Separate refactors and documentation updates from endpoint features. Do not add co-author trailers.

PRs should describe behavior changes, affected response contracts, and verification performed. Link relevant issues when available.

## Security & Configuration

Configuration binds to `AiswebOptions`, despite the class name `AiswebClientConfig`. Supply credentials through .NET user secrets or environment variables such as `AiswebOptions__ApiKey` and `AiswebOptions__ApiPass`. CORS origins (`Cors:AllowedOrigins`) and trusted reverse proxies (`ForwardedHeaders:KnownProxies`) are also configured via settings/environment variables. Never commit credentials or log authenticated request URLs (`GlobalExceptionHandler` intentionally omits unexpected exception messages for this reason). A `.env` file is not automatically loaded by this application.
