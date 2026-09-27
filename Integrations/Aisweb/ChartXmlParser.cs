using chart_br.Integrations.Aisweb.Errors;
using System.Xml.Linq;
using chart_br.Dtos;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

internal static class ChartXmlParser
{
    public static StandardResponseDto<ChartsByType> ParseResponse(string response)
    {
        if (response.Trim() == ChartErrors.InvalidSpecies)
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.UpstreamError,
                Error = ChartErrors.InvalidSpecies
            };
        }

        try
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = true,
                Data = Parse(response)
            };
        }
        catch (Exception exception) when (exception is System.Xml.XmlException or FormatException)
        {
            return new StandardResponseDto<ChartsByType>
            {
                Success = false,
                ErrorCode = ResponseErrorCode.InvalidResponse,
                Error = ChartErrors.BadXmlStructure
            };
        }
    }

    private static ChartsByType Parse(string xml)
    {
        var document = XDocument.Parse(xml);

        if (document.Root?.Name != "aisweb")
            throw new FormatException(ChartErrors.UnexpectedResponse);

        var charts = document.Root.Element("cartas")
                     ?? throw new FormatException(ChartErrors.MissingCharts);

        return charts.Elements("item")
            .Select(item => new ChartDto
            {
                Id = ReadRequired(item, "id"),
                IcaoCode = ReadRequired(item, "IcaoCode"),
                Type = ReadRequired(item, "tipo"),
                Name = ReadRequired(item, "nome"),
                DownloadUrl = ReadRequired(item, "link")
                    .Replace("&amp;", "&")
            })
            .GroupBy(chart => chart.Type.ToUpperInvariant())
            .ToDictionary(group => group.Key, group => group.ToList());
    }

    private static string ReadRequired(XElement parent, XName elementName)
    {
        ArgumentNullException.ThrowIfNull(parent);
        ArgumentNullException.ThrowIfNull(elementName);

        var value = parent.Element(elementName)?.Value.Trim();

        if (string.IsNullOrWhiteSpace(value))
            throw new FormatException(
                $"Required XML element '{elementName}' is missing or empty in '{parent.Name}'.");

        return value;
    }
}
