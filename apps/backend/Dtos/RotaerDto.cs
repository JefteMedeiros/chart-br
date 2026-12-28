using System.Text.Json.Serialization;

namespace chart_br.Dtos;

public class RotaerDto
{
    [JsonPropertyName("icaoCode")]
    public string? IcaoCode { get; init; }

    [JsonPropertyName("name")]
    public string Name { get; init; } = string.Empty;

    [JsonPropertyName("city")]
    public string? City { get; init; }

    [JsonPropertyName("state")]
    public string? State { get; init; }

    [JsonPropertyName("elevationFt")]
    public int? ElevationFt { get; init; }

    [JsonPropertyName("elevationM")]
    public int? ElevationM { get; init; }

    [JsonPropertyName("utcOffset")]
    public string? UtcOffset { get; init; }

    [JsonPropertyName("operationType")]
    public string? OperationType { get; init; }

    [JsonPropertyName("category")]
    public string? Category { get; init; }

    [JsonPropertyName("runways")]
    public List<RotaerRunwayDto> Runways { get; init; } = [];

    [JsonPropertyName("communications")]
    public List<RotaerCommunicationDto> Communications { get; init; } = [];
}

public class RotaerRunwayDto
{
    [JsonPropertyName("ident")]
    public string Ident { get; init; } = string.Empty;

    [JsonPropertyName("lengthM")]
    public int? LengthM { get; init; }

    [JsonPropertyName("widthM")]
    public int? WidthM { get; init; }

    [JsonPropertyName("surface")]
    public string? Surface { get; init; }

    [JsonPropertyName("strength")]
    public string? Strength { get; init; }
}

public class RotaerCommunicationDto
{
    [JsonPropertyName("type")]
    public string Type { get; init; } = string.Empty;

    [JsonPropertyName("callsign")]
    public string? Callsign { get; init; }

    [JsonPropertyName("frequencies")]
    public List<string> Frequencies { get; init; } = [];
}
