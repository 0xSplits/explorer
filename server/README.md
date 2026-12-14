# Splits Explorer GraphQL server

The GraphQL API the Splits Explorer reads from: splits, waterfalls, vesting modules, liquid splits, swappers, pass-through wallets, their balances and earnings, and their activity history, on every chain the Splits indexer covered.

It reads a Postgres database in the layout the Splits indexer wrote (a Goldsky mirror of the Splits subgraph). The server never writes to it.

## Run it

With Docker, from the repository root:

```sh
docker compose up --build
curl localhost:8080/health
```

This starts Postgres with [`db/schema.sql`](db/schema.sql) loaded, and the server on port 8080. The database starts empty. To load a small synthetic data set:

```sh
pnpm install
DATABASE_URL=postgres://explorer:explorer@localhost:5432/explorer pnpm --filter @splits-explorer/server seed
```

Without Docker, point `DATABASE_URL` at a Postgres that has the schema loaded:

```sh
cp .env.example .env   # then edit DATABASE_URL
pnpm install
pnpm dev               # watches src/ and restarts
# or
pnpm build && pnpm start
```

The API is at `POST /graphql`. Introspection is on, so any GraphQL client can load the schema.

## Environment

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | required | Postgres connection string |
| `DATABASE_SSL` | `false` | Use TLS to Postgres. Certificates are not verified. |
| `DB_POOL_MAX` | `20` | Most Postgres connections the server opens |
| `PORT` | `8080` | HTTP port |
| `CORS_ORIGINS` | `*` | Comma-separated origins allowed to call `/graphql` from a browser |
| `RATE_LIMIT_PER_MINUTE` | `300` | Requests per minute per client IP on `/graphql`. `0` turns it off. The count is in memory, so each server process counts on its own. |
| `MAX_QUERY_DEPTH` | `12` | Deepest field nesting a query may have. The Explorer's and the SDK's deepest queries are 9. |
| `TRUST_PROXY` | `0` | Number of proxies in front of the server. Set it behind a load balancer so the rate limit sees client IPs. |
| `LOG_LEVEL` | `info` | `debug` logs every SQL query; queries over 1 second log at `warn` |

## Routes

- `POST /graphql`: the API. Schema: [`src/graphql/schema.graphql`](src/graphql/schema.graphql).
- `GET /health`: runs `select 1` against Postgres. `200 {"status":"ok"}`, or `503` if the database is unreachable.

## Limits

- `splits(filter:)` and `accounts(filter:)` return at most 1,000 rows per request, ordered by id. Pass `first` (1 to 1,000) for a smaller page and `after: <last id>` for the next page.
- `relatedAccounts` returns at most 1,000 entries per list.
- `accountEvents` returns at most 1,000 events per request.
- Queries nested deeper than `MAX_QUERY_DEPTH` (default 12) are rejected before they run. A top-level field such as `account` is depth 1; fragments add no depth; introspection fields are not counted.
- Request bodies are capped at 100 KB.

## The database

[`db/schema.sql`](db/schema.sql) is reconstructed from the subgraph schema and the server's queries, not copied from production. Read the header of that file for what is known and what is guessed. All addresses are stored lowercase, and the `_gs_chain` column holds the network name (`mainnet`, `base`, `matic`, `xdai`, `arbitrum-one`, ...), not the chain id.

[`scripts/seed.ts`](scripts/seed.ts) loads made-up data: a v1 split with recipients, a v2 split, a waterfall, a vesting module, a swapper with an oracle, balances and an activity feed on mainnet and Base, plus 1,205 filler splits that exercise the filter cap. `pnpm seed --reset` empties every table first.

## Scripts

| | |
|---|---|
| `pnpm dev` | Run from source and restart on changes |
| `pnpm build` | Compile to `dist/` |
| `pnpm start` | Run `dist/` |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint, then the type check |
| `pnpm seed` | Load the synthetic data set |
