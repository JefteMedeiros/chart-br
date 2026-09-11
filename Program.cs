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

app.MapGet("/charts", async (string icaoCode, IChartService chartService) =>
{
    var charts = await chartService.GetChartsAsync(icaoCode);
    return Results.Ok(charts);
});

app.Run();

