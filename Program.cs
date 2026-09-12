using chart_br.Integrations;
using chart_br.Services;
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

builder.Services.AddScoped<IChartService, ChartService>();
builder.Services.AddHttpClient<AiswebClient>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.MapGet("/charts", async (string icaoCode, string especie, string[]? tipo, IChartService chartService) =>
{
    if (!ChartTypes.TryGetAllowedTypes(especie, out var allowedTypes))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["especie"] = ["Species must be IFR, VFR, or ROTA."]
        });

    if (tipo is { Length: > 0 } && tipo.Any(type => !allowedTypes.Contains(type)))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["tipo"] = [$"Allowed types for {especie.ToUpperInvariant()}: {string.Join(", ", allowedTypes)}."]
        });

    var charts = await chartService.GetChartsAsync(icaoCode, especie, tipo);
    var chartsByType = charts
        .GroupBy(chart => chart.Type.ToUpperInvariant())
        .ToDictionary(group => group.Key, group => group.ToList());

    return Results.Ok(chartsByType);
});

app.Run();

