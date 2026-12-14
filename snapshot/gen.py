# Generates export.sql: one psql session, one repeatable-read read-only snapshot, \copy each file.
# usage: python3 gen.py export.sql WORK_DIR OUT_DIR   (absolute paths; psql writes WORK_DIR/chain_blocks.csv
# and OUT_DIR/*.csv.gz when it runs export.sql)
import sys
OUT = sys.argv[1]
CHAINS = [("mainnet",1),("optimism",10),("bsc",56),("xdai",100),("matic",137),("base",8453),
          ("holesky",17000),("arbitrum-one",42161),("blast",81457),("base-sepolia",84532),
          ("zora",7777777),("sepolia",11155111),("optimism-sepolia",11155420),("zora-sepolia",999999999)]
CM = "cm(chain, chain_id) as (values " + ",".join(f"('{c}',{i})" for c,i in CHAINS) + ")"
CUR = "block_range like '%,)'"
def lb(alias): return f"split_part(substr({alias}.block_range,2),',',1)::bigint"
Z = "'0x0000000000000000000000000000000000000000'"

STYPE = f"""stype as (select s._gs_chain, s.id, a.type as atype,
  case a.type when 'split' then 'splitV1' when 'splitV2' then 'splitV2.0-'||s.distribute_direction
    when 'splitV2o1' then 'splitV2.1-'||s.distribute_direction when 'splitV2o2' then 'splitV2.2-'||s.distribute_direction
    else 'unknown:'||a.type end as t,
  case a.type when 'split' then 'v1' when 'splitV2' then 'v2.0' when 'splitV2o1' then 'v2.1' when 'splitV2o2' then 'v2.2' else a.type end as version,
  lower(s.controller) controller, lower(s.new_potential_controller) new_potential_controller, s.distributor_fee,
  s.distributions_paused, s.distribute_direction, lower(s.creator) creator, s.salt, s.parent_entity_type, {lb('s')} since_block
  from splits s join accounts a on a.id=s.id and a._gs_chain=s._gs_chain and a.{CUR} where s.{CUR})"""
REC = f"""rec as (select r._gs_chain, r.split, r.idx, lower(r.account) account, r.ownership, {lb('r')} since_block
  from split_recipients r where r.{CUR}),
tot as (select _gs_chain, split, sum(ownership) total, count(*) n from rec group by 1,2)"""
def share(own, total): return f"trim_scale(round({own}::numeric/nullif({total},0), 12))"
def parent(col): return f"case when coalesce({col},'')<>'' then ';parent='||{col} else '' end"

queries = {}

queries["contracts-by-address"] = f"""with {CM}, {STYPE}, {REC}
select chain_id, chain, contract, type, address, role, share, nullif(extra, '') extra from (
 select cm.chain_id, cm.chain, st.id contract, st.t type, rec.account address, 'recipient' role,
   {share('rec.ownership', "case when st.atype='split' then 1000000 else tot.total end")} share,
   'idx='||rec.idx||';allocation='||rec.ownership||';total='||(case when st.atype='split' then 1000000 else tot.total end)||{parent('st.parent_entity_type')} extra, rec.idx k
 from rec join stype st on st._gs_chain=rec._gs_chain and st.id=rec.split join tot on tot._gs_chain=rec._gs_chain and tot.split=rec.split join cm on cm.chain=rec._gs_chain
 union all
 select cm.chain_id, cm.chain, st.id, st.t, st.controller, case when st.atype='split' then 'controller' else 'owner' end, null,
   ltrim({parent('st.parent_entity_type')},';'), 0
 from stype st join cm on cm.chain=st._gs_chain where st.controller<>{Z}
 union all
 select cm.chain_id, cm.chain, t.account, 'waterfall', lower(t.recipient), 'tranche-recipient', null,
   'tranche='||split_part(t.id,'-',2)||{parent('w.parent_entity_type')}, split_part(t.id,'-',2)::int
 from waterfall_tranches t left join waterfall_modules w on w._gs_chain=t._gs_chain and w.id=t.account and w.{CUR} join cm on cm.chain=t._gs_chain where t.{CUR}
 union all
 select cm.chain_id, cm.chain, w.id, 'waterfall', lower(w.non_waterfall_recipient), 'non-waterfall-recipient', null, ltrim({parent('w.parent_entity_type')},';'), 0
 from waterfall_modules w join cm on cm.chain=w._gs_chain where w.{CUR} and w.non_waterfall_recipient<>{Z}
 union all
 select cm.chain_id, cm.chain, s.id, 'swapper', lower(s.beneficiary), 'beneficiary', null, ltrim({parent('s.parent_entity_type')},';'), 0
 from swappers s join cm on cm.chain=s._gs_chain where s.{CUR}
 union all
 select cm.chain_id, cm.chain, s.id, 'swapper', lower(s.owner), 'owner', null, ltrim({parent('s.parent_entity_type')},';'), 0
 from swappers s join cm on cm.chain=s._gs_chain where s.{CUR} and s.owner<>{Z}
 union all
 select cm.chain_id, cm.chain, p.id, 'passThroughWallet', lower(p.pass_through_account), 'pass-through', null, ltrim({parent('p.parent_entity_type')},';'), 0
 from pass_through_wallets p join cm on cm.chain=p._gs_chain where p.{CUR}
 union all
 select cm.chain_id, cm.chain, p.id, 'passThroughWallet', lower(p.owner), 'owner', null, ltrim({parent('p.parent_entity_type')},';'), 0
 from pass_through_wallets p join cm on cm.chain=p._gs_chain where p.{CUR} and p.owner<>{Z}
 union all
 select cm.chain_id, cm.chain, v.id, 'vesting', lower(v.beneficiary), 'beneficiary', null, ltrim({parent('v.parent_entity_type')},';'), 0
 from vesting_modules v join cm on cm.chain=v._gs_chain where v.{CUR}
 union all
 select cm.chain_id, cm.chain, l.id, 'liquidSplit', lower(h.account), 'holder', {share('h.ownership', 1000000)},
   'ownership='||h.ownership||';split='||lower(l.split)||case when not l.is_factory_generated then ';not_factory_generated' else '' end, 0
 from holders h join liquid_splits l on l._gs_chain=h._gs_chain and l.id=h.liquid_split and l.{CUR} join cm on cm.chain=h._gs_chain where h.{CUR} and h.ownership>0
) x order by chain_id, contract, role, k, address"""

queries["splits"] = f"""with {CM}, {STYPE}, {REC}
select cm.chain_id, cm.chain, st.id split, st.version, st.t type, st.distribute_direction, st.controller, st.new_potential_controller,
  st.distributor_fee, case when st.atype='split' then 1000000 else tot.total end total_allocation, coalesce(tot.n,0) recipient_count,
  st.distributions_paused paused, st.creator, st.salt, st.parent_entity_type parent, st.since_block
from stype st join cm on cm.chain=st._gs_chain left join tot on tot._gs_chain=st._gs_chain and tot.split=st.id
order by cm.chain_id, st.id"""

queries["split-recipients"] = f"""with {CM}, {STYPE}, {REC}
select cm.chain_id, cm.chain, rec.split, st.t type, rec.idx, rec.account recipient, rec.ownership allocation,
  case when st.atype='split' then 1000000 else tot.total end total_allocation,
  {share('rec.ownership', "case when st.atype='split' then 1000000 else tot.total end")} share, rec.since_block
from rec join stype st on st._gs_chain=rec._gs_chain and st.id=rec.split join tot on tot._gs_chain=rec._gs_chain and tot.split=rec.split join cm on cm.chain=rec._gs_chain
order by cm.chain_id, rec.split, rec.idx"""

queries["waterfalls"] = f"""with {CM}
select cm.chain_id, cm.chain, w.id waterfall, lower(w.token) token, lower(w.non_waterfall_recipient) non_waterfall_recipient,
  w.total_claimed_amount, w.parent_entity_type parent, {lb('w')} since_block
from waterfall_modules w join cm on cm.chain=w._gs_chain where w.{CUR} order by cm.chain_id, w.id"""

queries["waterfall-tranches"] = f"""with {CM}
select cm.chain_id, cm.chain, t.account waterfall, split_part(t.id,'-',2)::int tranche, lower(t.recipient) recipient,
  t.start_amount, t.size, t.claimed_amount, {lb('t')} since_block
from waterfall_tranches t join cm on cm.chain=t._gs_chain where t.{CUR} order by cm.chain_id, t.account, 4"""

queries["swappers"] = f"""with {CM}
select cm.chain_id, cm.chain, s.id swapper, lower(s.owner) owner, lower(s.beneficiary) beneficiary, lower(s.token_to_beneficiary) token_to_beneficiary,
  s.paused, s.default_scaled_offer_factor, lower(s.oracle) oracle, s.parent_entity_type parent, {lb('s')} since_block
from swappers s join cm on cm.chain=s._gs_chain where s.{CUR} order by cm.chain_id, s.id"""

queries["pass-through-wallets"] = f"""with {CM}
select cm.chain_id, cm.chain, p.id pass_through_wallet, lower(p.owner) owner, lower(p.pass_through_account) pass_through,
  p.paused, p.parent_entity_type parent, {lb('p')} since_block
from pass_through_wallets p join cm on cm.chain=p._gs_chain where p.{CUR} order by cm.chain_id, p.id"""

queries["vesting-modules"] = f"""with {CM}
select cm.chain_id, cm.chain, v.id vesting_module, lower(v.beneficiary) beneficiary, v.vesting_period, {lb('v')} since_block
from vesting_modules v join cm on cm.chain=v._gs_chain where v.{CUR} order by cm.chain_id, v.id"""

queries["vesting-streams"] = f"""with {CM}
select cm.chain_id, cm.chain, v.account vesting_module, v.stream_id, lower(v.token) token, v.total_amount, v.start_time, v.claimed_amount, {lb('v')} since_block
from vesting_streams v join cm on cm.chain=v._gs_chain where v.{CUR} order by cm.chain_id, v.account, v.stream_id"""

queries["liquid-splits"] = f"""with {CM}
select cm.chain_id, cm.chain, l.id liquid_split, lower(l.split) split, l.distributor_fee, l.is_factory_generated, {lb('l')} since_block
from liquid_splits l join cm on cm.chain=l._gs_chain where l.{CUR} order by cm.chain_id, l.id"""

queries["liquid-split-holders"] = f"""with {CM}
select cm.chain_id, cm.chain, h.liquid_split, lower(h.account) holder, h.ownership, {share('h.ownership', 1000000)} share, {lb('h')} since_block
from holders h join cm on cm.chain=h._gs_chain where h.{CUR} and h.ownership>0 order by cm.chain_id, h.liquid_split, h.ownership desc, h.account"""

# Per-chain block stats over the exported tables (max lower bound of current rows) plus the indexer's last tx block.
tabs = ["splits","split_recipients","waterfall_modules","waterfall_tranches","swappers","pass_through_wallets",
        "vesting_modules","vesting_streams","liquid_splits","holders","accounts"]
union = " union all ".join(f"select _gs_chain, max({lb('x')}) b from {t} x where x.{CUR} group by 1" for t in tabs)
queries["_chain_blocks"] = f"""with {CM}, u as ({union}), t as (select _gs_chain, max(block) b from transactions group by 1),
  all_chains as (select distinct _gs_chain from accounts)
select ac._gs_chain chain, cm.chain_id, (select max(b) from u where u._gs_chain=ac._gs_chain) max_state_block, t.b max_tx_block
from all_chains ac left join cm on cm.chain=ac._gs_chain left join t on t._gs_chain=ac._gs_chain order by cm.chain_id"""

with open(OUT, "w") as f:
    f.write("\\set ON_ERROR_STOP on\nbegin isolation level repeatable read read only;\nselect now() at time zone 'utc' as snapshot_db_time \\gset\n\\echo :snapshot_db_time\n")
    for name, q in queries.items():
        one = " ".join(q.split())
        if name.startswith("_"):
            f.write(f"\\copy ({one}) to '{sys.argv[2]}/{name[1:]}.csv' with csv header\n")
        else:
            f.write(f"\\copy ({one}) to program 'gzip -n -9 > {sys.argv[3]}/{name}.csv.gz' with csv header\n")
        f.write(f"\\echo done {name}\n")
    f.write("commit;\n")
