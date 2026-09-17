using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Utils;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebOptions> options)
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

        try
        {
            using var response = await httpClient.GetAsync(requestUrl, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                return new StandardResponseDto<ChartsByType>
                {
                    Success = false,
                    Error = ChartErrorCodes.UnknownError,
                };
            }

            var rawResponse = await response
                .Content
                .ReadAsStringAsync(cancellationToken);

            if (String.IsNullOrWhiteSpace(rawResponse))
            {
                return new StandardResponseDto<ChartsByType>
                {
                    Success = false,
                    Error = ChartErrorCodes.EmptyResponse,
                };
            }

            if (ChartErrorCodes.ChartErrors.ContainsKey(rawResponse.Trim()))
            {
                return new StandardResponseDto<ChartsByType>
                {
                    Success = false,
                    Error = rawResponse.Trim(),
                };
            }

            return new StandardResponseDto<ChartsByType>
            {
                Success = true,
                Data = ParseCharts(rawResponse),
            };
        }
        catch (HttpRequestException)
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = false,
                Error = ChartErrorCodes.CommunicationError
            };
        }
        catch (OperationCanceledException) 
            when (!cancellationToken.IsCancellationRequested)
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = false,
                Error = ChartErrorCodes.RequestTimeout
            };
        }
        catch (Exception ex) when (
            ex is System.Xml.XmlException or FormatException)
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = false,
                Error = ChartErrorCodes.BadXmlStructure,
            };
        }
    }
    private static ChartsByType ParseCharts(string xml)
    {
        var document = XDocument.Parse(xml);

        if (document.Root?.Name != "aisweb")
            throw new FormatException(ChartErrorCodes.UnexpectedResponse);

        var charts = document.Root.Element("cartas")
                     ?? throw new FormatException(ChartErrorCodes.MissingCharts);

        return charts.Elements("item")
            .Select(item => new ChartDto
            {
                Id = ReadRequired.Read(item, "id"),
                IcaoCode = ReadRequired.Read(item, "IcaoCode"),
                Type = ReadRequired.Read(item, "tipo"),
                Name = ReadRequired.Read(item, "nome"),
                DownloadUrl = ReadRequired.Read(item, "link")
                    .Replace("&amp;", "&")
            })
            .GroupBy(chart => chart.Type.ToUpperInvariant())
            .ToDictionary(group => group.Key, group => group.ToList());
    }
}
