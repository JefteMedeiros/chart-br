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
            (status, code, var defaultMessage) = aiswebException.Kind switch
            {
                AiswebFailureKind.Communication => (
                    StatusCodes.Status502BadGateway,
                    ResponseErrorCode.Communication,
                    "Não foi possível se comunicar com o AISWEB."),
                AiswebFailureKind.Timeout => (
                    StatusCodes.Status504GatewayTimeout,
                    ResponseErrorCode.Timeout,
                    ApiErrors.RequestTimeout),
                AiswebFailureKind.EmptyResponse => (
                    StatusCodes.Status502BadGateway,
                    ResponseErrorCode.EmptyResponse,
                    "Resposta vazia do AISWEB."),
                AiswebFailureKind.InvalidResponse => (
                    StatusCodes.Status502BadGateway,
                    ResponseErrorCode.InvalidResponse,
                    "Resposta inválida do AISWEB."),
                AiswebFailureKind.UpstreamError => (
                    StatusCodes.Status502BadGateway,
                    ResponseErrorCode.UpstreamError,
                    "Erro na resposta do AISWEB."),
                AiswebFailureKind.NotFound => (
                    StatusCodes.Status404NotFound,
                    ResponseErrorCode.NotFound,
                    "Recurso não encontrado."),
                _ => (
                    StatusCodes.Status500InternalServerError,
                    ResponseErrorCode.Unknown,
                    ApiErrors.UnknownError)
            };

            message = aiswebException.PublicMessage ?? defaultMessage;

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
