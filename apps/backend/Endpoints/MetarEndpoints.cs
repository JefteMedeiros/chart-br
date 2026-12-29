using chart_br.Api;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb;
using chart_br.Validation;

namespace chart_br.Endpoints;

public static class MetarEndpoints
{
    public static IEndpointRouteBuilder MapMetarEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/metar", async (
            string? icaoCode,
            AiswebClient aiswebClient,
            HttpResponse response,
            CancellationToken cancellationToken) =>
        {
            icaoCode = IcaoValidator.Normalize(icaoCode);

            if (IcaoValidator.Validate(icaoCode) is { } error)
                return ApiErrorResponses.Create(StatusCodes.Status400BadRequest, error, ResponseErrorCode.Validation);

            var data = await aiswebClient.GetMetarAsync(icaoCode!, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            response.Headers.CacheControl = "no-store";
            return Results.Ok(new StandardResponseDto<MetarDto>
            {
                Success = true,
                Data = data,
                Results = 1
            });
        }).WithTags("Metar").CacheOutput(CachePolicies.Metar);

        return app;
    }
}
