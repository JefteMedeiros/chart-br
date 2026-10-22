using System.Xml;
using System.Xml.Linq;
using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;

namespace chart_br.Integrations.Aisweb;

internal static class MetarXmlParser
{
    public static StandardResponseDto<MetarDto> ParseResponse(string response)
    {
        try
        {
            var document = XDocument.Parse(response);
            var weather = document.Root?.Name == "aisweb"
                ? document.Root.Element("met")
                : null;

            var location = weather?.Element("loc")?.Value.Trim();
            var metar = weather?.Element("metar")?.Value.Trim();
            var taf = weather?.Element("taf")?.Value.Trim();

            if (string.IsNullOrWhiteSpace(location) || string.IsNullOrWhiteSpace(metar))
                throw new FormatException(MetarErrors.InvalidResponse);

            return new StandardResponseDto<MetarDto>
            {
                Success = true,
                Data = new MetarDto
                {
                    Loc = location,
                    Metar = metar,
                    Taf = string.IsNullOrWhiteSpace(taf) ? null : taf
                }
            };
        }
        catch (Exception exception) when (exception is XmlException or FormatException)
        {
            return new StandardResponseDto<MetarDto>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.InvalidResponse,
                Error = MetarErrors.InvalidResponse
            };
        }
    }
}
