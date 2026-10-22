using System.Threading.RateLimiting;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb;
using chart_br.Api;
using chart_br.Validation;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddDataProtection();

builder.Services.AddOptions<AiswebClientConfig>()
    .Bind(builder.Configuration.GetSection(key: "AiswebOptions"))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddHttpClient<AiswebClient>((services, client) =>
{
    var options = services.GetRequiredService<IOptions<AiswebClientConfig>>().Value;
    client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
}).RemoveAllLoggers();

builder.Services.AddRequestTimeouts(options =>
{
    foreach (var policyName in new[] { "Charts", "Metar" })
        options.AddPolicy(policyName, new RequestTimeoutPolicy
        {
            Timeout = TimeSpan.FromSeconds(30),
            TimeoutStatusCode = StatusCodes.Status504GatewayTimeout,
            WriteTimeoutResponse = context => context.Response.WriteAsJsonAsync(
                new StandardResponseDto<object>
                {
                    Success = false,
                    Error = ApiErrors.RequestTimeout
                })
        });
});

builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromSeconds(1)
            }));
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseRequestTimeouts();

app.UseRateLimiter();

app.MapGet("/charts",
    async (string? icaoCode, string? especie, string? tipo, AiswebClient aiswebClient,
        HttpRequest request, CancellationToken cancellationToken) =>
{
    icaoCode = icaoCode?.Trim().ToUpperInvariant();
    especie = especie?.Trim().ToUpperInvariant();
    tipo = tipo?.Trim().ToUpperInvariant();

    var errors = ChartParameters.Validate(icaoCode, especie, tipo);

    if (errors.Count > 0)
        return Results.BadRequest(new StandardResponseDto<object>
        {
            Success = false,
            Error = string.Join(" ", errors)
        });

    try
    {
        var chartUrlPrefix = $"{request.Scheme}://{request.Host}{request.PathBase}/charts/view/";
        var chartResponse = await aiswebClient.GetChartsAsync(
            icaoCode!, especie!, chartUrlPrefix, tipo, cancellationToken);
        cancellationToken.ThrowIfCancellationRequested();

        if (!chartResponse.Success)
            return Results.Json(chartResponse, statusCode:
                chartResponse.ErrorCode == ResponseErrorCode.Timeout
                    ? StatusCodes.Status504GatewayTimeout
                    : StatusCodes.Status500InternalServerError);

        return Results.Ok(chartResponse);
    }
    catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
    {
        // Let the timeout middleware handle expiration and preserve caller cancellation.
        throw;
    }
    catch (Exception exception)
    {
        app.Logger.LogError(exception, "Unexpected error retrieving charts.");
        return Results.InternalServerError(new StandardResponseDto<object>
        {
            Success = false,
            Error = ApiErrors.UnknownError
        });
    }
}).WithRequestTimeout("Charts");

app.MapGet("/charts/view/{token}",
    async (string token, AiswebClient aiswebClient, HttpResponse response, CancellationToken cancellationToken) =>
{
    var chartResponse = await aiswebClient.GetChartPdfAsync(token, cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();

    if (!chartResponse.Success)
        return Results.Json(chartResponse, statusCode: chartResponse.ErrorCode switch
        {
            ResponseErrorCode.InvalidResponse => StatusCodes.Status400BadRequest,
            ResponseErrorCode.Timeout => StatusCodes.Status504GatewayTimeout,
            _ => StatusCodes.Status502BadGateway
        });

    response.Headers.ContentDisposition = "inline";
    response.Headers.XContentTypeOptions = "nosniff";
    return Results.File(chartResponse.Data!, "application/pdf", enableRangeProcessing: true);
}).WithRequestTimeout("Charts");

app.MapGet("/metar",
    async (string? icaoCode, AiswebClient aiswebClient, CancellationToken cancellationToken) =>
{
    icaoCode = icaoCode?.Trim().ToUpperInvariant();

    var errors = MetarParameters.Validate(icaoCode);

    if (errors.Count > 0)
        return Results.BadRequest(new StandardResponseDto<object>
        {
            Success = false,
            Error = string.Join(" ", errors)
        });

    try
    {
        var metarResponse = await aiswebClient.GetMetarAsync(icaoCode!, cancellationToken);
        cancellationToken.ThrowIfCancellationRequested();

        if (!metarResponse.Success)
            return Results.Json(metarResponse, statusCode:
                metarResponse.ErrorCode == ResponseErrorCode.Timeout
                    ? StatusCodes.Status504GatewayTimeout
                    : StatusCodes.Status500InternalServerError);

        return Results.Ok(metarResponse);
    }
    catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
    {
        // Let the timeout middleware handle expiration and preserve caller cancellation.
        throw;
    }
    catch (Exception exception)
    {
        app.Logger.LogError(exception, "Unexpected error retrieving METAR.");
        return Results.InternalServerError(new StandardResponseDto<object>
        {
            Success = false,
            Error = ApiErrors.UnknownError
        });
    }
}).WithRequestTimeout("Metar");

app.Run();
