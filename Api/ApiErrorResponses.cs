using chart_br.Dtos;

namespace chart_br.Api;

public static class ApiErrorResponses
{
    public static IResult Create(int statusCode, string message,
        ResponseErrorCode errorCode = ResponseErrorCode.Unknown) =>
        Results.Json(new StandardResponseDto<object>
        {
            Success = false,
            Error = message,
            ErrorCode = errorCode
        }, statusCode: statusCode);
}
