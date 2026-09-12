using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Utils;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;

namespace chart_br.Integrations;

public class AiswebClient(HttpClient httpClient, IOptions<AiswebOptions> options)
{
    public async Task<List<ChartDto>> GetChartsAsync(string icaoCode, string especie, string? tipo = null)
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
                ["tipo"] = tipo?.ToUpperInvariant()
            });

        using var response = await httpClient.GetAsync(requestUrl);

        if (response.IsSuccessStatusCode)
        {
            var xml = await response.Content.ReadAsStringAsync();
            return ParseCharts(xml);
        }

        return [];
    }

    private static List<ChartDto> ParseCharts(string xml)
    {
        var document = XDocument.Parse(xml);

        if (document.Root?.Name != "aisweb")
            throw new FormatException("Resposta inesperada do AISWEB.");

        var charts = document.Root.Element("cartas")
                     ?? throw new FormatException("Resposta do AISWEB não contém as cartas de navegação.");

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
            .ToList();
    }
}
