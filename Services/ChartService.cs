using chart_br.Dtos;
using chart_br.Integrations;

namespace chart_br.Services;

public class ChartService(AiswebClient aiswebClient) : IChartService
{
    public async Task<List<ChartDto>> GetChartsAsync(string icaoCode, string especie, IReadOnlyCollection<string>? tipo = null)
    {
        if (tipo is not { Count: > 0 })
            return await aiswebClient.GetChartsAsync(icaoCode, especie);

        var charts = new List<ChartDto>();
        foreach (var chartType in tipo.Distinct(StringComparer.OrdinalIgnoreCase))
            charts.AddRange(await aiswebClient.GetChartsAsync(icaoCode, especie, chartType));

        return charts;
    }
}
