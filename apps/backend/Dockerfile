FROM mcr.microsoft.com/dotnet/sdk:10.0 AS base
WORKDIR /app

FROM base AS dev
COPY chart-br.csproj ./
RUN dotnet restore chart-br.csproj
COPY . ./
ENTRYPOINT ["dotnet", "watch", "--non-interactive", "--project", "chart-br.csproj", "run", "--no-launch-profile"]

FROM base AS build
COPY chart-br.csproj ./
RUN dotnet restore chart-br.csproj
COPY . ./
RUN dotnet publish chart-br.csproj -c Release --no-restore -o /app/out

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/out .
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "ASPNETCORE_HTTP_PORTS=${PORT:-${ASPNETCORE_HTTP_PORTS:-8080}} exec dotnet chart-br.dll"]
