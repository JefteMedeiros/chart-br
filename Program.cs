using chart_br.Integrations;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddOptions<AiswebOptions>()
    .Bind(builder.Configuration.GetSection(key: nameof(AiswebOptions)))
    .ValidateDataAnnotations()
    .ValidateOnStart();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

HttpClient client = new HttpClient();

app.MapGet("/charts", async (string icaoCode) =>
{
    var chart = "";

    HttpResponseMessage response = await client.GetAsync(
        "https://aisweb.decea.gov.br/api/?apiKey=1987630561&apiPass=fe852d37-1df7-11ef-8b18-0050569ac2e1&area=cartas&icaoCode=" + icaoCode);

    if (response.IsSuccessStatusCode)
    {
        chart = await response.Content.ReadAsStringAsync();

    }

    return Results.Ok(new { content = chart });
});

app.Run();

