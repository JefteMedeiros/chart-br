using System.Text.Json.Serialization;

namespace chart_br.Dtos;

public class StandardResponseDto<T>
{
    public bool Success { get; init; }
    public T? Data { get; init; }
    public int Results { get; init; }
    public string? Error { get; init; }
    public ResponseErrorCode ErrorCode { get; init; } = ResponseErrorCode.Unknown;
}

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum ResponseErrorCode
{
    Unknown,
    Validation,
    NotFound,
    EmptyResponse,
    Communication,
    Timeout,
    InvalidResponse,
    UpstreamError
}
