using System.Xml.Linq;
using chart_br.Integrations.Aisweb;
using chart_br.Integrations.Aisweb.Errors;

namespace chart_br.Tests.Integrations.Aisweb;

public class AiswebMappersTests
{
    [Fact]
    public void MapCharts_ValidXml_GroupsByUppercaseTypeAndRegistersDownloadUrl()
    {
        var root = XElement.Parse("""
            <aisweb>
                <cartas>
                    <item>
                        <id>chart-1</id>
                        <IcaoCode>SBGR</IcaoCode>
                        <tipo>iac</tipo>
                        <nome>ILS Z RWY 10R</nome>
                        <link>https://aisweb.decea.mil.br/download/?id=1</link>
                    </item>
                    <item>
                        <id>chart-2</id>
                        <IcaoCode>SBGR</IcaoCode>
                        <tipo>IAC</tipo>
                        <nome>RNP RWY 10L</nome>
                        <link>https://aisweb.decea.mil.br/download/?id=2</link>
                    </item>
                    <item>
                        <id>chart-3</id>
                        <IcaoCode>SBGR</IcaoCode>
                        <tipo>ADC</tipo>
                        <nome>AERODROME CHART</nome>
                        <link>https://aisweb.decea.mil.br/download/?id=3</link>
                    </item>
                </cartas>
            </aisweb>
            """);

        var registered = new List<(string Id, string Url)>();
        var result = AiswebMappers.MapCharts(root, (id, url) =>
        {
            registered.Add((id, url));
            return $"https://api.local/charts/view/{id}";
        });

        Assert.Equal(2, result.Count);
        Assert.Equal(2, result["IAC"].Count);
        Assert.Single(result["ADC"]);
        Assert.Equal("https://api.local/charts/view/chart-1", result["IAC"][0].DownloadUrl);
        Assert.Equal(3, registered.Count);
    }

    [Fact]
    public void MapCharts_EmptyCartasElement_ReturnsEmptyDictionary()
    {
        var root = XElement.Parse("<aisweb><cartas /></aisweb>");

        var result = AiswebMappers.MapCharts(root, (id, _) => id);

        Assert.Empty(result);
    }

    [Fact]
    public void MapCharts_MissingCartasElement_ThrowsInvalidResponse()
    {
        var root = XElement.Parse("<aisweb />");

        var ex = Assert.Throws<AiswebException>(() =>
            AiswebMappers.MapCharts(root, (id, _) => id));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }

    [Fact]
    public void MapCharts_MissingRequiredItemField_ThrowsInvalidResponse()
    {
        var root = XElement.Parse("""
            <aisweb>
                <cartas>
                    <item>
                        <id>chart-1</id>
                        <IcaoCode>SBGR</IcaoCode>
                        <tipo>ADC</tipo>
                        <link>https://aisweb.decea.mil.br/download/?id=1</link>
                    </item>
                </cartas>
            </aisweb>
            """);

        var ex = Assert.Throws<AiswebException>(() =>
            AiswebMappers.MapCharts(root, (id, _) => id));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }

    [Fact]
    public void MapMetar_WithTafAndBulletinTerminators_TrimsAndStripsTrailingEquals()
    {
        var root = XElement.Parse("""
            <aisweb>
                <met>
                    <loc>SBGR</loc>
                    <metar>  SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018=  </metar>
                    <taf>  TAF SBGR 281730Z 2818/2924 14010KT 9999 SCT030=  </taf>
                </met>
            </aisweb>
            """);

        var dto = AiswebMappers.MapMetar(root);

        Assert.Equal("SBGR", dto.Loc);
        Assert.Equal("SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018", dto.Metar);
        Assert.Equal("TAF SBGR 281730Z 2818/2924 14010KT 9999 SCT030", dto.Taf);
    }

    [Fact]
    public void MapMetar_MissingOrBlankTaf_MapsTafToNull()
    {
        var root = XElement.Parse("""
            <aisweb>
                <met>
                    <loc>SBGR</loc>
                    <metar>SBGR 282000Z CAVOK=</metar>
                    <taf>  =  </taf>
                </met>
            </aisweb>
            """);

        var dto = AiswebMappers.MapMetar(root);

        Assert.Equal("SBGR 282000Z CAVOK", dto.Metar);
        Assert.Null(dto.Taf);
    }

    [Theory]
    [InlineData("<aisweb />")]
    [InlineData("<aisweb><met><loc>SBGR</loc></met></aisweb>")]
    [InlineData("<aisweb><met><loc>SBGR</loc><metar> = </metar></met></aisweb>")]
    public void MapMetar_MissingOrEmptyMetar_ThrowsInvalidResponse(string xml)
    {
        var root = XElement.Parse(xml);

        var ex = Assert.Throws<AiswebException>(() => AiswebMappers.MapMetar(root));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }

    [Fact]
    public void MapRotaer_FullXml_MapsDetailsRunwaysAndComFrequencies()
    {
        var root = XElement.Parse("""
            <aisweb>
                <AeroCode>sbgr</AeroCode>
                <name>Governador André Franco Montoro</name>
                <city>Guarulhos</city>
                <uf>SP</uf>
                <altFt>2461</altFt>
                <altM>750</altM>
                <utc>-3</utc>
                <typeOpr>IFR</typeOpr>
                <cat>INTL</cat>
                <runways>
                    <runway>
                        <ident>10L/28R</ident>
                        <length>3700</length>
                        <width>45</width>
                        <surface>ASPH</surface>
                        <surface_c>76/F/A/X/T</surface_c>
                    </runway>
                    <runway>
                        <length>1000</length>
                    </runway>
                </runways>
                <services>
                    <service type="COM">
                        <type>TWR</type>
                        <callsign>TORRE GUARULHOS</callsign>
                        <freqs>
                            <freq>132.750</freq>
                            <freq>  </freq>
                            <freq>118.400</freq>
                        </freqs>
                    </service>
                    <service type="NAV">
                        <type>VOR</type>
                        <freqs><freq>116.000</freq></freqs>
                    </service>
                    <service type="COM">
                        <type>GND</type>
                        <freqs />
                    </service>
                </services>
            </aisweb>
            """);

        var dto = AiswebMappers.MapRotaer(root);

        Assert.Equal("SBGR", dto.IcaoCode);
        Assert.Equal("Governador André Franco Montoro", dto.Name);
        Assert.Equal("Guarulhos", dto.City);
        Assert.Equal("SP", dto.State);
        Assert.Equal(2461, dto.ElevationFt);
        Assert.Equal(750, dto.ElevationM);
        Assert.Equal("-3", dto.UtcOffset);
        Assert.Equal("IFR", dto.OperationType);
        Assert.Equal("INTL", dto.Category);

        var runway = Assert.Single(dto.Runways);
        Assert.Equal("10L/28R", runway.Ident);
        Assert.Equal(3700, runway.LengthM);
        Assert.Equal(45, runway.WidthM);
        Assert.Equal("ASPH", runway.Surface);
        Assert.Equal("76/F/A/X/T", runway.Strength);

        var com = Assert.Single(dto.Communications);
        Assert.Equal("TWR", com.Type);
        Assert.Equal("TORRE GUARULHOS", com.Callsign);
        Assert.Equal(["132.750", "118.400"], com.Frequencies);
    }

    [Fact]
    public void MapRotaer_MinimalXml_AllowsOptionalFieldsToBeNullOrEmpty()
    {
        var root = XElement.Parse("<aisweb><name>Aeródromo Teste</name></aisweb>");

        var dto = AiswebMappers.MapRotaer(root);

        Assert.Equal("Aeródromo Teste", dto.Name);
        Assert.Null(dto.IcaoCode);
        Assert.Null(dto.City);
        Assert.Null(dto.ElevationFt);
        Assert.Empty(dto.Runways);
        Assert.Empty(dto.Communications);
    }

    [Fact]
    public void MapRotaer_MissingName_ThrowsInvalidResponse()
    {
        var root = XElement.Parse("<aisweb><AeroCode>SBGR</AeroCode></aisweb>");

        var ex = Assert.Throws<AiswebException>(() => AiswebMappers.MapRotaer(root));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }
}
