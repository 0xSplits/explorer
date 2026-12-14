-- =============================================================================
-- RECONSTRUCTED SCHEMA. NOT THE PRODUCTION DDL.
--
-- The hosted Splits API read a Postgres database that a Goldsky Mirror
-- pipeline filled from the Splits subgraph. Goldsky created those tables
-- itself, so no CREATE TABLE statements were ever written down. This file
-- rebuilds them from:
--   * the subgraph schema (one table per entity, plural snake_case names,
--     subgraph field names in snake_case as columns),
--   * the column types the server code expects, and
--   * the index migrations that were applied to the production database.
--
-- Known guesses:
--   * Types follow the usual subgraph mapping: ID, String and entity
--     references -> text, BigInt -> numeric, Int -> integer,
--     Boolean -> boolean, Bytes -> bytea, enums -> text, lists -> text[].
--   * Goldsky metadata columns: vid, block_range, _gs_chain, _gs_gid. The
--     server only relies on _gs_chain everywhere, _gs_gid for ordering events,
--     and block_range (compared as text) on split_recipients, holders and
--     swapper_pair_overrides. Primary keys and NOT NULL constraints are
--     assumptions.
--   * One row per (id, _gs_chain). block_range is "[start,)" while an entity
--     is live and "[start,end)" once the subgraph removed it.
--
-- If a dump of the production database is published, replace this file with
-- its DDL.
--
-- _gs_chain holds the Goldsky network name, not the chain id:
--   mainnet, optimism, matic, base, zora, bsc, xdai, arbitrum-one,
--   sepolia, base-sepolia, optimism-sepolia, zora-sepolia
-- All addresses and ids are lowercase.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Accounts and contracts
-- -----------------------------------------------------------------------------

CREATE TABLE accounts (
  vid             bigint,
  block_range     text    NOT NULL DEFAULT '[0,)',
  id              text    NOT NULL,
  -- user, split, splitV2, splitV2o1, splitV2o2, vesting, waterfall,
  -- liquidSplit, swapper, passThroughWallet
  type            text    NOT NULL,
  created_block   integer NOT NULL,
  latest_block    integer NOT NULL,
  latest_activity numeric NOT NULL,
  _gs_chain       text    NOT NULL,
  _gs_gid         text    PRIMARY KEY
);

CREATE TABLE basic_contracts (
  vid                bigint,
  block_range        text NOT NULL DEFAULT '[0,)',
  id                 text NOT NULL,
  account            text NOT NULL,
  parent_entity_type text,
  _gs_chain          text NOT NULL,
  _gs_gid            text PRIMARY KEY
);

-- Splits v1 (SplitMain) and v2 (push/pull split wallets).
CREATE TABLE splits (
  vid                      bigint,
  block_range              text    NOT NULL DEFAULT '[0,)',
  id                       text    NOT NULL,
  account                  text    NOT NULL,
  -- liquidSplit, recoup, diversifier
  parent_entity_type       text,
  controller               text    NOT NULL,
  -- Scaled by 1e6 (PERCENTAGE_SCALE).
  distributor_fee          numeric NOT NULL,
  new_potential_controller text    NOT NULL,
  distributions_paused     boolean NOT NULL,
  -- push or pull
  distribute_direction     text    NOT NULL,
  creator                  text    NOT NULL,
  salt                     text,
  _gs_chain                text    NOT NULL,
  _gs_gid                  text    PRIMARY KEY
);

-- id: ${splitId}-${accountId}-${idx}
CREATE TABLE split_recipients (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  split       text    NOT NULL,
  idx         numeric NOT NULL,
  account     text    NOT NULL,
  -- Scaled by 1e6.
  ownership   numeric NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

CREATE TABLE vesting_modules (
  vid                bigint,
  block_range        text    NOT NULL DEFAULT '[0,)',
  id                 text    NOT NULL,
  account            text    NOT NULL,
  parent_entity_type text,
  vesting_period     numeric NOT NULL,
  beneficiary        text    NOT NULL,
  _gs_chain          text    NOT NULL,
  _gs_gid            text    PRIMARY KEY
);

-- id: ${vestingId}-${streamId}
CREATE TABLE vesting_streams (
  vid            bigint,
  block_range    text    NOT NULL DEFAULT '[0,)',
  id             text    NOT NULL,
  stream_id      numeric NOT NULL,
  token          text    NOT NULL,
  total_amount   numeric NOT NULL,
  start_time     numeric NOT NULL,
  account        text    NOT NULL,
  claimed_amount numeric NOT NULL,
  _gs_chain      text    NOT NULL,
  _gs_gid        text    PRIMARY KEY
);

CREATE TABLE waterfall_modules (
  vid                     bigint,
  block_range             text    NOT NULL DEFAULT '[0,)',
  id                      text    NOT NULL,
  account                 text    NOT NULL,
  parent_entity_type      text,
  token                   text    NOT NULL,
  total_claimed_amount    numeric NOT NULL,
  non_waterfall_recipient text    NOT NULL,
  _gs_chain               text    NOT NULL,
  _gs_gid                 text    PRIMARY KEY
);

-- id: ${waterfallId}-${trancheId}. size is null for the residual tranche.
CREATE TABLE waterfall_tranches (
  vid            bigint,
  block_range    text    NOT NULL DEFAULT '[0,)',
  id             text    NOT NULL,
  account        text    NOT NULL,
  start_amount   numeric NOT NULL,
  size           numeric,
  claimed_amount numeric NOT NULL,
  recipient      text    NOT NULL,
  _gs_chain      text    NOT NULL,
  _gs_gid        text    PRIMARY KEY
);

CREATE TABLE liquid_splits (
  vid                  bigint,
  block_range          text    NOT NULL DEFAULT '[0,)',
  id                   text    NOT NULL,
  account              text    NOT NULL,
  parent_entity_type   text,
  distributor_fee      numeric NOT NULL,
  split                text    NOT NULL,
  is_factory_generated boolean NOT NULL,
  _gs_chain            text    NOT NULL,
  _gs_gid              text    PRIMARY KEY
);

-- id: ${liquidSplitId}-${accountId}
CREATE TABLE holders (
  vid          bigint,
  block_range  text    NOT NULL DEFAULT '[0,)',
  id           text    NOT NULL,
  liquid_split text    NOT NULL,
  account      text    NOT NULL,
  ownership    numeric NOT NULL,
  _gs_chain    text    NOT NULL,
  _gs_gid      text    PRIMARY KEY
);

CREATE TABLE swappers (
  vid                         bigint,
  block_range                 text    NOT NULL DEFAULT '[0,)',
  id                          text    NOT NULL,
  account                     text    NOT NULL,
  parent_entity_type          text,
  owner                       text    NOT NULL,
  paused                      boolean NOT NULL,
  beneficiary                 text    NOT NULL,
  token_to_beneficiary        text    NOT NULL,
  default_scaled_offer_factor numeric NOT NULL,
  oracle                      text    NOT NULL,
  _gs_chain                   text    NOT NULL,
  _gs_gid                     text    PRIMARY KEY
);

-- id: ${swapperId}-${inputTokenId}-${outputTokenId}
CREATE TABLE swap_balances (
  vid           bigint,
  block_range   text    NOT NULL DEFAULT '[0,)',
  id            text    NOT NULL,
  swapper       text    NOT NULL,
  input_token   text    NOT NULL,
  input_amount  numeric NOT NULL,
  output_token  text    NOT NULL,
  output_amount numeric NOT NULL,
  _gs_chain     text    NOT NULL,
  _gs_gid       text    PRIMARY KEY
);

-- id: ${swapperId}-${base}-${quote}
CREATE TABLE swapper_pair_overrides (
  vid                 bigint,
  block_range         text    NOT NULL DEFAULT '[0,)',
  id                  text    NOT NULL,
  swapper             text    NOT NULL,
  base                text    NOT NULL,
  quote               text    NOT NULL,
  scaled_offer_factor numeric NOT NULL,
  _gs_chain           text    NOT NULL,
  _gs_gid             text    PRIMARY KEY
);

CREATE TABLE pass_through_wallets (
  vid                  bigint,
  block_range          text    NOT NULL DEFAULT '[0,)',
  id                   text    NOT NULL,
  account              text    NOT NULL,
  parent_entity_type   text,
  owner                text    NOT NULL,
  paused               boolean NOT NULL,
  pass_through_account text    NOT NULL,
  _gs_chain            text    NOT NULL,
  _gs_gid              text    PRIMARY KEY
);

-- id: ${passThroughWalletId}-${inputTokenId}
CREATE TABLE pass_through_wallet_swap_balances (
  vid                 bigint,
  block_range         text    NOT NULL DEFAULT '[0,)',
  id                  text    NOT NULL,
  input_token         text    NOT NULL,
  input_amount        numeric NOT NULL,
  pass_through_wallet text    NOT NULL,
  _gs_chain           text    NOT NULL,
  _gs_gid             text    PRIMARY KEY
);

-- id: ${passThroughWalletSwapBalanceId}-${tokenId}
CREATE TABLE pass_through_wallet_swap_balance_outputs (
  vid                              bigint,
  block_range                      text    NOT NULL DEFAULT '[0,)',
  id                               text    NOT NULL,
  token                            text    NOT NULL,
  amount                           numeric NOT NULL,
  pass_through_wallet_swap_balance text    NOT NULL,
  _gs_chain                        text    NOT NULL,
  _gs_gid                          text    PRIMARY KEY
);

CREATE TABLE warehouse_withdraw_configs (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  account     text    NOT NULL,
  incentive   numeric NOT NULL,
  paused      boolean NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- -----------------------------------------------------------------------------
-- Tokens, transactions, balances
-- -----------------------------------------------------------------------------

-- Native token rows use the zero address and have no symbol or decimals; the
-- server fills those in from the chain's native currency.
CREATE TABLE tokens (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  symbol      text,
  decimals    integer,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- id: transaction hash
CREATE TABLE transactions (
  vid                 bigint,
  block_range         text NOT NULL DEFAULT '[0,)',
  id                  text NOT NULL,
  distribution_events text[],
  set_split_events    text[],
  withdraw_events     text[],
  _gs_chain           text NOT NULL,
  _gs_gid             text PRIMARY KEY
);

-- id: d-${accountId}-${tokenId}
CREATE TABLE token_distributions (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  amount      numeric NOT NULL,
  token       text    NOT NULL,
  account     text    NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- Balances an account holds inside a contract (SplitMain, the Warehouse).
-- id: b-${contractId}-${token}-${account}
CREATE TABLE contract_account_balances (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  token       text    NOT NULL,
  amount      numeric NOT NULL,
  account     text    NOT NULL,
  contract    text    NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- id: d-${contractId}-${token}-${account}. Not read by the server.
CREATE TABLE contract_account_deposits (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  token       text    NOT NULL,
  amount      numeric NOT NULL,
  account     text    NOT NULL,
  contract    text    NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- id: w-${contractId}-${token}-${account}
CREATE TABLE contract_account_withdrawals (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  token       text    NOT NULL,
  amount      numeric NOT NULL,
  account     text    NOT NULL,
  contract    text    NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- id: e-${contractId}-${token}-${account}
CREATE TABLE contract_account_earnings (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  token       text    NOT NULL,
  amount      numeric NOT NULL,
  account     text    NOT NULL,
  contract    text    NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- -----------------------------------------------------------------------------
-- Oracles
-- -----------------------------------------------------------------------------

CREATE TABLE uniswap_v3twap_oracles (
  vid             bigint,
  block_range     text    NOT NULL DEFAULT '[0,)',
  id              text    NOT NULL,
  -- uniswapV3TWAP
  type            text    NOT NULL,
  created_block   integer,
  latest_block    integer,
  latest_activity numeric,
  owner           text,
  paused          boolean,
  default_period  numeric,
  _gs_chain       text    NOT NULL,
  _gs_gid         text    PRIMARY KEY
);

-- id: ${oracleId}-${base}-${quote}
CREATE TABLE uniswap_v3twap_pair_details (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  oracle      text    NOT NULL,
  base        text    NOT NULL,
  quote       text    NOT NULL,
  pool        bytea   NOT NULL,
  fee         integer NOT NULL,
  period      numeric NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

CREATE TABLE chainlink_oracles (
  vid             bigint,
  block_range     text    NOT NULL DEFAULT '[0,)',
  id              text    NOT NULL,
  -- chainlink
  type            text    NOT NULL,
  created_block   integer,
  latest_block    integer,
  latest_activity numeric,
  owner           text,
  paused          boolean,
  sequencer_feed  bytea,
  _gs_chain       text    NOT NULL,
  _gs_gid         text    PRIMARY KEY
);

-- id: ${oracleId}-${base}-${quote}
CREATE TABLE chainlink_pair_details (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  oracle      text    NOT NULL,
  base        text    NOT NULL,
  quote       text    NOT NULL,
  inverted    boolean NOT NULL,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- id: ${oracleId}-${base}-${quote}-${feed}
CREATE TABLE chainlink_feeds (
  vid                   bigint,
  block_range           text    NOT NULL DEFAULT '[0,)',
  id                    text    NOT NULL,
  chainlink_pair_detail text    NOT NULL,
  aggregator_v3         bytea   NOT NULL,
  decimals              numeric NOT NULL,
  stale_after           numeric NOT NULL,
  mul                   boolean NOT NULL,
  _gs_chain             text    NOT NULL,
  _gs_gid               text    PRIMARY KEY
);

CREATE TABLE unknown_oracles (
  vid             bigint,
  block_range     text    NOT NULL DEFAULT '[0,)',
  id              text    NOT NULL,
  -- unknown
  type            text    NOT NULL,
  created_block   integer,
  latest_block    integer,
  latest_activity numeric,
  _gs_chain       text    NOT NULL,
  _gs_gid         text    PRIMARY KEY
);

-- -----------------------------------------------------------------------------
-- Events
-- -----------------------------------------------------------------------------

-- Every activity-feed event, for every account type, in one table.
-- event_type is one of the AccountEventType enum values in the subgraph
-- schema. The id prefix also encodes the type (sse-, de-, rec-de-, ...); the
-- server resolves the GraphQL type from it. data is a JSON object of strings
-- whose keys depend on the event type (token, amount, type, ownership, ...).
-- Child events (a recipient's receiveDistributionEvent, say) point at their
-- parent through upstream_event_id.
CREATE TABLE account_events (
  vid               bigint,
  block_range       text    NOT NULL DEFAULT '[0,)',
  id                text    NOT NULL,
  event_type        text    NOT NULL,
  account           text    NOT NULL,
  timestamp         numeric NOT NULL,
  upstream_account  text,
  upstream_event_id text,
  log_index         numeric NOT NULL,
  transaction       text,
  data              text,
  _gs_chain         text    NOT NULL,
  _gs_gid           text    PRIMARY KEY
);

-- id: ${passThroughFundsEventId}-${tokenId}
CREATE TABLE pass_through_funds_balances (
  vid                     bigint,
  block_range             text    NOT NULL DEFAULT '[0,)',
  id                      text    NOT NULL,
  token                   text    NOT NULL,
  amount                  numeric NOT NULL,
  pass_through_funds_event text    NOT NULL,
  _gs_chain               text    NOT NULL,
  _gs_gid                 text    PRIMARY KEY
);

-- id: ${ownerSwapDiversifierFundsEventId}-${tokenId}-${recipientId}
CREATE TABLE swap_diversifier_funds_balances (
  vid                                bigint,
  block_range                        text    NOT NULL DEFAULT '[0,)',
  id                                 text    NOT NULL,
  input_token                        text    NOT NULL,
  input_amount                       numeric NOT NULL,
  output_token                       text    NOT NULL,
  output_amount                      numeric NOT NULL,
  owner_swap_diversifier_funds_event text    NOT NULL,
  _gs_chain                          text    NOT NULL,
  _gs_gid                            text    PRIMARY KEY
);

-- Calls made through split wallets. Not read by the server.
-- id: ${txHash}-${to}-${index}
CREATE TABLE calls (
  vid         bigint,
  block_range text    NOT NULL DEFAULT '[0,)',
  id          text    NOT NULL,
  "to"        bytea   NOT NULL,
  data        bytea   NOT NULL,
  value       numeric NOT NULL,
  event       text,
  _gs_chain   text    NOT NULL,
  _gs_gid     text    PRIMARY KEY
);

-- =============================================================================
-- Indexes
--
-- "prod" marks an index the production index migrations created. The rest
-- are added here for lookups the server makes; production may have lacked
-- them.
-- =============================================================================

-- Entity lookups by (id, chain)
CREATE UNIQUE INDEX accounts_id_chain_key ON accounts (id, _gs_chain);                     -- prod
CREATE UNIQUE INDEX splits_id_chain_key ON splits (id, _gs_chain);                         -- prod
CREATE UNIQUE INDEX vesting_modules_id_chain_key ON vesting_modules (id, _gs_chain);       -- prod
CREATE UNIQUE INDEX waterfall_modules_id_chain_key ON waterfall_modules (id, _gs_chain);   -- prod
CREATE UNIQUE INDEX liquid_splits_id_chain_key ON liquid_splits (id, _gs_chain);           -- prod
CREATE UNIQUE INDEX swappers_id_chain_key ON swappers (id, _gs_chain);                     -- prod
CREATE UNIQUE INDEX pass_through_wallets_id_chain_key ON pass_through_wallets (id, _gs_chain); -- prod
CREATE UNIQUE INDEX tokens_id_chain_key ON tokens (id, _gs_chain);                         -- prod
CREATE UNIQUE INDEX transactions_id_chain_key ON transactions (id, _gs_chain);             -- prod
CREATE UNIQUE INDEX uniswap_v3twap_oracles_id_chain_key ON uniswap_v3twap_oracles (id, _gs_chain);
CREATE UNIQUE INDEX chainlink_oracles_id_chain_key ON chainlink_oracles (id, _gs_chain);
CREATE UNIQUE INDEX unknown_oracles_id_chain_key ON unknown_oracles (id, _gs_chain);
CREATE UNIQUE INDEX swap_diversifier_funds_balances_id_chain_key ON swap_diversifier_funds_balances (id, _gs_chain);

-- accounts(filter:) and splits(filter:) page through one chain in id order
CREATE INDEX accounts_chain_id ON accounts (_gs_chain, id);
CREATE INDEX accounts_chain_type_id ON accounts (_gs_chain, type, id);

-- Split recipients and related accounts
CREATE INDEX split_recipients_chain_split ON split_recipients (_gs_chain, split);          -- prod
CREATE INDEX split_recipients_account_chain ON split_recipients (account, _gs_chain);      -- prod
CREATE INDEX splits_controller_chain ON splits (controller, _gs_chain);                    -- prod
CREATE INDEX splits_new_potential_controller_chain ON splits (new_potential_controller, _gs_chain); -- prod
CREATE INDEX liquid_splits_split_chain ON liquid_splits (split, _gs_chain);
CREATE INDEX holders_liquid_split_chain ON holders (liquid_split, _gs_chain);
CREATE INDEX holders_account_chain ON holders (account, _gs_chain);
CREATE INDEX vesting_modules_beneficiary_chain ON vesting_modules (beneficiary, _gs_chain);
CREATE INDEX vesting_streams_account_chain ON vesting_streams (account, _gs_chain);
CREATE INDEX waterfall_tranches_account_chain ON waterfall_tranches (account, _gs_chain);
CREATE INDEX waterfall_tranches_recipient_chain ON waterfall_tranches (recipient, _gs_chain);
CREATE INDEX swappers_owner_chain ON swappers (owner, _gs_chain);
CREATE INDEX swappers_beneficiary_chain ON swappers (beneficiary, _gs_chain);
CREATE INDEX swap_balances_swapper_chain ON swap_balances (swapper, _gs_chain);
CREATE INDEX swapper_pair_overrides_swapper_chain ON swapper_pair_overrides (swapper, _gs_chain);
CREATE INDEX pass_through_wallets_owner_chain ON pass_through_wallets (owner, _gs_chain);
CREATE INDEX pass_through_wallets_pass_through_account_chain ON pass_through_wallets (pass_through_account, _gs_chain);
CREATE INDEX pass_through_wallet_swap_balances_wallet_chain ON pass_through_wallet_swap_balances (pass_through_wallet, _gs_chain);
CREATE INDEX pass_through_wallet_swap_balance_outputs_balance_chain ON pass_through_wallet_swap_balance_outputs (pass_through_wallet_swap_balance, _gs_chain);
CREATE INDEX warehouse_withdraw_configs_account_chain ON warehouse_withdraw_configs (account, _gs_chain);

-- Balances
CREATE INDEX token_distributions_account_chain ON token_distributions (account, _gs_chain);             -- prod
CREATE INDEX contract_account_balances_account_chain ON contract_account_balances (account, _gs_chain); -- prod
CREATE INDEX contract_account_earnings_account_chain ON contract_account_earnings (account, _gs_chain); -- prod
CREATE INDEX contract_account_withdrawals_account_chain ON contract_account_withdrawals (account, _gs_chain); -- prod

-- Oracles
CREATE INDEX uniswap_v3twap_pair_details_oracle_chain ON uniswap_v3twap_pair_details (oracle, _gs_chain);
CREATE INDEX chainlink_pair_details_oracle_chain ON chainlink_pair_details (oracle, _gs_chain);
CREATE INDEX chainlink_feeds_pair_detail_chain ON chainlink_feeds (chainlink_pair_detail, _gs_chain);

-- Events
CREATE INDEX account_events_chain_account ON account_events (_gs_chain, account);           -- prod
CREATE INDEX account_events_event_type ON account_events (event_type);                     -- prod
CREATE INDEX account_events_event_type_upstream_event_id ON account_events (event_type, upstream_event_id); -- prod
CREATE INDEX account_events_timestamp ON account_events (timestamp);                       -- prod
CREATE INDEX account_events_chain_id ON account_events (_gs_chain, id);                    -- prod
-- An account's activity feed, newest first
CREATE INDEX account_events_chain_account_timestamp ON account_events (_gs_chain, account, timestamp DESC);
CREATE INDEX pass_through_funds_balances_event_chain ON pass_through_funds_balances (pass_through_funds_event, _gs_chain);
CREATE INDEX swap_diversifier_funds_balances_event_chain ON swap_diversifier_funds_balances (owner_swap_diversifier_funds_event, _gs_chain);
