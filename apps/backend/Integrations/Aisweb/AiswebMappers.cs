using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

internal static class AiswebMappers
{
    private const string InvalidChartsMessage = "Resposta do AISWEB não contém cartas de navegação válidas.";
    private const string InvalidMetarMessage = "Resposta do AISWEB não contém dados METAR válidos.";

    public static ChartsByType MapCharts(XElement root, Func<string, string, string> registerChartUrl)
    {
        var charts = root.Element("cartas")
            ?? throw new AiswebException(AiswebFailureKind.InvalidResponse, InvalidChartsMessage);

        return charts.Elements("item")
            .Select(item =>
            {
                var id = item.ReadRequired("id", InvalidChartsMessage);
                var downloadUrl = item.ReadRequired("link", InvalidChartsMessage);

                return new ChartDto
                {
                    Id = id,
                    IcaoCode = item.ReadRequired("IcaoCode", InvalidChartsMessage),
                    Type = item.ReadRequired("tipo", InvalidChartsMessage),
                    Name = item.ReadRequired("nome", InvalidChartsMessage),
                    DownloadUrl = registerChartUrl(id, downloadUrl)
                };
            })
            .GroupBy(chart => chart.Type.ToUpperInvariant())
            .ToDictionary(group => group.Key, group => group.ToList());
    }

    public static MetarDto MapMetar(XElement root)
    {
        var weather = root.Element("met")
            ?? throw new AiswebException(AiswebFailureKind.InvalidResponse, InvalidMetarMessage);

        return new MetarDto
        {
            Loc = weather.ReadRequired("loc", InvalidMetarMessage),
            Metar = weather.ReadRequired("metar", InvalidMetarMessage),
            Taf = weather.ReadOptional("taf")
        };
    }
}
