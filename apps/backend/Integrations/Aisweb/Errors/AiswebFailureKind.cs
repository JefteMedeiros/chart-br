namespace chart_br.Integrations.Aisweb.Errors;

public enum AiswebFailureKind
{
    HttpStatus,
    Communication,
    Timeout,
    EmptyResponse,
    InvalidResponse,
    InvalidSpecies,
    InvalidChartToken,
    PdfUpstreamFailure,
    InvalidPdf,
    InvalidMetarResponse
}
