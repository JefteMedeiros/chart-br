FROM node:24-slim AS dev
WORKDIR /app

RUN npm install -g pnpm@10 \
    && pnpm config set store-dir /pnpm/store

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . ./

EXPOSE 5173
CMD ["sh", "-c", "pnpm install --frozen-lockfile --prefer-offline && exec pnpm exec vite --host 0.0.0.0 --port 5173 --strictPort"]
