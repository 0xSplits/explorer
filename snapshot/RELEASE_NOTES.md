# Splits indexer snapshot (2026-12-11)

The last state of the hosted Splits indexer, exported on 2026-12-11 at 21:36 UTC before it was shut down. It lists every Splits contract the indexer tracked and who is in each one: split recipients, owners and controllers, waterfall tranche recipients, swapper and vesting beneficiaries, pass-through wallets and liquid split holders. It is current state only, with no history and no balances or earnings.

It covers 14 chains, including ones Splits no longer supports (Blast, Holesky) and Ethereum mainnet v1 splits, whose recipients are not in event logs. `manifest.json` lists each chain with its `indexed_through_block`, the last block in which the indexer recorded a change there.

This is a backup and a shortcut. For the current state of any contract, use [`scripts/find-contracts.mjs`](https://github.com/0xSplits/protocol/blob/main/scripts/find-contracts.mjs) or read the contracts directly. See [guides/snapshot.md](https://github.com/0xSplits/protocol/blob/main/guides/snapshot.md) for the column reference.

## Files

| File | Rows | What |
|---|---|---|
| `contracts-by-address.csv.gz` | 1,321,769 | One row per (chain, contract, address, role). Start here. |
| `splits.csv.gz` | 259,635 | v1 and v2 splits: version, push/pull, controller or owner, fee. |
| `split-recipients.csv.gz` | 1,094,016 | Recipients of each split, in onchain order, with allocation and share. |
| `waterfalls.csv.gz`, `waterfall-tranches.csv.gz` | 365, 863 | Waterfall modules and their tranches. |
| `swappers.csv.gz` | 6,474 | Swappers: owner, beneficiary, output token. |
| `pass-through-wallets.csv.gz` | 587 | Pass-through wallets: owner and destination. |
| `vesting-modules.csv.gz`, `vesting-streams.csv.gz` | 37,009, 1,661 | Vesting modules and their streams. |
| `liquid-splits.csv.gz`, `liquid-split-holders.csv.gz` | 381, 1,621 | Liquid splits and their holders. |
| `manifest.json` | | Export time, chains and blocks, row counts, column descriptions. |
| `SHA256SUMS` | | Checksums. Check with `shasum -a 256 -c SHA256SUMS`. |

Addresses are lowercase.

## Find your contracts

```sh
zgrep -i 0xYourAddress contracts-by-address.csv.gz
```

```sh
duckdb -c "select chain_id, chain, contract, type, role, share from 'contracts-by-address.csv.gz' where address = lower('0xYourAddress') order by chain_id"
```

`zgrep` also matches rows where your address is the contract. The duckdb query matches the `address` column only.

## Caveat

Anything that changed after a chain's `indexed_through_block` is not here: new splits, updated recipients, new owners. To catch it, run `scripts/find-contracts.mjs` on that chain (it scans from each factory's deploy block to the latest block).

One known gap: the indexer lost two Ethereum waterfalls' module rows. `manifest.json` lists them.
