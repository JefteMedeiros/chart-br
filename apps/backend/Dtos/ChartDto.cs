using System.Text.Json.Serialization;

namespace chart_br.Dtos;

public class ChartDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("icaoCode")]
    public string IcaoCode { get; set; } = string.Empty;

    [JsonPropertyName("type")]
    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("downloadurl")]
    public string DownloadUrl { get; set; } = string.Empty;
}

