using chart_br.Dtos;
using chart_br.Api;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebClientConfig> options)
{
    public async Task<StandardResponseDto<ChartsByType>> GetChartsAsync
        (string icaoCode, string especie, string? tipo = null
            , CancellationToken cancellationToken = default)
    {
        var settings = options.Value;

        var requestUrl = QueryHelpers.AddQueryString(settings.BaseUrl,
            new Dictionary<string, string?>
            {
                ["apiKey"] = settings.ApiKey,
                ["apiPass"] = settings.ApiPass,
                ["area"] = EndpointArea.Cartas,
                ["icaoCode"] = icaoCode,
                ["especie"] = especie.ToUpperInvariant(),
            });

        if (tipo is not null)
            requestUrl = QueryHelpers.AddQueryString(requestUrl, "tipo", tipo.ToUpperInvariant());

        return await GetResponseAsync(requestUrl, ChartXmlParser.ParseResponse, cancellationToken);
    }

    public async Task<StandardResponseDto<string>> GetMetarAsync(
        string icaoCode, CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(icaoCode);

        var settings = options.Value;
        var requestUrl = QueryHelpers.AddQueryString(settings.BaseUrl,
            new Dictionary<string, string?>
            {
                ["apiKey"] = settings.ApiKey,
                ["apiPass"] = settings.ApiPass,
                ["area"] = EndpointArea.Meteorologia,
                ["icaoCode"] = icaoCode,
            });

        return await GetResponseAsync(requestUrl, rawResponse => new StandardResponseDto<string>
        {
            Success = true,
            Data = rawResponse
        }, cancellationToken);
    }

    private async Task<StandardResponseDto<T>> GetResponseAsync<T>(
        string requestUrl, Func<string, StandardResponseDto<T>> parseResponse, CancellationToken cancellationToken)
    {
        try
        {
            using var response = await httpClient.GetAsync(requestUrl, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                return new StandardResponseDto<T>
                {
                    Success = false,
                    ErrorCode = ResponseErrorCode.Unknown,
                    Error = ApiErrors.UnknownError,
                };
            }

            var rawResponse = await response
                .Content
                .ReadAsStringAsync(cancellationToken);

            if (String.IsNullOrWhiteSpace(rawResponse))
            {
                return new StandardResponseDto<T>
                {
                    Success = false,
                    ErrorCode = ResponseErrorCode.EmptyResponse,
                    Error = ApiErrors.UnknownError,
                };
            }

            return parseResponse(rawResponse);
        }
        catch (HttpRequestException)
        {
            return new StandardResponseDto<T>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.Communication,
                Error = ApiErrors.UnknownError
            };
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            return new StandardResponseDto<T>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.Timeout,
                Error = ApiErrors.RequestTimeout
            };
        }
    }
}
