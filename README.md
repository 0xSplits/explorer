# Splits Explorer

A self-hostable copy of the Splits Explorer and the GraphQL server behind it. Splits no longer hosts either one.

- `server/`: the GraphQL server. It reads the Postgres database the Splits indexer wrote to.
- `client/`: the Explorer, a Next.js app that reads from the server and from your RPC endpoints.

Work in progress. Setup instructions will follow once both parts run on their own.

For using the Splits contracts directly without running anything, see [0xSplits/protocol](https://github.com/0xSplits/protocol).
