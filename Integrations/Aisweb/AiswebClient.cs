using chart_br.Dtos;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography;
using chart_br.Integrations.Aisweb.Errors;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebClientConfig> options,
    IDataProtectionProvider dataProtectionProvider)
{
    private readonly IDataProtector linkProtector = dataProtectionProvider.CreateProtector("Aisweb.ChartView.v1");

    public async Task<ChartsByType> GetChartsAsync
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

    public async Task<byte[]> GetChartPdfAsync(string token, CancellationToken cancellationToken = default)
    {
        string downloadUrl;
        try
        {
            downloadUrl = linkProtector.Unprotect(token);
        }
        catch (CryptographicException)
        {
            throw new AiswebException(AiswebFailureKind.InvalidChartToken);
        }

        byte[] bytes;
        try
        {
            using var response = await httpClient.GetAsync(downloadUrl, cancellationToken);
            if (!response.IsSuccessStatusCode)
                throw new AiswebException(AiswebFailureKind.PdfUpstreamFailure);

            bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
        }
        catch (HttpRequestException)
        {
            throw new AiswebException(AiswebFailureKind.PdfUpstreamFailure);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new AiswebException(AiswebFailureKind.Timeout);
        }

        cancellationToken.ThrowIfCancellationRequested();
        if (!bytes.AsSpan().StartsWith("%PDF-"u8))
            throw new AiswebException(AiswebFailureKind.InvalidPdf);

        return bytes;
    }

    public async Task<MetarDto> GetMetarAsync(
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

        return await GetResponseAsync(requestUrl, MetarXmlParser.ParseResponse, cancellationToken);
    }

    private async Task<T> GetResponseAsync<T>(
        string requestUrl, Func<string, T> parseResponse, CancellationToken cancellationToken)
    {
        string rawResponse;
        try
        {
            using var response = await httpClient.GetAsync(requestUrl, cancellationToken);
            if (!response.IsSuccessStatusCode)
                throw new AiswebException(AiswebFailureKind.HttpStatus);

            rawResponse = await response.Content.ReadAsStringAsync(cancellationToken);
        }
        catch (HttpRequestException)
        {
            throw new AiswebException(AiswebFailureKind.Communication);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new AiswebException(AiswebFailureKind.Timeout);
        }

        cancellationToken.ThrowIfCancellationRequested();
        if (string.IsNullOrWhiteSpace(rawResponse))
            throw new AiswebException(AiswebFailureKind.EmptyResponse);

        return parseResponse(rawResponse);
    }
}
