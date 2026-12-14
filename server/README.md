# Splits Explorer GraphQL server

The GraphQL API the Splits Explorer reads from: splits, waterfalls, vesting modules, liquid splits, swappers, pass-through wallets, their balances and earnings, and their activity history, on every chain the Splits indexer covered.

It reads a Postgres database in the layout the Splits indexer wrote (a Goldsky mirror of the Splits subgraph). The server never writes to it. It is meant to run on your own machine, for you.

**No data is provided yet.** There is no database dump and no indexer in this repository, so the database starts empty. A dump of the indexer database will be published as a release asset when the Splits indexer stops. Until then, the only data is the synthetic seed below, which is made up.

## Run it

With Docker, from the repository root:

```sh
docker compose up --build
curl localhost:8080/health
```

This starts Postgres with [`db/schema.sql`](db/schema.sql) loaded, and the server on port 8080. Postgres listens on 127.0.0.1 only. The database starts empty. To load the synthetic data set:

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
| `LOG_LEVEL` | `info` | `debug` logs every SQL query; queries over 1 second log at `warn` |

## Routes

- `POST /graphql`: the API. Schema: [`src/graphql/schema.graphql`](src/graphql/schema.graphql).
- `GET /health`: runs `select 1` against Postgres. `200 {"status":"ok"}`, or `503` if the database is unreachable.

## Limits

- `splits(filter:)` and `accounts(filter:)` return at most 1,000 rows per request, ordered by id. Pass `first` (1 to 1,000) for a smaller page and `after: <last id>` for the next page.
- `relatedAccounts` returns 1 to 1,000 entries per list (default 1,000).
- `accountEvents` returns at most 1,000 events per request.

## The database

[`db/schema.sql`](db/schema.sql) is the final production schema of the Splits indexer database, plus two indexes for filter paging, marked as additions at the end. All addresses are stored lowercase, and the `_gs_chain` column holds the network name (`mainnet`, `base`, `matic`, `xdai`, `arbitrum-one`, ...), not the chain id.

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
