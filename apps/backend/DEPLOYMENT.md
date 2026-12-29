# Reverse proxy configuration

## Production container

The root `docker-compose.yml` is configured for local full-stack development. For production deployments, build the default (`final`) stage of `apps/backend/Dockerfile`:

Create `/etc/chart-br/api.env` on the server with the AISWEB credentials and
trusted proxy setting described below. Restrict its permissions with
`chmod 600 /etc/chart-br/api.env`; the user running Docker must be able to read it.
Keep this file outside the repository.

```bash
docker build -t chart-br-api ./apps/backend
docker run -d --name chart-br-api \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  --env-file /etc/chart-br/api.env \
  -e ASPNETCORE_ENVIRONMENT=Production \
  -e ASPNETCORE_HTTP_PORTS=8080 \
  chart-br-api
```

This publishes HTTP only at `127.0.0.1:8080` and restarts the API unless explicitly stopped.
After changing credentials, recreate the container with the updated `--env-file`.

## Forwarded headers

The API processes `X-Forwarded-For` and `X-Forwarded-Proto` before HTTPS
redirection and rate limiting. It trusts loopback proxies by default and accepts
one proxy hop. The reverse proxy must preserve the original `Host` header and
set the forwarded client IP and scheme headers.

When Tailscale Serve runs on the Docker host, publish the API port only on
localhost, for example `127.0.0.1:8080:8080`. Configure the proxy IP **as seen by
the container**, usually the Docker network's bridge gateway, through a runtime
environment variable:

```dotenv
# Example only: replace with the actual proxy address for your Docker network.
ForwardedHeaders__KnownProxies__0=172.18.0.1
ASPNETCORE_HTTP_PORTS=8080
ASPNETCORE_ENVIRONMENT=Production
AllowedHosts=your-server.your-tailnet.ts.net
```

Additional trusted IPs use indexes `__1`, `__2`, and so on. IPv4 addresses also
trust their IPv4-mapped IPv6 representation. Invalid addresses fail startup.
Do not use `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`: it bypasses the explicit
proxy trust configuration. Do not expose the container port to untrusted clients.

Supply AISWEB credentials at runtime using `AiswebOptions__ApiKey` and
`AiswebOptions__ApiPass`. The application does not automatically load `.env`
files; use Docker's `--env-file` or Compose's `env_file` setting.

After deployment, verify `/metar?icaoCode=SBGR` and confirm that `/charts`
returns chart-view links with your external HTTPS hostname. Requests with
forwarded headers from untrusted proxies must not change the request scheme
or client IP.
