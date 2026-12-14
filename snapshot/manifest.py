import csv, gzip, json, os, sys
SNAP, WORK = sys.argv[1], sys.argv[2]
NAMES = {1: "Ethereum", 10: "Optimism", 56: "BNB Smart Chain", 100: "Gnosis", 137: "Polygon", 8453: "Base", 17000: "Holesky",
         42161: "Arbitrum One", 81457: "Blast", 84532: "Base Sepolia", 7777777: "Zora", 11155111: "Sepolia",
         11155420: "Optimism Sepolia", 999999999: "Zora Sepolia"}
CH = "chain_id: EVM chain ID. chain: the indexer's network name (mainnet, base, matic, xdai, arbitrum-one, ...)."
SB = "since_block: block of the last change to this row (the indexer row's starting block)."
COLS = {
 "contracts-by-address.csv.gz": {
  "chain_id": "EVM chain ID.", "chain": "Indexer network name.",
  "contract": "The Splits contract.",
  "type": "splitV1; splitV2.0-push, splitV2.0-pull, splitV2.1-push, splitV2.1-pull, splitV2.2-push, splitV2.2-pull; waterfall; swapper; passThroughWallet; vesting; liquidSplit. Same names as scripts/find-contracts.mjs.",
  "address": "The address that has the role in the contract.",
  "role": "recipient, controller (v1), owner (v2, swapper, pass-through wallet), tranche-recipient, non-waterfall-recipient, beneficiary (swapper, vesting), pass-through, holder (liquid split). Same names as scripts/find-contracts.mjs.",
  "share": "recipient: allocation / total allocation, as a fraction (0.3 = 30%). holder: ownership / 1e6. Empty for other roles.",
  "extra": "Semicolon-separated details. recipient: idx (position in the recipient list), allocation, total. tranche-recipient: tranche (index from 0). holder: ownership (out of 1e6), split (the liquid split's v1 split), not_factory_generated. Any role: parent=liquidSplit|diversifier|recoup when the contract was made as part of one."},
 "splits.csv.gz": {
  "split": "Split address.", "version": "v1, v2.0, v2.1 or v2.2.", "type": "As in contracts-by-address.",
  "distribute_direction": "push or pull. v1 splits are pull (balances are withdrawn from SplitMain).",
  "controller": "v1: controller; v2: owner. Zero address means immutable.",
  "new_potential_controller": "v1 only: pending controller from transferControl, not yet accepted. Zero if none.",
  "distributor_fee": "v1 distributorFee or v2 distributionIncentive, out of 1e6.",
  "total_allocation": "v1: 1000000. v2: sum of current recipient allocations (equals the onchain totalAllocation).",
  "recipient_count": "Number of current recipients.", "paused": "v2 distributions paused.",
  "creator": "v2 creator from SplitCreated (zero for v1).", "salt": "v2 salt if created deterministically.",
  "parent": "liquidSplit, diversifier or recoup if the split was made as part of one; else empty."},
 "split-recipients.csv.gz": {
  "split": "Split address.", "type": "As in contracts-by-address.", "idx": "Position in the recipient list, from 0. Onchain order.",
  "recipient": "Recipient address.", "allocation": "Raw allocation (v1 percentAllocation out of 1e6; v2 allocation).",
  "total_allocation": "v1: 1000000. v2: the split's totalAllocation.", "share": "allocation / total_allocation."},
 "waterfalls.csv.gz": {
  "waterfall": "Waterfall module address.", "token": "Token it waterfalls (0x0 = native token).",
  "non_waterfall_recipient": "Receives tokens other than `token`. Zero means the last tranche's recipient gets them.",
  "total_claimed_amount": "Total of `token` paid out so far.", "parent": "recoup if made by Recoup."},
 "waterfall-tranches.csv.gz": {
  "waterfall": "Waterfall module address.", "tranche": "Index from 0.", "recipient": "Tranche recipient.",
  "start_amount": "Cumulative amount at which the tranche starts.", "size": "Tranche size; empty for the last (residual) tranche.",
  "claimed_amount": "Amount paid to the tranche so far."},
 "swappers.csv.gz": {
  "swapper": "Swapper address.", "owner": "Owner.", "beneficiary": "Receives the output token.", "token_to_beneficiary": "Output token (0x0 = native).",
  "paused": "Paused.", "default_scaled_offer_factor": "Default scaledOfferFactor (1e6 = no discount or premium).", "oracle": "Oracle address.",
  "parent": "diversifier if made by a diversifier."},
 "pass-through-wallets.csv.gz": {
  "pass_through_wallet": "Pass-through wallet address.", "owner": "Owner.", "pass_through": "Where it forwards funds.", "paused": "Paused.",
  "parent": "diversifier if made by a diversifier."},
 "vesting-modules.csv.gz": {
  "vesting_module": "Vesting module address.", "beneficiary": "Beneficiary.", "vesting_period": "Vesting period in seconds."},
 "vesting-streams.csv.gz": {
  "vesting_module": "Vesting module address.", "stream_id": "Stream ID.", "token": "Token (0x0 = native).", "total_amount": "Amount vesting in the stream.",
  "start_time": "Unix start time.", "claimed_amount": "Released so far."},
 "liquid-splits.csv.gz": {
  "liquid_split": "Liquid split address.", "split": "The v1 split it controls.", "distributor_fee": "Out of 1e6.",
  "is_factory_generated": "t if made by LiquidSplitFactory.", "parent": "Unused; empty."},
 "liquid-split-holders.csv.gz": {
  "liquid_split": "Liquid split address.", "holder": "Token holder.", "ownership": "Holder's share out of 1e6 (the indexer's scaling of the token balance).",
  "share": "ownership / 1e6."},
}
for f, d in COLS.items():
    if f != "contracts-by-address.csv.gz":
        d.update({"chain_id": "EVM chain ID.", "chain": "Indexer network name."})
        d["since_block"] = "Block of the last change to this row: the start of the indexer row's block range."
files = {}
for f in sorted(os.listdir(SNAP)):
    if not f.endswith(".csv.gz"): continue
    with gzip.open(os.path.join(SNAP, f), "rt") as fh:
        r = csv.reader(fh); header = next(r); n = sum(1 for _ in r)
    desc = COLS[f]
    missing = [c for c in header if c not in desc]; assert not missing, (f, missing)
    files[f] = {"rows": n, "bytes": os.path.getsize(os.path.join(SNAP, f)), "columns": {c: desc[c] for c in header}}
chains = []
for r in csv.DictReader(open(os.path.join(WORK, "chain_blocks.csv"))):
    cid = int(r["chain_id"])
    chains.append({"chain_id": cid, "name": NAMES[cid], "indexer_network": r["chain"], "indexed_through_block": int(r["max_state_block"])})
t = open(os.path.join(WORK, "snapshot_db_time.txt")).read().strip()
m = {
 "description": "Current state of every Splits contract the hosted Splits indexer tracked, exported once before it was shut down.",
 "exported_at": t.replace(" ", "T")[:19] + "Z",
 "notes": [
  "All files are gzipped CSV with a header row. Addresses are lowercase hex.",
  "Only current state: one row per live entity as of the export, no history and no balances or earnings.",
  "indexed_through_block is the last block in which the indexer recorded a change on that chain; the indexer does not expose its head block. Anything that changed after it is not here. Run scripts/find-contracts.mjs in the protocol repo for the current state.",
  "contracts-by-address leaves out zero-address owners, controllers and non-waterfall recipients (they mean none).",
  "Chains the indexer never covered are not included.",
 "Known gap: on Ethereum the indexer lost the module rows of two waterfalls, 0x74154e3b16f1a6a6caf14647d27d6fcf4da55ff4 and 0x39a7e25f0eea8b257fe1a901f8c68cc2a693fca8. Their remaining tranches are in waterfall-tranches and contracts-by-address, but they are missing from waterfalls, and tranche 0 of 0x74154e3b... is missing. Read them from the chain (getTranches(), nonWaterfallRecipient()).",
 ],
 "chains": chains,
 "files": files,
}
json.dump(m, open(os.path.join(SNAP, "manifest.json"), "w"), indent=2)
print(json.dumps({k: v["rows"] for k, v in files.items()}, indent=1))
