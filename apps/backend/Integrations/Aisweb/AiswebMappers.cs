using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

internal static class AiswebMappers
{
    private const string InvalidChartsMessage = "Resposta do AISWEB não contém cartas de navegação válidas.";
    private const string InvalidMetarMessage = "Resposta do AISWEB não contém dados METAR válidos.";
    private const string InvalidRotaerMessage = "Resposta do AISWEB não contém dados ROTAER válidos.";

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

        var metar = StripBulletinTerminator(weather.ReadRequired("metar", InvalidMetarMessage));
        if (string.IsNullOrWhiteSpace(metar))
            throw new AiswebException(AiswebFailureKind.InvalidResponse, InvalidMetarMessage);

        var rawTaf = weather.ReadOptional("taf");
        var taf = rawTaf is null ? null : StripBulletinTerminator(rawTaf);

        return new MetarDto
        {
            Loc = weather.ReadRequired("loc", InvalidMetarMessage),
            Metar = metar,
            Taf = string.IsNullOrWhiteSpace(taf) ? null : taf
        };
    }

    private static string StripBulletinTerminator(string bulletin) =>
        bulletin.TrimEnd().TrimEnd('=').TrimEnd();

    public static RotaerDto MapRotaer(XElement root)
    {
        return new RotaerDto
        {
            IcaoCode = root.ReadOptional("AeroCode")?.ToUpperInvariant(),
            Name = root.ReadRequired("name", InvalidRotaerMessage),
            City = root.ReadOptional("city"),
            State = root.ReadOptional("uf"),
            ElevationFt = root.ReadOptionalInt("altFt"),
            ElevationM = root.ReadOptionalInt("altM"),
            UtcOffset = root.ReadOptional("utc"),
            OperationType = root.ReadOptional("typeOpr"),
            Category = root.ReadOptional("cat"),
            Runways = MapRunways(root),
            Communications = MapCommunications(root)
        };
    }

    private static List<RotaerRunwayDto> MapRunways(XElement root)
    {
        var runways = new List<RotaerRunwayDto>();

        foreach (var runway in root.Element("runways")?.Elements("runway") ?? [])
        {
            var ident = runway.ReadOptional("ident");
            if (ident is null)
                continue;

            runways.Add(new RotaerRunwayDto
            {
                Ident = ident,
                LengthM = runway.ReadOptionalInt("length"),
                WidthM = runway.ReadOptionalInt("width"),
                Surface = runway.ReadOptional("surface"),
                Strength = runway.ReadOptional("surface_c")
            });
        }

        return runways;
    }

    private static List<RotaerCommunicationDto> MapCommunications(XElement root)
    {
        var communications = new List<RotaerCommunicationDto>();
        var comServices = (root.Element("services")?.Elements("service") ?? [])
            .Where(service => string.Equals(
                service.ReadOptionalAttribute("type"),
                "COM",
                StringComparison.OrdinalIgnoreCase));

        foreach (var service in comServices)
        {
            var type = service.ReadOptional("type");
            var frequencies = service.Element("freqs")?
                .Elements("freq")
                .Select(freq => freq.ReadOptionalValue())
                .Where(freq => freq is not null)
                .Select(freq => freq!)
                .ToList() ?? [];

            if (type is null || frequencies.Count == 0)
                continue;

            communications.Add(new RotaerCommunicationDto
            {
                Type = type,
                Callsign = service.ReadOptional("callsign"),
                Frequencies = frequencies
            });
        }

        return communications;
    }
}
