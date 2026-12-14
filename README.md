# Splits Explorer

A self-hostable copy of the Splits Explorer and the GraphQL server behind it. Splits no longer hosts either one.

- `server/`: the GraphQL server. It reads the Postgres database the Splits indexer wrote to.
- `client/`: the Explorer, a Next.js app that reads from the server and from your RPC endpoints.

## Run it locally

You need Docker, Node 22 and pnpm 10. From the repository root:

```sh
pnpm install
docker compose up --build -d                  # Postgres and the GraphQL server on :8080
pnpm --filter @splits-explorer/client dev     # the Explorer on http://localhost:3000
```

The database starts empty: no protocol data is published yet. A dump of the Splits indexer database will be published as a release asset. Until then you can load made-up data to click around:

```sh
DATABASE_URL=postgres://explorer:explorer@localhost:5432/explorer pnpm --filter @splits-explorer/server seed
```

The Explorer works without any settings. For faster and more complete balances, add an Alchemy key or your own RPC URLs in `client/.env.local`; see [`client/README.md`](client/README.md). Stop everything with `docker compose down` (add `-v` to delete the database).

For using the Splits contracts directly without running anything, see [0xSplits/protocol](https://github.com/0xSplits/protocol).
