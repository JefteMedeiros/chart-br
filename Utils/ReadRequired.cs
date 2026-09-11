using System.Xml.Linq;

namespace chart_br.Utils;

public static class ReadRequired
{
    public static string Read(XElement parent, XName elementName)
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
