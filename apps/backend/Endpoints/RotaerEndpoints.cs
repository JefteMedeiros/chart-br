using chart_br.Api;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb;
using chart_br.Validation;

namespace chart_br.Endpoints;

public static class RotaerEndpoints
{
    public static IEndpointRouteBuilder MapRotaerEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/rotaer", async (
            string? icaoCode,
            AiswebClient aiswebClient,
            HttpResponse response,
            CancellationToken cancellationToken) =>
        {
            icaoCode = IcaoValidator.Normalize(icaoCode);

            if (IcaoValidator.Validate(icaoCode) is { } error)
                return ApiErrorResponses.Create(StatusCodes.Status400BadRequest, error, ResponseErrorCode.Validation);

            var data = await aiswebClient.GetRotaerAsync(icaoCode!, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            response.Headers.CacheControl = "no-store";
            return Results.Ok(new StandardResponseDto<RotaerDto>
            {
                Success = true,
                Data = data,
                Results = 1
            });
        }).WithTags("Rotaer").CacheOutput(CachePolicies.Rotaer);

        return app;
    }
}
