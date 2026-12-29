using System.Net;
using chart_br.Integrations.Aisweb;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace chart_br.Tests.Helpers;

public sealed class ChartBrWebApplicationFactory(
    StubHttpMessageHandler aiswebHandler,
    IReadOnlyDictionary<string, string?>? configurationOverrides = null,
    IPAddress? remoteIpAddress = null)
    : WebApplicationFactory<Program>
{
    public const string TestApiKey = "test-secret-api-key";
    public const string TestApiPass = "test-secret-api-pass";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            var settings = new Dictionary<string, string?>
            {
                ["AiswebOptions:BaseUrl"] = "https://aisweb.test/api",
                ["AiswebOptions:ApiKey"] = TestApiKey,
                ["AiswebOptions:ApiPass"] = TestApiPass,
                ["AiswebOptions:TimeoutSeconds"] = "20",
                ["Cors:AllowedOrigins:0"] = "http://localhost:5173"
            };

            if (configurationOverrides is not null)
            {
                foreach (var (key, value) in configurationOverrides)
                {
                    settings[key] = value;
                }
            }

            config.AddInMemoryCollection(settings);
        });

        builder.ConfigureServices(services =>
        {
            if (remoteIpAddress is not null)
            {
                services.AddSingleton<IStartupFilter>(new RemoteIpStartupFilter(remoteIpAddress));
            }

            services.AddHttpClient<AiswebClient>()
                .ConfigurePrimaryHttpMessageHandler(() => aiswebHandler);
        });
    }

    private sealed class RemoteIpStartupFilter(IPAddress remoteIpAddress) : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) =>
            app =>
            {
                app.Use(async (context, nextMiddleware) =>
                {
                    context.Connection.RemoteIpAddress = remoteIpAddress;
                    await nextMiddleware();
                });

                next(app);
            };
    }
}
