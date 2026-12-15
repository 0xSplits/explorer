# Splits Explorer

This repository is a reference for developers who want to explore or build on the original Splits Explorer and its GraphQL server. Splits no longer hosts either one.

**Explorer uses a static database snapshot.** This repository doesn't include a live indexer, so balances and contract information can be out of date even if you connect your own RPC endpoint. To interact with the live protocol, use [0xSplits/protocol](https://github.com/0xSplits/protocol).

- `server/`: the GraphQL server. It reads the Postgres database the Splits indexer wrote to.
- `client/`: the Explorer, a Next.js app that reads from the server and from your RPC endpoints.

## Run it locally

If you only want to find your contracts, you don't need to run this. Use the much smaller [CSV snapshot](https://github.com/0xSplits/protocol/blob/main/guides/snapshot.md) instead.

You need Docker, Node 22, pnpm 10 and about 10 GB of free disk space, mostly for the full database. From the repository root:

```sh
pnpm install
docker compose up -d --wait postgres
```

Load the data. This downloads a dump of the Splits indexer database (about 820 MB) from the [`database` release](https://github.com/0xSplits/explorer/releases/tag/database) and restores it, which can take several minutes:

```sh
curl -fLO https://github.com/0xSplits/explorer/releases/download/database/splits-indexer.dump
curl -fLO https://github.com/0xSplits/explorer/releases/download/database/SHA256SUMS
shasum -a 256 -c SHA256SUMS

docker compose exec -T postgres pg_restore -U explorer -d explorer \
  --clean --if-exists --no-owner --no-privileges < splits-indexer.dump
# Add back the two paging indexes that --clean dropped
sed -n '/^-- Additions (not in production)/,$p' server/db/schema.sql | \
  docker compose exec -T postgres psql -U explorer -d explorer -v ON_ERROR_STOP=1
docker compose exec -T postgres psql -U explorer -d explorer -c analyze
```

Then start the server and the Explorer:

```sh
docker compose up --build -d                  # the GraphQL server on :8080
pnpm --filter @splits-explorer/client dev     # the Explorer on http://localhost:3000
```

The current dump is from 2026-12-15. It will be replaced once with a final one when the Splits indexer shuts down. Anything that changes onchain after the dump isn't in it.

The Explorer works without any settings. For faster and more complete balances, add an Alchemy key or your own RPC URLs in `client/.env.local`; see [`client/README.md`](client/README.md). Stop everything with `docker compose down` (add `-v` to delete the database).
