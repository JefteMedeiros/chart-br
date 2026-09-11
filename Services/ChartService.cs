using chart_br.Dtos;
using chart_br.Integrations;

namespace chart_br.Services;

public class ChartService(AiswebClient aiswebClient) : IChartService
{
    public Task<List<ChartDto>> GetChartsAsync(string icaoCode)
    {
        return aiswebClient.GetChartsAsync(icaoCode);
    }
}
