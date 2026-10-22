using chart_br.Dtos;
using chart_br.Integrations.Aisweb.Errors;
using Microsoft.AspNetCore.Diagnostics;

namespace chart_br.Api;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception,
        CancellationToken cancellationToken)
    {
        if (context.Response.HasStarted
            || exception is OperationCanceledException && context.RequestAborted.IsCancellationRequested)
            return false;

        var status = StatusCodes.Status500InternalServerError;
        var code = ResponseErrorCode.Unknown;
        var message = ApiErrors.UnknownError;

        if (exception is AiswebException aiswebException)
        {
            (code, message) = aiswebException.Kind switch
            {
                AiswebFailureKind.Communication => (ResponseErrorCode.Communication, ApiErrors.UnknownError),
                AiswebFailureKind.Timeout => (ResponseErrorCode.Timeout, ApiErrors.RequestTimeout),
                AiswebFailureKind.EmptyResponse => (ResponseErrorCode.EmptyResponse, ApiErrors.UnknownError),
                AiswebFailureKind.InvalidResponse => (ResponseErrorCode.InvalidResponse, ChartErrors.BadXmlStructure),
                AiswebFailureKind.InvalidSpecies => (ResponseErrorCode.UpstreamError, ChartErrors.InvalidSpecies),
                AiswebFailureKind.InvalidMetarResponse => (ResponseErrorCode.InvalidResponse, MetarErrors.InvalidResponse),
                AiswebFailureKind.InvalidChartToken => (ResponseErrorCode.InvalidResponse, ChartErrors.InvalidDownloadUrl),
                AiswebFailureKind.InvalidPdf => (ResponseErrorCode.UpstreamError, ChartErrors.InvalidPdf),
                _ => (ResponseErrorCode.Unknown, ApiErrors.UnknownError)
            };
            status = aiswebException.Kind switch
            {
                AiswebFailureKind.Timeout => StatusCodes.Status504GatewayTimeout,
                AiswebFailureKind.InvalidChartToken => StatusCodes.Status400BadRequest,
                AiswebFailureKind.PdfUpstreamFailure or AiswebFailureKind.InvalidPdf => StatusCodes.Status502BadGateway,
                _ => StatusCodes.Status500InternalServerError
            };

            logger.LogWarning("AISWEB failure {Kind}. Trace: {TraceId}",
                aiswebException.Kind, context.TraceIdentifier);
        }
        else
        {
            // Exception messages and inner exceptions may contain authenticated URLs.
            logger.LogError("Unexpected exception {ExceptionType}. Trace: {TraceId}. Stack: {StackTrace}",
                exception.GetType().FullName, context.TraceIdentifier, exception.StackTrace);
        }

        await ApiErrorResponses.Create(status, message, code).ExecuteAsync(context);
        return true;
    }
}
