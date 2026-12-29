using chart_br.Integrations.Aisweb;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace chart_br.Tests.Helpers;

public sealed class ChartBrWebApplicationFactory(StubHttpMessageHandler aiswebHandler)
    : WebApplicationFactory<Program>
{
    public const string TestApiKey = "test-secret-api-key";
    public const string TestApiPass = "test-secret-api-pass";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["AiswebOptions:BaseUrl"] = "https://aisweb.test/api",
                ["AiswebOptions:ApiKey"] = TestApiKey,
                ["AiswebOptions:ApiPass"] = TestApiPass,
                ["AiswebOptions:TimeoutSeconds"] = "20",
                ["Cors:AllowedOrigins:0"] = "http://localhost:5173"
            });
        });

        builder.ConfigureServices(services =>
        {
            services.AddHttpClient<AiswebClient>()
                .ConfigurePrimaryHttpMessageHandler(() => aiswebHandler);
        });
    }
}
