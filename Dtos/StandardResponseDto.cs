namespace chart_br.Dtos;

public class StandardResponseDto<T>
{
    public bool Success { get; init; }
    public T? Data { get; init; }
    public string? Error { get; init; }
}
