# Setup & Deployment

## Prerequisites

| Software | Version | Purpose |
|----------|---------|---------|
| [Docker](https://docs.docker.com/get-docker/) & Docker Compose | Latest | Run full local stack |
| [Node.js](https://nodejs.org/) | 20+ | Frontend development |
| [Python](https://www.python.org/) | 3.11+ | Backend development (optional if using Docker) |
| [Supabase](https://app.supabase.com) account | — | PostgreSQL database and authentication |
| [OpenAI](https://platform.openai.com) API key | — | Embeddings and chat intent extraction |

## Installation

```bash
git clone https://github.com/<your-org>/AI-Inventory-Assistant-AWS.git
cd AI-Inventory-Assistant-AWS
```

1. Create a Supabase project and run `backend/migrations/supabase-migration.sql` in the SQL editor.
   Do **not** run `backend/migrations/supabase-chat-search-migration.sql` during setup. That file is a
   one-time production cleanup of leftover `search_text` / `embedding` columns and must be applied
   manually after the new application code is deployed. See **Legacy column cleanup** below.
2. Copy Project URL, anon key, and JWT secret from **Project Settings → API**.
3. Add redirect URLs under **Authentication → URL Configuration**: `http://localhost:3000/auth/callback` and `https://www.inventorygent.com/auth/callback`.

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed auth setup.

Create a `.env` in the project root:

```bash
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_JWT_SECRET=your-jwt-secret
```

For frontend-only local dev, create `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

```bash
cd frontend && npm install
```

## Running

**Full stack:**

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | [http://localhost:3000](http://localhost:3000) |
| API | [http://localhost:8000](http://localhost:8000) |
| API health | [http://localhost:8000/health](http://localhost:8000/health) |
| OpenSearch | [http://localhost:9200](http://localhost:9200) |

**Split terminals (hot reload):**

```bash
docker compose up opensearch api          # Terminal 1
cd frontend && npm run dev                # Terminal 2
```

**Local demo mode (no Supabase, seeded data):**

For UI work and screenshots. Runs a local Postgres seeded with ~40 demo items
for a mock user ("Jane Demo"); no login, no real account, ports bound to localhost.

```bash
docker compose -f docker-compose.dev.yml up -d --build   # db + opensearch + api (mock auth)
scripts/dev-mock/dev-frontend.sh                          # http://localhost:3000
```

`dev-frontend.sh` overrides `frontend/.env.local` for that run only, so your
Supabase settings stay untouched. Without `OPENAI_API_KEY`, browsing works, but
adding items and chat search fail, and edits that change a name or description
save but report an error. Reset the data with
`docker compose -f docker-compose.dev.yml down -v`.

**Production builds:**

```bash
cd frontend && npm run build && npm start
docker build -t inventory-api ./backend
docker run -p 8000:8000 --env-file .env inventory-api
```

**Linting:**

```bash
cd frontend && npm run lint
```

## Deployment

Production deploys are automated by GitHub Actions ([`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml)). Every push to `main` that passes the frontend build check deploys both targets:

| Target | Directory | Notes |
|--------|-----------|-------|
| **Vercel** | `frontend/` | Deployed with the Vercel CLI (`vercel pull` → `vercel build --prod` → `vercel deploy --prebuilt --prod`). Root Directory is `frontend`. Configure `NEXT_PUBLIC_API_URL` in Vercel to point to the production API. |
| **AWS EC2 (via ECR)** | `backend/` | CI builds a `linux/arm64` image (`docker build --platform linux/arm64 ./backend`), pushes it to ECR as `inventory-api:latest` in `us-east-1`, then SSHes into the EC2 host as `ec2-user`, pulls the image, and replaces the `inventory-api` container. |

### EC2 host requirements

The deploy step assumes the EC2 instance (ARM64, e.g. Graviton) already has:

- Docker installed and the AWS CLI able to authenticate to ECR (e.g. via an instance role with ECR pull permissions).
- A Docker network named `app_default`.
- An OpenSearch container named `inventory-opensearch` on that network listening on port `9200` — the API connects via `OPENSEARCH_URL=http://inventory-opensearch:9200`.
- A reverse proxy forwarding public HTTPS traffic to the API, which is bound to `127.0.0.1:8000` only.

The API container runs with `--restart always`. Each deploy removes the old container before starting the new one, so expect a brief interruption.

### GitHub Actions secrets

| Secret | Used for |
|--------|----------|
| `VERCEL_TOKEN` | Vercel CLI deploy |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | ECR login and image push |
| `EC2_HOST`, `EC2_SSH_PRIVATE_KEY` | SSH access to the EC2 host |
| `PRODUCTION_DB_URL` | `DATABASE_URL` for the API container |
| `OPENAI_API_KEY` | Embeddings and intent extraction |
| `SUPABASE_URL`, `SUPABASE_JWT_SECRET` | JWT verification |

`CORS_ORIGINS` is set directly in the workflow; update it there when adding a frontend domain.

### Manual backend deploy

To deploy without CI, reproduce the workflow steps: build with `--platform linux/arm64`, push to ECR, then on the EC2 host `docker pull` the image and `docker run` it with the same name, network, port binding, and environment variables as in `ci-cd.yml`.

Production auth:

```bash
ALLOW_MOCK_AUTH=false
NEXT_PUBLIC_ALLOW_MOCK_AUTH=false
SUPABASE_JWT_SECRET=<your-jwt-secret>
SUPABASE_URL=https://<ref>.supabase.co
```

## Legacy column cleanup (manual)

`backend/migrations/supabase-chat-search-migration.sql` drops leftover Postgres hybrid-search
artifacts (`search_items_hybrid`, `search_text`, `embedding`). It is **not** run by Docker,
container startup, GitHub Actions, or the EC2 deploy script.

Apply it only after the API that no longer reads those columns is live:

1. Back up the `items` table in Supabase (Table Editor → Export, or `pg_dump`).
2. Deploy application code and verify create, update, delete, and search.
3. In the Supabase Dashboard open **SQL Editor**, paste the contents of
   `backend/migrations/supabase-chat-search-migration.sql`, and run it.
4. Confirm `/health`, item CRUD, and AI search still work.

Do not put database credentials in the SQL file or in CI logs. Use the Dashboard session.
