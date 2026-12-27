using System.Xml;
using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;

namespace chart_br.Integrations.Aisweb;

internal static class MetarXmlParser
{
    public static MetarDto ParseResponse(string response)
    {
        XDocument document;
        try
        {
            document = XDocument.Parse(response);
        }
        catch (XmlException)
        {
            throw new AiswebException(AiswebFailureKind.InvalidMetarResponse);
        }

        var weather = document.Root?.Name == "aisweb"
            ? document.Root.Element("met")
            : null;
        var location = weather?.Element("loc")?.Value.Trim();
        var metar = weather?.Element("metar")?.Value.Trim();
        var taf = weather?.Element("taf")?.Value.Trim();

        if (string.IsNullOrWhiteSpace(location) || string.IsNullOrWhiteSpace(metar))
            throw new AiswebException(AiswebFailureKind.InvalidMetarResponse);

        return new MetarDto
        {
            Loc = location,
            Metar = metar,
            Taf = string.IsNullOrWhiteSpace(taf) ? null : taf
        };
    }
}
