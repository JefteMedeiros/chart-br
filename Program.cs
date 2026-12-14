using System.Net;
using System.Threading.RateLimiting;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb;
using chart_br.Api;
using chart_br.Validation;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddDataProtection();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;

    // Keep the framework's loopback trust defaults. Docker deployments must add
    // the proxy address as seen by the container (usually its bridge gateway).
    foreach (var address in builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
    {
        if (!IPAddress.TryParse(address, out var proxy))
            throw new InvalidOperationException("ForwardedHeaders:KnownProxies must contain valid IP addresses.");

        options.KnownProxies.Add(proxy);
        if (proxy.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
            options.KnownProxies.Add(proxy.MapToIPv6());
    }
});

var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy
        .WithOrigins(corsOrigins)
        .WithMethods(HttpMethods.Get)
        .AllowAnyHeader()));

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
            WriteTimeoutResponse = context => ApiErrorResponses.Create(
                StatusCodes.Status504GatewayTimeout, ApiErrors.RequestTimeout).ExecuteAsync(context)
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

app.UseForwardedHeaders();

app.UseCors();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseExceptionHandler(new ExceptionHandlerOptions
{
    SuppressDiagnosticsCallback = _ => true,
    ExceptionHandler = context => ApiErrorResponses.Create(
        StatusCodes.Status500InternalServerError, ApiErrors.UnknownError).ExecuteAsync(context)
});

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
        return ApiErrorResponses.Create(StatusCodes.Status400BadRequest, string.Join(" ", errors));

    var chartUrlPrefix = $"{request.Scheme}://{request.Host}{request.PathBase}/charts/view/";
    var data = await aiswebClient.GetChartsAsync(icaoCode!, especie!, chartUrlPrefix, tipo, cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();
    return Results.Ok(new StandardResponseDto<IReadOnlyDictionary<string, List<ChartDto>>> { Success = true, Data = data });
}).WithRequestTimeout("Charts");

app.MapGet("/charts/view/{token}",
    async (string token, AiswebClient aiswebClient, HttpResponse response, CancellationToken cancellationToken) =>
{
    var bytes = await aiswebClient.GetChartPdfAsync(token, cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();
    response.Headers.ContentDisposition = "inline";
    response.Headers.XContentTypeOptions = "nosniff";
    return Results.File(bytes, "application/pdf", enableRangeProcessing: true);
}).WithRequestTimeout("Charts");

app.MapGet("/metar",
    async (string? icaoCode, AiswebClient aiswebClient, CancellationToken cancellationToken) =>
{
    icaoCode = icaoCode?.Trim().ToUpperInvariant();

    var errors = MetarParameters.Validate(icaoCode);

    if (errors.Count > 0)
        return ApiErrorResponses.Create(StatusCodes.Status400BadRequest, string.Join(" ", errors));

    var data = await aiswebClient.GetMetarAsync(icaoCode!, cancellationToken);
    cancellationToken.ThrowIfCancellationRequested();
    return Results.Ok(new StandardResponseDto<MetarDto> { Success = true, Data = data });
}).WithRequestTimeout("Metar");

app.Run();
