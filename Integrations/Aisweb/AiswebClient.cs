using chart_br.Dtos;
using chart_br.Api;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebClientConfig> options,
    IDataProtectionProvider dataProtectionProvider)
{
    private readonly IDataProtector linkProtector = dataProtectionProvider.CreateProtector("Aisweb.ChartView.v1");

    public async Task<StandardResponseDto<ChartsByType>> GetChartsAsync
        (string icaoCode, string especie, string chartUrlPrefix, string? tipo = null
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

        return await GetResponseAsync(requestUrl,
            response => ChartXmlParser.ParseResponse(response, linkProtector, chartUrlPrefix), cancellationToken);
    }

    public async Task<StandardResponseDto<byte[]>> GetChartPdfAsync(
        string token, CancellationToken cancellationToken = default)
    {
        string downloadUrl;
        try
        {
            downloadUrl = linkProtector.Unprotect(token);
        }
        catch (CryptographicException)
        {
            return new StandardResponseDto<byte[]>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.InvalidResponse,
                Error = Errors.ChartErrors.InvalidDownloadUrl
            };
        }

        try
        {
            using var response = await httpClient.GetAsync(downloadUrl, cancellationToken);
            response.EnsureSuccessStatusCode();
            var bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);

            if (!bytes.AsSpan().StartsWith("%PDF-"u8))
                return new StandardResponseDto<byte[]>
                {
                    Success = false,
                    ErrorCode = ResponseErrorCode.UpstreamError,
                    Error = Errors.ChartErrors.InvalidPdf
                };

            return new StandardResponseDto<byte[]> { Success = true, Data = bytes };
        }
        catch (HttpRequestException)
        {
            return new StandardResponseDto<byte[]> { Success = false, Error = ApiErrors.UnknownError };
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return new StandardResponseDto<byte[]>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.Timeout,
                Error = ApiErrors.RequestTimeout
            };
        }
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
