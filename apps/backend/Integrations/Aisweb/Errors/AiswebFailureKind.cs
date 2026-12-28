namespace chart_br.Integrations.Aisweb.Errors;

public enum AiswebFailureKind
{
    Communication,
    Timeout,
    EmptyResponse,
    InvalidResponse,
    UpstreamError,
    NotFound
}
