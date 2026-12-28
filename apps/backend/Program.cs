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

app.MapChartEndpoints();
app.MapMetarEndpoints();
app.MapRotaerEndpoints();

app.Run();
