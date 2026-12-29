using chart_br.Api;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb;
using chart_br.Validation;

namespace chart_br.Endpoints;

public static class ChartEndpoints
{
    public static IEndpointRouteBuilder MapChartEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/charts").WithTags("Charts");

        group.MapGet("", async (
            string? icaoCode,
            string? especie,
            string? tipo,
            AiswebClient aiswebClient,
            HttpRequest request,
            HttpResponse response,
            CancellationToken cancellationToken) =>
        {
            icaoCode = IcaoValidator.Normalize(icaoCode);
            especie = especie?.Trim().ToUpperInvariant();
            tipo = tipo?.Trim().ToUpperInvariant();

            var errors = ChartParameters.Validate(icaoCode, especie, tipo);
            if (errors.Count > 0)
            {
                return ApiErrorResponses.Create(
                    StatusCodes.Status400BadRequest,
                    string.Join(" ", errors),
                    ResponseErrorCode.Validation);
            }

            var chartUrlPrefix = $"{request.Scheme}://{request.Host}{request.PathBase}/charts/view/";
            var data = await aiswebClient.GetChartsAsync(icaoCode!, especie!, chartUrlPrefix, tipo, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            response.Headers.CacheControl = "no-store";
            return Results.Ok(new StandardResponseDto<IReadOnlyDictionary<string, List<ChartDto>>>
            {
                Success = true,
                Data = data,
                Results = data.Values.Sum(charts => charts.Count)
            });
        }).CacheOutput(CachePolicies.Charts);

        group.MapGet("/view/{id}", async (
            string id,
            AiswebClient aiswebClient,
            HttpResponse response,
            CancellationToken cancellationToken) =>
        {
            var bytes = await aiswebClient.GetChartPdfAsync(id, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            response.Headers.ContentDisposition = "inline";
            response.Headers.XContentTypeOptions = "nosniff";
            response.Headers.CacheControl = "public, max-age=7200";
            return Results.File(bytes, "application/pdf", enableRangeProcessing: false);
        }).CacheOutput(CachePolicies.ChartPdf);

        return app;
    }
}
