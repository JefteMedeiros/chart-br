using System.Collections.Concurrent;

namespace chart_br.Tests.Helpers;

public sealed class StubHttpMessageHandler(
    Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> handler) : HttpMessageHandler
{
    private readonly ConcurrentQueue<Uri> _requestedUris = new();

    public IReadOnlyList<Uri> RequestedUris => _requestedUris.ToArray();
    public int CallCount => _requestedUris.Count;

    public StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> handler)
        : this((request, _) => Task.FromResult(handler(request)))
    {
    }

    protected override Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        if (request.RequestUri is not null)
            _requestedUris.Enqueue(request.RequestUri);

        return handler(request, cancellationToken);
    }
}
