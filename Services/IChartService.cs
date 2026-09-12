using chart_br.Dtos;

namespace chart_br.Services;

public interface IChartService
{
    Task<List<ChartDto>> GetChartsAsync(string icaoCode, string especie, IReadOnlyCollection<string>? tipo = null);
}
