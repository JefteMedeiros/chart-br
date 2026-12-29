using System.Net;
using System.Text;
using chart_br.Integrations.Aisweb;
using chart_br.Integrations.Aisweb.Errors;
using chart_br.Tests.Helpers;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace chart_br.Tests.Integrations.Aisweb;

public class AiswebClientTests
{
    private const string ValidChartsXml = """
        <aisweb>
            <cartas>
                <item>
                    <id>abc/123</id>
                    <IcaoCode>SBGR</IcaoCode>
                    <tipo>ADC</tipo>
                    <nome>AERODROME CHART</nome>
                    <link>https://aisweb.decea.mil.br/download/?a=1&amp;amp;b=2</link>
                </item>
            </cartas>
        </aisweb>
        """;

    private static (AiswebClient Client, IMemoryCache Cache) CreateClient(StubHttpMessageHandler handler)
    {
        var httpClient = new HttpClient(handler);
        var options = Options.Create(new AiswebClientConfig
        {
            BaseUrl = "https://aisweb.test/api",
            ApiKey = "secret-key",
            ApiPass = "secret-pass",
            TimeoutSeconds = 20
        });
        var cache = new MemoryCache(new MemoryCacheOptions { SizeLimit = 100 });
        return (new AiswebClient(httpClient, options, cache), cache);
    }

    [Fact]
    public async Task GetChartsAsync_ValidResponse_BuildsAuthenticatedQueryRegistersEscapedProxyUrlAndDecodesAmpersands()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(ValidChartsXml, Encoding.UTF8, "application/xml")
        });
        var (client, cache) = CreateClient(handler);

        var result = await client.GetChartsAsync("SBGR", "ifr", "https://api.local/charts/view/", "adc");

        var requestUri = Assert.Single(handler.RequestedUris);
        Assert.Contains("area=cartas", requestUri.Query);
        Assert.Contains("icaoCode=SBGR", requestUri.Query);
        Assert.Contains("especie=IFR", requestUri.Query);
        Assert.Contains("tipo=ADC", requestUri.Query);
        Assert.Contains("apiKey=secret-key", requestUri.Query);
        Assert.Contains("apiPass=secret-pass", requestUri.Query);

        var chart = Assert.Single(result["ADC"]);
        Assert.Equal("https://api.local/charts/view/abc%2F123", chart.DownloadUrl);
        Assert.True(cache.TryGetValue("aisweb:chart:abc/123", out string? cachedUrl));
        Assert.Equal("https://aisweb.decea.mil.br/download/?a=1&b=2", cachedUrl);
    }

    [Fact]
    public async Task GetChartsAsync_InvalidSpeciesPlainText_ThrowsUpstreamErrorWithPublicMessage()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("Parâmetro 'especie' vazio ou incorreto", Encoding.UTF8, "text/plain")
        });
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.UpstreamError, ex.Kind);
        Assert.Equal("Parâmetro 'especie' vazio ou incorreto", ex.PublicMessage);
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://user:pass@aisweb.decea.mil.br/chart.pdf")]
    [InlineData("ftp://aisweb.decea.mil.br/chart.pdf")]
    public async Task GetChartsAsync_UnsafeDownloadLink_ThrowsInvalidResponse(string unsafeLink)
    {
        var xml = $"""
            <aisweb>
                <cartas>
                    <item>
                        <id>chart-bad</id>
                        <IcaoCode>SBGR</IcaoCode>
                        <tipo>ADC</tipo>
                        <nome>BAD CHART</nome>
                        <link>{unsafeLink}</link>
                    </item>
                </cartas>
            </aisweb>
            """;
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(xml, Encoding.UTF8, "application/xml")
        });
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }

    [Fact]
    public async Task GetChartsAsync_NonSuccessStatus_ThrowsUpstreamError()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.UpstreamError, ex.Kind);
    }

    [Fact]
    public async Task GetChartsAsync_EmptyBody_ThrowsEmptyResponse()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("   ", Encoding.UTF8, "application/xml")
        });
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.EmptyResponse, ex.Kind);
    }

    [Fact]
    public async Task GetChartsAsync_HttpRequestException_ThrowsCommunication()
    {
        var handler = new StubHttpMessageHandler((_, _) =>
            throw new HttpRequestException("DNS failure"));
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.Communication, ex.Kind);
    }

    [Fact]
    public async Task GetChartsAsync_HttpClientTimeout_ThrowsTimeout()
    {
        var handler = new StubHttpMessageHandler((_, _) =>
            throw new TaskCanceledException("HttpClient timed out"));
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/"));

        Assert.Equal(AiswebFailureKind.Timeout, ex.Kind);
    }

    [Fact]
    public async Task GetChartsAsync_CallerCanceled_PreservesOperationCanceledException()
    {
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        var handler = new StubHttpMessageHandler((_, token) =>
        {
            token.ThrowIfCancellationRequested();
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK));
        });
        var (client, _) = CreateClient(handler);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            client.GetChartsAsync("SBGR", "IFR", "https://api.local/charts/view/", cancellationToken: cts.Token));
    }

    [Fact]
    public async Task GetChartPdfAsync_ValidCachedId_DownloadsAndValidatesPdfHeader()
    {
        var pdfBytes = "%PDF-1.7\ncontent"u8.ToArray();
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new ByteArrayContent(pdfBytes)
        });
        var (client, cache) = CreateClient(handler);
        cache.Set("aisweb:chart:chart-1", "https://aisweb.decea.mil.br/file.pdf", new MemoryCacheEntryOptions { Size = 1 });

        var result = await client.GetChartPdfAsync("chart-1");

        Assert.Equal(pdfBytes, result);
        var uri = Assert.Single(handler.RequestedUris);
        Assert.Equal("https://aisweb.decea.mil.br/file.pdf", uri.ToString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("missing-id")]
    public async Task GetChartPdfAsync_MissingOrExpiredId_ThrowsNotFound(string id)
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK));
        var (client, _) = CreateClient(handler);

        var ex = await Assert.ThrowsAsync<AiswebException>(() => client.GetChartPdfAsync(id));

        Assert.Equal(AiswebFailureKind.NotFound, ex.Kind);
        Assert.Equal(0, handler.CallCount);
    }

    [Fact]
    public async Task GetChartPdfAsync_NonPdfPayload_ThrowsInvalidResponse()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent("<html>Not a PDF</html>", Encoding.UTF8, "text/html")
        });
        var (client, cache) = CreateClient(handler);
        cache.Set("aisweb:chart:chart-1", "https://aisweb.decea.mil.br/file.pdf", new MemoryCacheEntryOptions { Size = 1 });

        var ex = await Assert.ThrowsAsync<AiswebException>(() => client.GetChartPdfAsync("chart-1"));

        Assert.Equal(AiswebFailureKind.InvalidResponse, ex.Kind);
    }

    [Fact]
    public async Task GetChartPdfAsync_CallerCanceled_PreservesOperationCanceledException()
    {
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        var handler = new StubHttpMessageHandler((_, token) =>
        {
            token.ThrowIfCancellationRequested();
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK));
        });
        var (client, cache) = CreateClient(handler);
        cache.Set("aisweb:chart:chart-1", "https://aisweb.decea.mil.br/file.pdf", new MemoryCacheEntryOptions { Size = 1 });

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            client.GetChartPdfAsync("chart-1", cts.Token));
    }

    [Fact]
    public async Task GetMetarAsync_ValidXml_CallsMetAreaAndMapsDto()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(
                "<aisweb><met><loc>SBGR</loc><metar>SBGR 282000Z CAVOK=</metar></met></aisweb>",
                Encoding.UTF8,
                "application/xml")
        });
        var (client, _) = CreateClient(handler);

        var dto = await client.GetMetarAsync("SBGR");

        var uri = Assert.Single(handler.RequestedUris);
        Assert.Contains("area=met", uri.Query);
        Assert.Contains("icaoCode=SBGR", uri.Query);
        Assert.Equal("SBGR", dto.Loc);
        Assert.Equal("SBGR 282000Z CAVOK", dto.Metar);
    }

    [Fact]
    public async Task GetRotaerAsync_ValidXml_CallsRotaerAreaAndMapsDto()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(
                "<aisweb><AeroCode>SBGR</AeroCode><name>Guarulhos</name></aisweb>",
                Encoding.UTF8,
                "application/xml")
        });
        var (client, _) = CreateClient(handler);

        var dto = await client.GetRotaerAsync("SBGR");

        var uri = Assert.Single(handler.RequestedUris);
        Assert.Contains("area=rotaer", uri.Query);
        Assert.Contains("icaoCode=SBGR", uri.Query);
        Assert.Equal("SBGR", dto.IcaoCode);
        Assert.Equal("Guarulhos", dto.Name);
    }
}
