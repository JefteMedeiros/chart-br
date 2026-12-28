namespace chart_br.Integrations.Aisweb.Errors;

public sealed class AiswebException(AiswebFailureKind kind, string? publicMessage = null)
    : Exception($"AISWEB failure: {kind}.")
{
    public AiswebFailureKind Kind { get; } = kind;
    public string? PublicMessage { get; } = publicMessage;
}
