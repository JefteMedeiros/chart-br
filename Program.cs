using System.Threading.RateLimiting;
using chart_br.Integrations;
using chart_br.Utils;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddOptions<AiswebOptions>()
    .Bind(builder.Configuration.GetSection(key: nameof(AiswebOptions)))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddHttpClient<AiswebClient>();

builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromSeconds(5)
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

app.UseRateLimiter();

app.MapGet("/charts", 
    async (string icaoCode, string especie, string? tipo, AiswebClient aiswebClient, HttpRequest request) =>
{
    if (!ChartTypes.TryGetAllowedTypes(especie, out var allowedTypes))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["especie"] = ["Species must be IFR, VFR, or ROTA."]
        });

    if (tipo != null && !allowedTypes.Contains(tipo))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["tipo"] = [$"Allowed types for {especie.ToUpperInvariant()}: {string.Join(", ", allowedTypes)}."]
        });

    var chartResponse = await aiswebClient.GetChartsAsync(icaoCode, especie, tipo);

    if (!chartResponse.Success)
    {
        return Results.InternalServerError(chartResponse);
    }
    
    return Results.Ok(chartResponse);
});

app.Run();
