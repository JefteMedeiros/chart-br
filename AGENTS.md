# Repository Guidelines

## Project Structure & Module Organization

This is a .NET 10 ASP.NET Core minimal API for AISWEB navigation charts and weather reports.

- `Program.cs`: dependency injection, middleware, and `/charts` and `/metar` endpoints.
- `Integrations/Aisweb/`: HTTP client, configuration, chart types, and dedicated XML parsers. `Errors/` contains response-specific error messages.
- `Dtos/`: shared response and data contracts. Use `StandardResponseDto<T>` with `ResponseErrorCode.Unknown` as the default code.
- `Validation/`: request parameter validation.
- `Api/`: shared API error messages.
- `Properties/launchSettings.json`: local launch profiles. `Dockerfile` defines the container build.

There is no dedicated test project or frontend asset directory.

## Build, Test, and Development Commands

Use the .NET 10 SDK. Prefix shell commands with `rtk`; use `rtk proxy` for direct command execution.

- `rtk proxy dotnet restore`: restore NuGet dependencies.
- `rtk proxy dotnet build --no-restore`: compile after restoring.
- `rtk proxy dotnet run --launch-profile https`: run locally at `https://localhost:7113`.
- `rtk proxy dotnet watch run --launch-profile https`: restart automatically during development.
- `rtk proxy git diff --check`: check patch whitespace.

OpenAPI and Scalar are enabled in Development.

## Coding Style & Naming Conventions

Use four-space indentation, file-scoped namespaces, PascalCase types and properties, camelCase parameters, and `Async` suffixes for asynchronous methods. Match namespaces to folders beneath `chart_br`. Nullable reference types are enabled.

Keep DTOs in `Dtos/` and provider details in `Integrations/Aisweb/`. Prefer straightforward code over extra service layers or generic parser wrappers. Pass cancellation tokens through HTTP calls and preserve caller cancellation. No repository-specific formatter or lint configuration is present.

## Testing Guidelines

No test framework, coverage threshold, or automated test suite is configured. Build changes and verify affected endpoints. Parser checks should cover representative XML, malformed responses, missing fields, and optional TAF data. Mock HTTP responses rather than requiring live credentials. If adding tests, use descriptive names such as `ParseResponse_MissingMetar_ReturnsInvalidResponse` and document their run command.

## Commit & Pull Request Guidelines

Use single-line Conventional Commits: `feat:`, `fix:`, or `refactor:`. Separate refactors from endpoint features. Do not add co-author trailers.

PRs should describe behavior changes, affected response contracts, and verification performed. Link relevant issues when available.

## Security & Configuration

Configuration binds to `AiswebOptions`, despite the class name `AiswebClientConfig`. Supply credentials through .NET user secrets or environment variables such as `AiswebOptions__ApiKey` and `AiswebOptions__ApiPass`. Never commit credentials or log authenticated request URLs. A `.env` file is not automatically loaded by this application.
