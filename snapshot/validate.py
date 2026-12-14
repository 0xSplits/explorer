# Rebuild split hashes from the snapshot and compare with chain state (latest and at indexed_through_block).
# usage: python3 validate.py OUT_DIR validation.json WORK_DIR/chain_blocks.csv   (needs Foundry's cast)
# RPC: RPC_URL_<chain id> if set, else Alchemy with ALCHEMY_API_KEY (Zora: its public RPC). Chains with
# neither are skipped. The check at indexed_through_block needs an archive node.
# Env: ONLY=<chain id> checks one chain; RECENT=<n> checks the n most recently changed splits per chain.
import csv, gzip, os, random, subprocess, sys, json
SNAP = sys.argv[1]; OUT = sys.argv[2]
KEY = os.environ.get("ALCHEMY_API_KEY", "")
SLUG = {1: "eth-mainnet", 8453: "base-mainnet", 10: "opt-mainnet", 42161: "arb-mainnet", 137: "polygon-mainnet", 7777777: "zora-mainnet"}
SPLITMAIN = "0x2ed6c4B5dA6378c7897AC67Ba9e43102Feb694EE"
blocks = {r["chain_id"]: int(r["max_state_block"]) for r in csv.DictReader(open(sys.argv[3]))}

def rpc(cid):
    if os.environ.get(f"RPC_URL_{cid}"): return os.environ[f"RPC_URL_{cid}"]
    if cid == 7777777: return "https://rpc.zora.energy"
    return f"https://{SLUG[cid]}.g.alchemy.com/v2/{KEY}" if KEY else None
SECRETS = [v for v in [KEY] + [os.environ.get(f"RPC_URL_{c}", "") for c in SLUG] if v]
def cast(*args):
    p = subprocess.run(["cast", *args], capture_output=True, text=True)
    out = p.stdout + p.stderr
    for v in SECRETS: out = out.replace(v, "<secret>")
    out = out.strip()
    return out if p.returncode == 0 else "ERR " + out[:200]

splits = {}
with gzip.open(f"{SNAP}/splits.csv.gz", "rt") as f:
    for r in csv.DictReader(f):
        if int(r["chain_id"]) in SLUG: splits[(int(r["chain_id"]), r["split"])] = r
rng = random.Random(20261211)
by = {}
for k, r in splits.items(): by.setdefault((k[0], r["version"]), []).append(k)
sample = []
for cid in SLUG:
    v1 = by.get((cid, "v1"), []); v2 = [k for v in ("v2.0", "v2.1", "v2.2") for k in by.get((cid, v), [])]
    n1 = 13 if cid == 1 else 3
    sample += rng.sample(v1, min(n1, len(v1)))
    # spread v2 picks across versions
    for v in ("v2.0", "v2.1", "v2.2"):
        lst = by.get((cid, v), [])
        sample += rng.sample(lst, min(2 if cid != 1 else 3, len(lst)))
if os.environ.get("RECENT"):
    sample = []
    for cid in SLUG:
        ks = sorted([k for k in splits if k[0] == cid], key=lambda k: -int(splits[k]["since_block"]))
        sample += ks[:int(os.environ["RECENT"])]
want = set(sample); recips = {k: [] for k in sample}
with gzip.open(f"{SNAP}/split-recipients.csv.gz", "rt") as f:
    for r in csv.DictReader(f):
        k = (int(r["chain_id"]), r["split"])
        if k in want: recips[k].append(r)
results = []
ONLY = os.environ.get("ONLY")
for k in sample:
    if ONLY and str(k[0]) != ONLY: continue
    if not rpc(k[0]): continue
    cid, split = k; s = splits[k]; rs = sorted(recips[k], key=lambda r: int(r["idx"]))
    accts = [r["recipient"] for r in rs]; allocs = [r["allocation"] for r in rs]
    fee = int(s["distributor_fee"])
    if s["version"] == "v1":
        packed = "".join(a[2:].rjust(64, "0") for a in accts) + "".join(format(int(x), "064x") for x in allocs) + format(fee, "08x")
        mine = cast("keccak", "0x" + packed)
        call = lambda blk: cast("call", SPLITMAIN, "getHash(address)(bytes32)", split, "--rpc-url", rpc(cid), *(["--block", str(blk)] if blk else []))
    else:
        enc = cast("abi-encode", "f((address[],uint256[],uint256,uint16))", f"([{','.join(accts)}],[{','.join(allocs)}],{s['total_allocation']},{fee})")
        mine = cast("keccak", enc)
        call = lambda blk: cast("call", split, "splitHash()(bytes32)", "--rpc-url", rpc(cid), *(["--block", str(blk)] if blk else []))
    at_latest = call(None); at_snap = call(blocks[str(cid)])
    extra = ""
    if s["version"] in ("v2.1", "v2.2"): extra = cast("call", split, "updateBlockNumber()(uint256)", "--rpc-url", rpc(cid))
    res = dict(chain_id=cid, split=split, version=s["version"], type=s["type"], n=len(rs), since_block=s["since_block"],
               match_latest=(mine == at_latest), match_at_snapshot_block=(mine == at_snap), update_block=extra,
               detail="" if mine == at_latest else f"mine={mine} latest={at_latest} snap={at_snap}")
    results.append(res); print(json.dumps(res), flush=True)
json.dump(results, open(OUT, "w"), indent=1)
skipped = sorted({cid for cid in SLUG if not rpc(cid)})
print(f"{sum(r['match_latest'] for r in results)} of {len(results)} match at latest, "
      f"{sum(r['match_at_snapshot_block'] for r in results)} at indexed_through_block"
      + (f"; skipped chains without an RPC: {skipped}" if skipped else ""), file=sys.stderr)
