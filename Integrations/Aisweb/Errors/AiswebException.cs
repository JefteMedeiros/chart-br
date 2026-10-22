namespace chart_br.Integrations.Aisweb.Errors;

public sealed class AiswebException(AiswebFailureKind kind) : Exception($"AISWEB failure: {kind}.")
{
    public AiswebFailureKind Kind { get; } = kind;
}
