using Microsoft.AspNetCore.DataProtection;
using chart_br.Integrations.Aisweb.Errors;
using System.Xml.Linq;
using chart_br.Dtos;
using ChartsByType = System.Collections.Generic.IReadOnlyDictionary<string, System.Collections.Generic.List<chart_br.Dtos.ChartDto>>;

namespace chart_br.Integrations.Aisweb;

internal static class ChartXmlParser
{
    public static ChartsByType ParseResponse(
        string response, IDataProtector linkProtector, string chartUrlPrefix)
    {
        if (response.Trim() == ChartErrors.InvalidSpecies)
            throw new AiswebException(AiswebFailureKind.InvalidSpecies);

        XDocument document;
        try
        {
            document = XDocument.Parse(response);
        }
        catch (System.Xml.XmlException)
        {
            throw new AiswebException(AiswebFailureKind.InvalidResponse);
        }

        if (document.Root?.Name != "aisweb")
            throw new AiswebException(AiswebFailureKind.InvalidResponse);

        var charts = document.Root.Element("cartas")
                     ?? throw new AiswebException(AiswebFailureKind.InvalidResponse);

        return charts.Elements("item")
            .Select(item => new ChartDto
            {
                Id = ReadRequired(item, "id"),
                IcaoCode = ReadRequired(item, "IcaoCode"),
                Type = ReadRequired(item, "tipo"),
                Name = ReadRequired(item, "nome"),
                DownloadUrl = GenerateViewUrl(ReadRequired(item, "link"), linkProtector, chartUrlPrefix)
            })
            .GroupBy(chart => chart.Type.ToUpperInvariant())
            .ToDictionary(group => group.Key, group => group.ToList());
    }

    private static string GenerateViewUrl(string downloadUrl, IDataProtector linkProtector, string chartUrlPrefix)
    {
        downloadUrl = downloadUrl.Replace("&amp;", "&");
        if (!Uri.TryCreate(downloadUrl, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)
            || !string.IsNullOrEmpty(uri.UserInfo))
            throw new AiswebException(AiswebFailureKind.InvalidResponse);

        return chartUrlPrefix + Uri.EscapeDataString(linkProtector.Protect(downloadUrl));
    }

    private static string ReadRequired(XElement parent, XName elementName)
    {
        ArgumentNullException.ThrowIfNull(parent);
        ArgumentNullException.ThrowIfNull(elementName);

        var value = parent.Element(elementName)?.Value.Trim();

        if (string.IsNullOrWhiteSpace(value))
            throw new AiswebException(AiswebFailureKind.InvalidResponse);

        return value;
    }
}
