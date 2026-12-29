# Chart BR

Chart BR é um projeto pensado para utilizar a distribuição gratuita de cartas da plataforma AISWEB em simuladores de voo. O objetivo é que o usuário tenha acesso às cartas aeronáuticas e informações meteorológicas (METAR/TAF) necessárias para o voo de forma rápida e integrada.

Outras funcionalidades deverão existir no escopo deste projeto, como a localização da aeronave aparecendo em tempo real nas cartas, com base em informações do SDK do simulador e georreferenciamento nas próprias cartas.

## Estrutura do repositório

- `apps/backend/` — API minimal em .NET 10 responsável pela integração com a AISWEB (`GET /charts`, `GET /charts/view/{id}`, `GET /rotaer` e `GET /metar`).
- `apps/web/` — Interface web construída com React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Router, TanStack Query, Axios, React Hook Form, Zod, Base UI, Hugeicons, PDF.js e Vitest.

## Executando localmente

### Com Docker Compose (recomendado para subir API + Frontend juntos)

Requer Docker com Docker Compose. Crie `apps/backend/.env` a partir de `apps/backend/.env.example` preenchendo `AiswebOptions__ApiKey` e `AiswebOptions__ApiPass`, e execute na raiz do repositório:

```bash
cp apps/backend/.env.example apps/backend/.env
docker compose up --build
```

- **Frontend (Vite HMR):** `http://localhost:5173`
- **API (.NET 10 com `dotnet watch`):** `http://localhost:5118` (Scalar em `http://localhost:5118/scalar/v1`)

### Backend (`apps/backend`)

Requer o [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) e credenciais da AISWEB configuradas via user secrets ou variáveis de ambiente (`AiswebOptions__ApiKey` e `AiswebOptions__ApiPass`, veja `apps/backend/.env.example`):

```bash
cd apps/backend
dotnet restore chart-br.slnx
dotnet test chart-br.slnx --no-restore
dotnet run --launch-profile https
```

Em desenvolvimento, a API sobe em `https://localhost:7113` (e `http://localhost:5118`) com OpenAPI e Scalar habilitados. Consulte `apps/backend/DEPLOYMENT.md` para instruções de deploy com Docker.

### Frontend (`apps/web`)

Requer Node.js e `pnpm`. Crie um arquivo `apps/web/.env` a partir de `apps/web/.env.example` definindo `VITE_API_BASE_URL` com a URL local da API:

```bash
cd apps/web
cp .env.example .env
pnpm install
pnpm dev
```

Comandos úteis no frontend:

- `pnpm test` — execução dos testes unitários e de componentes com Vitest.
- `pnpm build` — checagem de tipos (`tsc -b`) e build de produção.
- `pnpm lint` — validação com ESLint.
- `pnpm preview` — pré-visualização do build de produção.

## Credenciais da AISWEB

Este repositório não inclui credenciais de acesso à AISWEB. Para executar sua própria cópia, você precisa obter sua própria chave de API junto à AISWEB e configurar as variáveis `AiswebOptions__ApiKey` e `AiswebOptions__ApiPass` (veja `apps/backend/.env.example`).

As cartas e informações meteorológicas são fornecidas pela AISWEB e estão sujeitas aos termos dela. A licença deste projeto cobre apenas o código.

## Licença

Este projeto é distribuído sob a [PolyForm Noncommercial License 1.0.0](LICENSE). Você pode usar, clonar, modificar e compartilhar o código para fins não comerciais. O uso comercial não é permitido, mesmo que a sua chave da AISWEB autorize uso comercial dos dados.

O código-fonte é aberto para consulta e modificação, mas, por causa da restrição de uso comercial, esta não é uma licença "open source" segundo a definição da OSI.
