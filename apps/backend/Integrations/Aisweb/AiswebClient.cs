using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebClientConfig> options, IMemoryCache cache)
{
    private const string InvalidSpeciesResponse = "Parâmetro 'especie' vazio ou incorreto";
    private const string ChartCacheKeyPrefix = "aisweb:chart:";

    public async Task<ChartsByType> GetChartsAsync(
        string icaoCode, string especie, string chartUrlPrefix, string? tipo = null,
        CancellationToken cancellationToken = default)
    {
        var extraParams = new Dictionary<string, string?>
        {
            ["especie"] = especie.ToUpperInvariant()
        };

        if (tipo is not null)
            extraParams["tipo"] = tipo.ToUpperInvariant();

        var requestUrl = BuildRequestUrl(EndpointArea.Cartas, icaoCode, extraParams);

        return await GetXmlAsync(
            requestUrl,
            "Resposta do AISWEB não contém cartas de navegação válidas.",
            root => AiswebMappers.MapCharts(root, (id, downloadUrl) =>
                RegisterChartUrl(id, downloadUrl, chartUrlPrefix)),
            cancellationToken,
            validateRawResponse: raw =>
            {
                if (raw.Trim() == InvalidSpeciesResponse)
                    throw new AiswebException(AiswebFailureKind.UpstreamError, InvalidSpeciesResponse);
            });
    }

    public async Task<byte[]> GetChartPdfAsync(string id, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(id)
            || !cache.TryGetValue(ChartCacheKeyPrefix + id, out string? downloadUrl)
            || string.IsNullOrWhiteSpace(downloadUrl))
        {
            throw new AiswebException(AiswebFailureKind.NotFound,
                "Carta não encontrada ou expirada. Faça uma nova busca.");
        }

        byte[] bytes;
        try
        {
            using var response = await httpClient.GetAsync(downloadUrl, cancellationToken);
            if (!response.IsSuccessStatusCode)
                throw new AiswebException(AiswebFailureKind.UpstreamError,
                    "Não foi possível baixar o PDF da carta no AISWEB.");

            bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
        }
        catch (HttpRequestException)
        {
            throw new AiswebException(AiswebFailureKind.Communication,
                "Não foi possível baixar o PDF da carta no AISWEB.");
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new AiswebException(AiswebFailureKind.Timeout);
        }

        cancellationToken.ThrowIfCancellationRequested();
        if (!bytes.AsSpan().StartsWith("%PDF-"u8))
            throw new AiswebException(AiswebFailureKind.InvalidResponse,
                "Resposta do AISWEB não contém um PDF válido.");

        return bytes;
    }

    public async Task<MetarDto> GetMetarAsync(
        string icaoCode, CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(icaoCode);

        var requestUrl = BuildRequestUrl(EndpointArea.Meteorologia, icaoCode);
        return await GetXmlAsync(
            requestUrl,
            "Resposta do AISWEB não contém dados METAR válidos.",
            AiswebMappers.MapMetar,
            cancellationToken);
    }

    public async Task<RotaerDto> GetRotaerAsync(
        string icaoCode, CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(icaoCode);

        var requestUrl = BuildRequestUrl(EndpointArea.Rotaer, icaoCode);
        return await GetXmlAsync(
            requestUrl,
            "Resposta do AISWEB não contém dados ROTAER válidos.",
            AiswebMappers.MapRotaer,
            cancellationToken);
    }

    private string BuildRequestUrl(string area, string icaoCode, Dictionary<string, string?>? extraParams = null)
    {
        var settings = options.Value;
        var query = new Dictionary<string, string?>
        {
            ["apiKey"] = settings.ApiKey,
            ["apiPass"] = settings.ApiPass,
            ["area"] = area,
            ["icaoCode"] = icaoCode
        };

        if (extraParams is not null)
        {
            foreach (var (key, value) in extraParams)
                query[key] = value;
        }

        return QueryHelpers.AddQueryString(settings.BaseUrl, query);
    }

    private string RegisterChartUrl(string id, string downloadUrl, string chartUrlPrefix)
    {
        downloadUrl = downloadUrl.Replace("&amp;", "&");
        if (!Uri.TryCreate(downloadUrl, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)
            || !string.IsNullOrEmpty(uri.UserInfo))
        {
            throw new AiswebException(AiswebFailureKind.InvalidResponse, "Link da carta inválido.");
        }

        cache.Set(ChartCacheKeyPrefix + id, downloadUrl, new MemoryCacheEntryOptions
        {
            Size = 1,
            SlidingExpiration = TimeSpan.FromHours(4),
            AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(8)
        });

        return chartUrlPrefix + Uri.EscapeDataString(id);
    }

    private async Task<T> GetXmlAsync<T>(
        string requestUrl,
        string invalidResponseMessage,
        Func<XElement, T> map,
        CancellationToken cancellationToken,
        Action<string>? validateRawResponse = null)
    {
        string rawResponse;
        try
        {
            using var response = await httpClient.GetAsync(requestUrl, cancellationToken);
            if (!response.IsSuccessStatusCode)
                throw new AiswebException(AiswebFailureKind.UpstreamError);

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

        validateRawResponse?.Invoke(rawResponse);

        var root = AiswebXml.ParseRoot(rawResponse, invalidResponseMessage);
        return map(root);
    }
}
