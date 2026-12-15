# Indexer snapshot export

These scripts export the Splits indexer database to the CSV files published as the [`snapshot-2026-12-11`](https://github.com/0xSplits/protocol/releases/tag/snapshot-2026-12-11) release in 0xSplits/protocol. They are meant to run once more, when the indexer shuts down, to publish the final snapshot and a full dump of the database next to it.

## What the export produces

Thirteen files in one directory:

- 11 gzipped CSVs with a header row, current state only (no history, balances or earnings): `contracts-by-address`, `splits`, `split-recipients`, `waterfalls`, `waterfall-tranches`, `swappers`, `pass-through-wallets`, `vesting-modules`, `vesting-streams`, `liquid-splits`, `liquid-split-holders`. Addresses are lowercase.
- `manifest.json`: export time, each chain's `indexed_through_block`, row counts, a description of every column, and known gaps.
- `SHA256SUMS`.

All CSVs come from one read-only, repeatable-read transaction, so they agree with each other. The export took about 80 seconds against production.

| File | What it does |
|---|---|
| `q.sh` | Runs `psql` on `$DATABASE_URL` in a read-only session. |
| `gen.py` | Writes `export.sql`: the `\copy` commands for every CSV, plus `chain_blocks.csv` for the manifest. |
| `validate.py` | Rebuilds sampled split hashes from the CSVs and compares them with `getHash` (v1) and `splitHash()` (v2) on chain. |
| `manifest.py` | Writes `manifest.json`. |
| `compare.py` | Optional: compares one address's rows with the output of `scripts/find-contracts.mjs` in the protocol repo. |
| `RELEASE_NOTES.md` | The notes the 2026-12-11 release was published with. |

## Prerequisites

- `psql` 16 or later, `python3` (standard library only), `gzip` and `shasum`.
- For `validate.py`: Foundry's `cast`, and an RPC for each chain it checks (see below).
- For the database dump: Docker (the dump runs `pg_dump` from the `postgres:16` image).
- `gh`, signed in with write access to 0xSplits/protocol.
- `DATABASE_URL`: the indexer database's connection string. You provide it. Add `?sslmode=require` for the hosted database. Don't print it or write it to a file:

```sh
read -rs DATABASE_URL && export DATABASE_URL
```

## Run the final export

From the root of this repository, in bash or zsh:

```sh
DATE=$(date -u +%Y-%m-%d)
WORK=$PWD/snapshot-work            # scratch files
OUT=$PWD/snapshot-$DATE            # the release assets
mkdir -p "$WORK" "$OUT"

python3 snapshot/gen.py "$WORK/export.sql" "$WORK" "$OUT"
snapshot/q.sh -f "$WORK/export.sql" > "$WORK/export.log" 2>&1; echo "exit $?"
cat "$WORK/export.log"
head -1 "$WORK/export.log" > "$WORK/snapshot_db_time.txt"
```

The exit code must be 0. `export.log` starts with the snapshot time (UTC), followed by `done <name>` for each of the 11 CSVs and `done _chain_blocks`. `$WORK/chain_blocks.csv` should list every chain with a `chain_id`. If one is blank, the indexer has a network that `CHAINS` in `gen.py` doesn't know. Add it there and to `NAMES` in `manifest.py`, then run again.

## Validate

```sh
export ALCHEMY_API_KEY=...         # or RPC_URL_<chain id> for each chain, e.g. RPC_URL_8453
python3 snapshot/validate.py "$OUT" "$WORK/validation.json" "$WORK/chain_blocks.csv"
```

It checks a fixed random sample of splits on Ethereum, Base, Optimism, Arbitrum, Polygon and Zora, covering every version. It prints one JSON line per split and a summary at the end. Every split should match `at latest`. The check `at indexed_through_block` needs an archive RPC. Alchemy works; free public RPCs usually refuse it. Chains with no RPC are skipped. Use `RECENT=4` to check the 4 most recently changed splits per chain instead, and `ONLY=<chain id>` to check one chain.

A mismatch at latest but not at `indexed_through_block` means the split changed after the indexer stopped. That is expected, not a bug.

The 2026-12-11 manifest notes a known gap: the indexer lost the module rows of two Ethereum waterfalls. The note is hard-coded in `manifest.py`. Check that it still holds before you write the manifest:

```sh
snapshot/q.sh -c "select id from waterfall_modules where _gs_chain='mainnet' and block_range like '%,)' and id in ('0x74154e3b16f1a6a6caf14647d27d6fcf4da55ff4','0x39a7e25f0eea8b257fe1a901f8c68cc2a693fca8')"
```

No rows means the gap is still there. If it returns rows, remove the "Known gap" note from `manifest.py`.

## Write the manifest and checksums

```sh
python3 snapshot/manifest.py "$OUT" "$WORK"
(cd "$OUT" && shasum -a 256 *.csv.gz manifest.json > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
```

`manifest.py` prints the row counts. It fails if a CSV has a column it has no description for.

## Dump the whole database

The CSVs cover current state only. For everything else (history, balances, earnings), publish a full dump of the `public` schema next to them. Use `pg_dump` from Postgres 16 in custom format, split into parts under 2 GiB, the limit for a GitHub release asset:

```sh
PGURL="$DATABASE_URL" docker run --rm -e PGURL -v "$OUT":/out postgres:16 bash -c \
  'set -o pipefail; pg_dump "$PGURL" --schema=public --no-owner --no-privileges -Fc | split -b 1900M -d -a 3 - /out/splits-indexer-'"$DATE"'.dump.part-'
echo "exit $?"
```

The exit code must be 0. With `pipefail`, a failed `pg_dump` fails the command, and doesn't leave behind a dump that only looks complete. This writes `splits-indexer-$DATE.dump.part-000`, `-001` and so on into `$OUT`. Then rewrite the checksums to cover the parts too:

```sh
(cd "$OUT" && shasum -a 256 *.csv.gz manifest.json splits-indexer-*.dump.part-* > SHA256SUMS && shasum -a 256 -c SHA256SUMS)
```

## Publish

Write the release notes from the last ones:

```sh
cp snapshot/RELEASE_NOTES.md "$WORK/RELEASE_NOTES.md"
jq -r '.exported_at, (.files | to_entries[] | "\(.key) \(.rows)")' "$OUT/manifest.json"
```

In `$WORK/RELEASE_NOTES.md`, update the date and time in the title and first paragraph, and the row counts in the table. Say that this is the final state, from just before the indexer was shut down. Add the dump parts to the table, with a short section on how to use them:

````md
## Database dump

`splits-indexer-<date>.dump.part-*` is a `pg_dump` of the whole indexer database (Postgres 16, custom format), split into parts. Check them with `SHA256SUMS`, then restore them into an empty database with `pg_restore` 16 or later:

```sh
cat splits-indexer-<date>.dump.part-* | pg_restore --clean --if-exists --no-owner --no-privileges -d "$DATABASE_URL"
```
````

`--clean --if-exists` is needed even for an empty database. The dump creates the `public` schema, and a new database already has one.

Then create the release:

```sh
gh release create "snapshot-$DATE" --repo 0xSplits/protocol \
  --title "Indexer snapshot $DATE" --notes-file "$WORK/RELEASE_NOTES.md" "$OUT"/*
gh release view "snapshot-$DATE" --repo 0xSplits/protocol --json assets -q '.assets[] | "\(.name) \(.size)"'
```

Check that every file in `$OUT` is listed, with the same size.

Then point the protocol repo at the new tag, on a branch, and open a PR. Three files name the tag: `guides/snapshot.md` (the release link and the `curl` example), `scripts/find-contracts.mjs` (`SNAPSHOT_TAG`, which `--snapshot` downloads when it isn't given a file), and the example output in `guides/find-your-contracts.md`. Update all three in the same PR, so the guide and the scanner never point at different snapshots.

```sh
cd path/to/protocol
git switch -c "docs/snapshot-$DATE" origin/main
grep -rl "snapshot-2026-12-11" guides scripts | xargs perl -pi -e "s/snapshot-2026-12-11/snapshot-$DATE/g"
```

In `guides/find-your-contracts.md`, also update the example output from the new `manifest.json`: `exportedAt`, and Base's `snapshotBlock` (`69164774`, in three places). Check the text around the links too: add the dump parts to the guide's table of assets, and change anything that says the indexer is still running. Then nothing should be left from the old snapshot:

```sh
grep -rn "2026-12-11\|69164774" guides scripts AGENTS.md README.md    # should print nothing
git diff
```

Then check that the scanner's default download is the new snapshot. From the protocol branch, run it with no local file and compare each chain's block with the new manifest:

```sh
node scripts/find-contracts.mjs --snapshot --address 0x0000000000000000000000000000000000000001 2>/dev/null \
  | jq -c '.file, .exportedAt, [.chains[] | select(.inSnapshot) | {chainId, snapshotBlock}]'
jq -c '.exported_at, [.chains[] | {chain_id, indexed_through_block}]' "$OUT/manifest.json"
```

The file must be under the new tag, `exportedAt` must match `exported_at`, and every chain's `snapshotBlock` must match its `indexed_through_block`. Check at least one chain that has advanced since 2026-12-11, so an old snapshot can't pass by accident.

## Restore the dump into the explorer's Postgres

From the root of this repository, with the release assets in `$DIR`:

```sh
(cd "$DIR" && shasum -a 256 -c --ignore-missing SHA256SUMS)
docker compose up -d postgres
cat "$DIR"/splits-indexer-*.dump.part-* | docker compose exec -T postgres \
  pg_restore -U explorer -d explorer --clean --if-exists --no-owner --no-privileges
sed -n '/^-- Additions (not in production)/,$p' server/db/schema.sql | docker compose exec -T postgres \
  psql -U explorer -d explorer -v ON_ERROR_STOP=1
docker compose exec -T postgres psql -U explorer -d explorer -c 'analyze'
docker compose up -d --build
```

`--clean --if-exists` replaces the empty tables that `server/db/schema.sql` created when the volume was first made. That drops the two indexes the server adds for paging, so the `sed` line adds them back. To start over, run `docker compose down -v`.

## Differences from the scripts that made `snapshot-2026-12-11`

The scripts were recovered from the session that ran that export. The first commit of this directory holds them exactly as they last ran. Since then:

- `q.sh` reads `DATABASE_URL` instead of a local helper script.
- `gen.py` writes two changes that were made by hand to the published files after export. It leaves the always-empty `parent` column out of `vesting-modules` and `liquid-splits`. And it writes an empty `extra` in `contracts-by-address` as an empty field rather than `""`.
- `validate.py` also takes `RPC_URL_<chain id>`, makes `ALCHEMY_API_KEY` optional, skips chains with no RPC, and prints a summary.
- `RELEASE_NOTES.md` is the text the release was published with. It was edited after the session.
