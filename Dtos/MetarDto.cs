using System.Text.Json.Serialization;

namespace chart_br.Dtos;

public class MetarDto
{
    [JsonPropertyName("loc")]
    public string Loc { get; init; } = string.Empty;

    [JsonPropertyName("metar")]
    public string Metar { get; init; } = string.Empty;

    [JsonPropertyName("taf")]
    public string? Taf { get; init; }
}
