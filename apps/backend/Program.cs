using System.Net;
using System.Threading.RateLimiting;
using chart_br.Api;
using chart_br.Dtos;
using chart_br.Endpoints;
using chart_br.Integrations.Aisweb;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddMemoryCache(options => options.SizeLimit = 10_000);
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;

    if (builder.Configuration.GetValue<bool>("ForwardedHeaders:TrustAllProxies"))
    {
        // Managed PaaS edges (e.g. Railway) terminate TLS on dynamic proxy IPs.
        // Clearing KnownProxies/KnownIPNetworks trusts the immediate proxy hop
        // while ForwardLimit = 1 prevents trusting older spoofed hops.
        options.KnownProxies.Clear();
        options.KnownIPNetworks.Clear();
        return;
    }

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
        .AllowAnyHeader()
        .SetPreflightMaxAge(TimeSpan.FromHours(1))));

builder.Services.AddOutputCache(options =>
{
    options.SizeLimit = 200 * 1024 * 1024;
    options.MaximumBodySize = 15 * 1024 * 1024;

    options.AddPolicy(CachePolicies.Charts, policy => policy
        .Expire(TimeSpan.FromHours(2))
        .SetLocking(false)
        .SetVaryByQuery(Array.Empty<string>())
        .VaryByValue(context =>
        {
            var query = context.Request.Query;
            var icao = query["icaoCode"].ToString().Trim().ToUpperInvariant();
            var especie = query["especie"].ToString().Trim().ToUpperInvariant();
            var tipo = query["tipo"].ToString().Trim().ToUpperInvariant();
            var prefix = $"{context.Request.Scheme}://{context.Request.Host}{context.Request.PathBase}";
            return new KeyValuePair<string, string>("charts", $"{prefix}|{icao}|{especie}|{tipo}");
        }));

    options.AddPolicy(CachePolicies.ChartPdf, policy => policy
        .Expire(TimeSpan.FromHours(2))
        .SetLocking(false)
        .SetVaryByQuery(Array.Empty<string>())
        .SetVaryByRouteValue("id"));

    options.AddPolicy(CachePolicies.Rotaer, policy => policy
        .Expire(TimeSpan.FromHours(12))
        .SetLocking(false)
        .SetVaryByQuery(Array.Empty<string>())
        .VaryByValue(context => new KeyValuePair<string, string>(
            "icao",
            context.Request.Query["icaoCode"].ToString().Trim().ToUpperInvariant())));

    options.AddPolicy(CachePolicies.Metar, policy => policy
        .Expire(TimeSpan.FromMinutes(2))
        .SetLocking(false)
        .SetVaryByQuery(Array.Empty<string>())
        .VaryByValue(context => new KeyValuePair<string, string>(
            "icao",
            context.Request.Query["icaoCode"].ToString().Trim().ToUpperInvariant())));
});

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
    options.DefaultPolicy = new RequestTimeoutPolicy
    {
        Timeout = TimeSpan.FromSeconds(30),
        TimeoutStatusCode = StatusCodes.Status504GatewayTimeout,
        WriteTimeoutResponse = context => ApiErrorResponses.Create(
            StatusCodes.Status504GatewayTimeout,
            ApiErrors.RequestTimeout,
            ResponseErrorCode.Timeout).ExecuteAsync(context)
    };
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
app.UseOutputCache();

app.MapGet("/health", (HttpResponse response) =>
{
    response.Headers.CacheControl = "no-store";
    return Results.Ok(new { status = "ok" });
}).DisableRateLimiting().ExcludeFromDescription();

app.MapChartEndpoints();
app.MapMetarEndpoints();
app.MapRotaerEndpoints();

app.Run();

public partial class Program;
