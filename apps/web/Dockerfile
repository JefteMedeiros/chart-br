FROM node:24-slim AS base
WORKDIR /app

RUN npm install -g pnpm@10 \
    && pnpm config set store-dir /pnpm/store

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS dev
COPY . ./
EXPOSE 5173
CMD ["sh", "-c", "pnpm install --frozen-lockfile --prefer-offline && exec pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort"]

FROM base AS build
ARG VITE_API_BASE_URL
ARG VITE_SITE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_SITE_URL=${VITE_SITE_URL}
COPY . ./
RUN test -n "$VITE_API_BASE_URL" || (echo "ERROR: VITE_API_BASE_URL build arg is required" >&2 && exit 1)
RUN pnpm build

FROM nginx:1.27-alpine AS final
ENV PORT=8080
ENV NGINX_ENVSUBST_FILTER=^PORT$
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
