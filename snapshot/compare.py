import csv, gzip, json, sys, collections
snapf, scriptf = sys.argv[1], sys.argv[2]
js = json.load(open(scriptf)); cid = js["chainId"]; me = js["address"].lower()
def key(contract, typ, role, share, tranche):
    s = "" if share in (None, "") else f"{float(share):.6f}"
    return (contract.lower(), typ, role, s, "" if tranche in (None, "") else str(tranche))
a = collections.Counter(key(r["contract"], r["type"], r["role"], r.get("share"), r.get("tranche")) for r in js["results"] if r["depth"] == 0)
b = collections.Counter()
with gzip.open(snapf, "rt") as f:
    for r in csv.DictReader(f):
        if int(r["chain_id"]) == cid and r["address"] == me:
            tr = dict(kv.split("=", 1) for kv in r["extra"].split(";") if "=" in kv).get("tranche") if r["role"] == "tranche-recipient" else None
            b[key(r["contract"], r["type"], r["role"], r["share"] if r["role"] != "holder" else None, tr)] += 1
# script reports holder balance, not share: compare holder rows without share
a = collections.Counter({(k[0], k[1], k[2], "" if k[2] == "holder" else k[3], k[4]): v for k, v in a.items()})
print(f"chain {cid} address {me}: script {sum(a.values())} rows, snapshot {sum(b.values())} rows, matching {sum((a & b).values())}")
print("toBlock", js.get("toBlock"), "warnings", len(js.get("warnings", [])))
for k in sorted((a - b).elements()): print("  only in script:  ", k)
for k in sorted((b - a).elements()): print("  only in snapshot:", k)
