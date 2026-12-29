using System.Net;
using System.Net.Http.Json;
using System.Text;
using chart_br.Dtos;
using chart_br.Tests.Helpers;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace chart_br.Tests.Endpoints;

public class ApiEndpointsTests
{
    private const string ChartsXml = """
        <aisweb>
            <cartas>
                <item>
                    <id>sbgr-adc-1</id>
                    <IcaoCode>SBGR</IcaoCode>
                    <tipo>ADC</tipo>
                    <nome>AERODROME CHART</nome>
                    <link>https://aisweb.decea.mil.br/download/?id=1</link>
                </item>
                <item>
                    <id>sbgr-iac-1</id>
                    <IcaoCode>SBGR</IcaoCode>
                    <tipo>IAC</tipo>
                    <nome>ILS Z RWY 10R</nome>
                    <link>https://aisweb.decea.mil.br/download/?id=2</link>
                </item>
            </cartas>
        </aisweb>
        """;

    private const string RotaerXml = """
        <aisweb>
            <AeroCode>SBGR</AeroCode>
            <name>Guarulhos</name>
            <city>São Paulo</city>
            <uf>SP</uf>
        </aisweb>
        """;

    private const string MetarXml = """
        <aisweb>
            <met>
                <loc>SBGR</loc>
                <metar>SBGR 282000Z 14012KT 9999 FEW035 26/16 Q1018=</metar>
                <taf>TAF SBGR 281730Z 2818/2924 14010KT 9999 SCT030=</taf>
            </met>
        </aisweb>
        """;

    [Fact]
    public async Task GetHealth_Returns200OkWithNoStoreWithoutCallingAisweb()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.InternalServerError));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);
        Assert.Equal(0, handler.CallCount);

        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("\"status\":\"ok\"", body);
    }

    [Fact]
    public async Task GetCharts_ValidRequest_ReturnsTotalResultsNoStoreHeaderAndCachesNormalizedQuery()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(ChartsXml, Encoding.UTF8, "application/xml")
        });
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var firstResponse = await client.GetAsync("/charts?icaoCode=sbgr&especie=ifr");
        var secondResponse = await client.GetAsync("/charts?icaoCode=SBGR&especie=IFR");

        Assert.Equal(HttpStatusCode.OK, firstResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, secondResponse.StatusCode);
        Assert.True(firstResponse.Headers.CacheControl?.NoStore);
        Assert.True(secondResponse.Headers.CacheControl?.NoStore);
        Assert.Equal(1, handler.CallCount);

        var body = await firstResponse.Content.ReadFromJsonAsync<StandardResponseDto<Dictionary<string, List<ChartDto>>>>();
        Assert.NotNull(body);
        Assert.True(body.Success);
        Assert.Equal(2, body.Results);
        Assert.NotNull(body.Data);
        Assert.Equal("http://localhost/charts/view/sbgr-adc-1", body.Data["ADC"][0].DownloadUrl);
    }

    [Fact]
    public async Task GetCharts_WithForwardedProtoWhenTrustAllProxiesDisabled_IgnoresUntrustedForwardedProto()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(ChartsXml, Encoding.UTF8, "application/xml")
        });
        await using var factory = new ChartBrWebApplicationFactory(
            handler,
            remoteIpAddress: IPAddress.Parse("10.0.0.5"));
        using var client = factory.CreateClient();

        using var request = new HttpRequestMessage(HttpMethod.Get, "/charts?icaoCode=SBGR&especie=IFR");
        request.Headers.Add("X-Forwarded-Proto", "https");
        request.Headers.Add("X-Forwarded-For", "203.0.113.10");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<Dictionary<string, List<ChartDto>>>>();
        Assert.NotNull(body?.Data);
        Assert.Equal("http://localhost/charts/view/sbgr-adc-1", body.Data["ADC"][0].DownloadUrl);
    }

    [Fact]
    public async Task GetCharts_WithForwardedProtoWhenTrustAllProxiesEnabled_UsesHttpsSchemeAndKeepsForwardLimitOne()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(ChartsXml, Encoding.UTF8, "application/xml")
        });
        await using var factory = new ChartBrWebApplicationFactory(
            handler,
            new Dictionary<string, string?> { ["ForwardedHeaders:TrustAllProxies"] = "true" },
            IPAddress.Parse("10.0.0.5"));
        using var client = factory.CreateClient();

        using var request = new HttpRequestMessage(HttpMethod.Get, "/charts?icaoCode=SBGR&especie=IFR");
        request.Headers.Add("X-Forwarded-Proto", "https");
        request.Headers.Add("X-Forwarded-For", "203.0.113.10");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<Dictionary<string, List<ChartDto>>>>();
        Assert.NotNull(body?.Data);
        Assert.Equal("https://localhost/charts/view/sbgr-adc-1", body.Data["ADC"][0].DownloadUrl);

        var forwardedOptions = factory.Services.GetRequiredService<IOptions<ForwardedHeadersOptions>>().Value;
        Assert.Equal(1, forwardedOptions.ForwardLimit);
        Assert.Empty(forwardedOptions.KnownProxies);
        Assert.Empty(forwardedOptions.KnownIPNetworks);
    }

    [Fact]
    public async Task GetCharts_InvalidParameters_Returns400ValidationWithZeroResultsAndDoesNotCacheErrors()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/charts?icaoCode=SB1&especie=INVALID");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(0, handler.CallCount);

        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(body);
        Assert.False(body.Success);
        Assert.Equal(0, body.Results);
        Assert.Equal(ResponseErrorCode.Validation, body.ErrorCode);
        Assert.NotNull(body.Error);
    }

    [Fact]
    public async Task GetChartPdf_RegisteredChart_ReturnsInlinePdfWithoutRangeProcessingAndCachesOutput()
    {
        var pdfBytes = "%PDF-1.7\nchart-binary-data"u8.ToArray();
        var handler = new StubHttpMessageHandler(request =>
        {
            if (request.RequestUri?.Host == "aisweb.test")
            {
                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(ChartsXml, Encoding.UTF8, "application/xml")
                };
            }

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new ByteArrayContent(pdfBytes)
            };
        });
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        // Populate chart ID cache first
        var chartsResponse = await client.GetAsync("/charts?icaoCode=SBGR&especie=IFR");
        Assert.Equal(HttpStatusCode.OK, chartsResponse.StatusCode);

        var firstPdf = await client.GetAsync("/charts/view/sbgr-adc-1");
        var secondPdf = await client.GetAsync("/charts/view/sbgr-adc-1");

        Assert.Equal(HttpStatusCode.OK, firstPdf.StatusCode);
        Assert.Equal(HttpStatusCode.OK, secondPdf.StatusCode);
        Assert.Equal("application/pdf", firstPdf.Content.Headers.ContentType?.MediaType);
        Assert.Equal("inline", firstPdf.Content.Headers.ContentDisposition?.DispositionType);
        Assert.Equal("nosniff", firstPdf.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.True(firstPdf.Headers.CacheControl?.Public);
        Assert.Equal(TimeSpan.FromHours(2), firstPdf.Headers.CacheControl?.MaxAge);
        Assert.DoesNotContain("bytes", firstPdf.Headers.AcceptRanges);
        Assert.Equal(pdfBytes, await firstPdf.Content.ReadAsByteArrayAsync());
        Assert.Equal(pdfBytes, await secondPdf.Content.ReadAsByteArrayAsync());

        // 1 call to AISWEB /charts + 1 call to download PDF (2nd PDF request served from OutputCache)
        Assert.Equal(2, handler.CallCount);
    }

    [Fact]
    public async Task GetChartPdf_UnknownId_Returns404NotFoundWithZeroResults()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/charts/view/does-not-exist");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(body);
        Assert.False(body.Success);
        Assert.Equal(0, body.Results);
        Assert.Equal(ResponseErrorCode.NotFound, body.ErrorCode);
    }

    [Fact]
    public async Task GetRotaer_ValidRequest_ReturnsSingleResultNoStoreAndCachesNormalizedIcao()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(RotaerXml, Encoding.UTF8, "application/xml")
        });
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var firstResponse = await client.GetAsync("/rotaer?icaoCode=sbgr");
        var secondResponse = await client.GetAsync("/rotaer?icaoCode=SBGR");

        Assert.Equal(HttpStatusCode.OK, firstResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, secondResponse.StatusCode);
        Assert.True(firstResponse.Headers.CacheControl?.NoStore);
        Assert.Equal(1, handler.CallCount);

        var body = await firstResponse.Content.ReadFromJsonAsync<StandardResponseDto<RotaerDto>>();
        Assert.NotNull(body);
        Assert.True(body.Success);
        Assert.Equal(1, body.Results);
        Assert.Equal("Guarulhos", body.Data?.Name);
    }

    [Fact]
    public async Task GetMetar_ValidRequest_ReturnsSingleResultNoStoreAndCachesNormalizedIcao()
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(MetarXml, Encoding.UTF8, "application/xml")
        });
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var firstResponse = await client.GetAsync("/metar?icaoCode=sbgr");
        var secondResponse = await client.GetAsync("/metar?icaoCode=SBGR");

        Assert.Equal(HttpStatusCode.OK, firstResponse.StatusCode);
        Assert.Equal(HttpStatusCode.OK, secondResponse.StatusCode);
        Assert.True(firstResponse.Headers.CacheControl?.NoStore);
        Assert.Equal(1, handler.CallCount);

        var body = await firstResponse.Content.ReadFromJsonAsync<StandardResponseDto<MetarDto>>();
        Assert.NotNull(body);
        Assert.True(body.Success);
        Assert.Equal(1, body.Results);
        Assert.Equal("SBGR", body.Data?.Loc);
        Assert.NotNull(body.Data?.Taf);
    }

    [Theory]
    [InlineData("/rotaer?icaoCode=1234")]
    [InlineData("/metar?icaoCode=")]
    public async Task SingleIcaoEndpoints_InvalidIcao_Returns400Validation(string path)
    {
        var handler = new StubHttpMessageHandler(_ => new HttpResponseMessage(HttpStatusCode.OK));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync(path);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(body);
        Assert.False(body.Success);
        Assert.Equal(0, body.Results);
        Assert.Equal(ResponseErrorCode.Validation, body.ErrorCode);
    }

    [Fact]
    public async Task UpstreamFailures_MapToExpectedStatusCodesAndAreNotCached()
    {
        var calls = 0;
        var handler = new StubHttpMessageHandler(_ =>
        {
            calls += 1;
            if (calls == 1)
                return new HttpResponseMessage(HttpStatusCode.BadGateway);

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(MetarXml, Encoding.UTF8, "application/xml")
            };
        });
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var errorResponse = await client.GetAsync("/metar?icaoCode=SBGR");
        var recoveredResponse = await client.GetAsync("/metar?icaoCode=SBGR");

        Assert.Equal(HttpStatusCode.BadGateway, errorResponse.StatusCode);
        var errorBody = await errorResponse.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(errorBody);
        Assert.False(errorBody.Success);
        Assert.Equal(0, errorBody.Results);
        Assert.Equal(ResponseErrorCode.UpstreamError, errorBody.ErrorCode);

        Assert.Equal(HttpStatusCode.OK, recoveredResponse.StatusCode);
        Assert.Equal(2, handler.CallCount);
    }

    [Fact]
    public async Task UpstreamTimeout_Returns504GatewayTimeout()
    {
        var handler = new StubHttpMessageHandler((_, _) =>
            throw new TaskCanceledException("Simulated upstream timeout"));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/metar?icaoCode=SBGR");

        Assert.Equal(HttpStatusCode.GatewayTimeout, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(body);
        Assert.False(body.Success);
        Assert.Equal(0, body.Results);
        Assert.Equal(ResponseErrorCode.Timeout, body.ErrorCode);
    }

    [Fact]
    public async Task UnexpectedException_ReturnsGeneric500WithoutLeakingSecrets()
    {
        var handler = new StubHttpMessageHandler((_, _) =>
            throw new InvalidOperationException(
                $"Boom at https://aisweb.test/api?apiKey={ChartBrWebApplicationFactory.TestApiKey}&apiPass={ChartBrWebApplicationFactory.TestApiPass}"));
        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/rotaer?icaoCode=SBGR");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        var rawBody = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain(ChartBrWebApplicationFactory.TestApiKey, rawBody);
        Assert.DoesNotContain(ChartBrWebApplicationFactory.TestApiPass, rawBody);
        Assert.DoesNotContain("Boom at", rawBody);

        var body = await response.Content.ReadFromJsonAsync<StandardResponseDto<object>>();
        Assert.NotNull(body);
        Assert.False(body.Success);
        Assert.Equal(0, body.Results);
        Assert.Equal(ResponseErrorCode.Unknown, body.ErrorCode);
    }

    [Fact]
    public async Task OutputCache_AbortedFirstRequest_DoesNotPoisonConcurrentSecondRequest()
    {
        var firstRequestStarted = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var releaseSecondRequest = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var callNumber = 0;

        var handler = new StubHttpMessageHandler(async (_, cancellationToken) =>
        {
            var current = Interlocked.Increment(ref callNumber);
            if (current == 1)
            {
                firstRequestStarted.TrySetResult();
                await Task.Delay(Timeout.Infinite, cancellationToken);
            }

            await releaseSecondRequest.Task.WaitAsync(cancellationToken);
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(RotaerXml, Encoding.UTF8, "application/xml")
            };
        });

        await using var factory = new ChartBrWebApplicationFactory(handler);
        using var client = factory.CreateClient();
        using var firstCts = new CancellationTokenSource();

        var firstTask = client.GetAsync("/rotaer?icaoCode=SBGR", firstCts.Token);
        await firstRequestStarted.Task;

        var secondTask = client.GetAsync("/rotaer?icaoCode=SBGR");
        firstCts.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => firstTask);

        releaseSecondRequest.TrySetResult();
        var secondResponse = await secondTask;

        Assert.Equal(HttpStatusCode.OK, secondResponse.StatusCode);
        var body = await secondResponse.Content.ReadFromJsonAsync<StandardResponseDto<RotaerDto>>();
        Assert.NotNull(body);
        Assert.True(body.Success);
        Assert.Equal("Guarulhos", body.Data?.Name);
    }
}
