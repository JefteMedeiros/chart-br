using System.Xml.Linq;
using chart_br.Integrations.Aisweb;
using chart_br.Integrations.Aisweb.Errors;

namespace chart_br.Tests.Integrations.Aisweb;

public class AiswebXmlTests
{
    [Fact]
    public void ParseRoot_ValidAiswebXml_ReturnsRootElement()
    {
        var root = AiswebXml.ParseRoot("<aisweb><ok>1</ok></aisweb>", "Invalid");

        Assert.Equal("aisweb", root.Name.LocalName);
    }

    [Fact]
    public void ParseRoot_MalformedXml_ThrowsInvalidResponse()
    {
        var ex = Assert.Throws<AiswebException>(() =>
            AiswebXml.ParseRoot("<aisweb><unclosed>", "XML malformado"));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
        Assert.Equal("XML malformado", ex.PublicMessage);
    }

    [Fact]
    public void ParseRoot_UnexpectedRootElement_ThrowsInvalidResponse()
    {
        var ex = Assert.Throws<AiswebException>(() =>
            AiswebXml.ParseRoot("<html><body>Error</body></html>", "Raiz inválida"));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
        Assert.Equal("Raiz inválida", ex.PublicMessage);
    }

    [Fact]
    public void ReadRequired_PresentValue_ReturnsTrimmedString()
    {
        var element = XElement.Parse("<item><nome>  ILS Z RWY 10R  </nome></item>");

        Assert.Equal("ILS Z RWY 10R", element.ReadRequired("nome", "Campo ausente"));
    }

    [Theory]
    [InlineData("<item />")]
    [InlineData("<item><nome>   </nome></item>")]
    public void ReadRequired_MissingOrWhitespace_ThrowsInvalidResponse(string xml)
    {
        var element = XElement.Parse(xml);

        var ex = Assert.Throws<AiswebException>(() =>
            element.ReadRequired("nome", "Campo obrigatório"));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
        Assert.Equal("Campo obrigatório", ex.PublicMessage);
    }

    [Fact]
    public void ReadOptionalHelpers_HandlePresentBlankAndInvalidValues()
    {
        var element = XElement.Parse("""
            <root type=" COM " emptyAttr="   ">
                <city>  Guarulhos </city>
                <blank>   </blank>
                <altFt>2461</altFt>
                <negative>-12</negative>
                <badInt>abc</badInt>
            </root>
            """);

        Assert.Equal("Guarulhos", element.ReadOptional("city"));
        Assert.Null(element.ReadOptional("blank"));
        Assert.Null(element.ReadOptional("missing"));
        Assert.Equal("COM", element.ReadOptionalAttribute("type"));
        Assert.Null(element.ReadOptionalAttribute("emptyAttr"));
        Assert.Null(element.ReadOptionalAttribute("missingAttr"));
        Assert.Equal(2461, element.ReadOptionalInt("altFt"));
        Assert.Equal(-12, element.ReadOptionalInt("negative"));
        Assert.Null(element.ReadOptionalInt("badInt"));
        Assert.Null(element.ReadOptionalInt("missing"));
    }
}
