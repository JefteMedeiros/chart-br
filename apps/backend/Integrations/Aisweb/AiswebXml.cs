using System.Globalization;
using System.Xml;
using System.Xml.Linq;
using chart_br.Integrations.Aisweb.Errors;

namespace chart_br.Integrations.Aisweb;

internal static class AiswebXml
{
    public static XElement ParseRoot(string response, string invalidMessage)
    {
        XDocument document;
        try
        {
            document = XDocument.Parse(response);
        }
        catch (XmlException)
        {
            throw new AiswebException(AiswebFailureKind.InvalidResponse, invalidMessage);
        }

        if (document.Root?.Name != "aisweb")
            throw new AiswebException(AiswebFailureKind.InvalidResponse, invalidMessage);

        return document.Root;
    }

    public static string ReadRequired(this XElement parent, XName elementName, string invalidMessage)
    {
        var value = parent.ReadOptional(elementName);
        if (value is null)
            throw new AiswebException(AiswebFailureKind.InvalidResponse, invalidMessage);

        return value;
    }

    public static string? ReadOptional(this XElement? parent, XName elementName) =>
        ReadOptionalValue(parent?.Element(elementName));

    public static string? ReadOptionalValue(this XElement? element)
    {
        var value = element?.Value.Trim();
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    public static string? ReadOptionalAttribute(this XElement? element, XName attributeName)
    {
        var value = element?.Attribute(attributeName)?.Value.Trim();
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    public static int? ReadOptionalInt(this XElement? parent, XName elementName)
    {
        var value = parent.ReadOptional(elementName);
        return int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsed)
            ? parsed
            : null;
    }
}
