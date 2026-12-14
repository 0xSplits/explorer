-- Schema of the Splits indexer database: the final production schema,
-- from `pg_dump --schema-only` (Postgres 16). Goldsky created these tables
-- when it mirrored the Splits subgraph into Postgres: one table per subgraph
-- entity, plus Goldsky's vid, block_range (or block, for immutable
-- entities), _gs_chain and _gs_gid columns. The indexes are the ones
-- production had.
--
-- Notes for reading the data:
--   * _gs_chain is the network name, not the chain id: mainnet, optimism,
--     matic, base, zora, bsc, xdai, arbitrum-one, sepolia, base-sepolia,
--     optimism-sepolia, zora-sepolia.
--   * Addresses and ids are lowercase.
--   * block_range is "[start,)" while an entity is live and "[start,end)"
--     after the subgraph removed it. The server compares it as text.
--
-- Everything after "Additions" at the end of this file was not in
-- production.

--
-- Name: account_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_events (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    event_type text NOT NULL,
    account text NOT NULL,
    "timestamp" numeric NOT NULL,
    upstream_account text,
    upstream_event_id text,
    log_index numeric NOT NULL,
    transaction text,
    data text,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    type text NOT NULL,
    created_block integer NOT NULL,
    latest_block integer NOT NULL,
    latest_activity numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: basic_contracts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.basic_contracts (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: calls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.calls (
    vid bigint NOT NULL,
    block integer NOT NULL,
    id text NOT NULL,
    "to" bytea NOT NULL,
    data bytea NOT NULL,
    value numeric NOT NULL,
    event text,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: chainlink_feeds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chainlink_feeds (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    chainlink_pair_detail text NOT NULL,
    aggregator_v3 bytea NOT NULL,
    decimals numeric NOT NULL,
    stale_after numeric NOT NULL,
    mul boolean NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: chainlink_oracles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chainlink_oracles (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    type text NOT NULL,
    created_block integer,
    latest_block integer,
    latest_activity numeric,
    owner text,
    paused boolean,
    sequencer_feed bytea,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: chainlink_pair_details; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chainlink_pair_details (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    oracle text NOT NULL,
    base text NOT NULL,
    quote text NOT NULL,
    inverted boolean NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: contract_account_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_account_balances (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    account text NOT NULL,
    contract text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: contract_account_deposits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_account_deposits (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    account text NOT NULL,
    contract text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: contract_account_earnings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_account_earnings (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    account text NOT NULL,
    contract text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: contract_account_withdrawals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contract_account_withdrawals (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    account text NOT NULL,
    contract text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: holders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.holders (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    liquid_split text NOT NULL,
    account text NOT NULL,
    ownership numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: liquid_splits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.liquid_splits (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    distributor_fee numeric NOT NULL,
    split text NOT NULL,
    is_factory_generated boolean NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: pass_through_funds_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pass_through_funds_balances (
    vid bigint NOT NULL,
    block integer NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    pass_through_funds_event text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: pass_through_wallet_swap_balance_outputs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pass_through_wallet_swap_balance_outputs (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    token text NOT NULL,
    amount numeric NOT NULL,
    pass_through_wallet_swap_balance text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: pass_through_wallet_swap_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pass_through_wallet_swap_balances (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    input_token text NOT NULL,
    input_amount numeric NOT NULL,
    pass_through_wallet text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: pass_through_wallets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pass_through_wallets (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    owner text NOT NULL,
    paused boolean NOT NULL,
    pass_through_account text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: split_recipients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.split_recipients (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    split text NOT NULL,
    idx numeric NOT NULL,
    account text NOT NULL,
    ownership numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: splits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.splits (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    controller text NOT NULL,
    distributor_fee numeric NOT NULL,
    new_potential_controller text NOT NULL,
    distributions_paused boolean NOT NULL,
    distribute_direction text NOT NULL,
    creator text NOT NULL,
    salt text,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: swap_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.swap_balances (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    swapper text NOT NULL,
    input_token text NOT NULL,
    input_amount numeric NOT NULL,
    output_token text NOT NULL,
    output_amount numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: swap_diversifier_funds_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.swap_diversifier_funds_balances (
    vid bigint NOT NULL,
    block integer NOT NULL,
    id text NOT NULL,
    input_token text NOT NULL,
    input_amount numeric NOT NULL,
    output_token text NOT NULL,
    output_amount numeric NOT NULL,
    owner_swap_diversifier_funds_event text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: swapper_pair_overrides; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.swapper_pair_overrides (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    swapper text NOT NULL,
    base text NOT NULL,
    quote text NOT NULL,
    scaled_offer_factor numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: swappers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.swappers (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    owner text NOT NULL,
    paused boolean NOT NULL,
    beneficiary text NOT NULL,
    token_to_beneficiary text NOT NULL,
    default_scaled_offer_factor numeric NOT NULL,
    oracle text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: token_distributions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.token_distributions (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    amount numeric NOT NULL,
    token text NOT NULL,
    account text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tokens (
    vid bigint NOT NULL,
    block integer NOT NULL,
    id text NOT NULL,
    symbol text,
    decimals integer,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transactions (
    vid bigint NOT NULL,
    block integer NOT NULL,
    id text NOT NULL,
    distribution_events text[],
    set_split_events text[],
    withdraw_events text[],
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: uniswap_v3twap_oracles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.uniswap_v3twap_oracles (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    type text NOT NULL,
    created_block integer,
    latest_block integer,
    latest_activity numeric,
    owner text,
    paused boolean,
    default_period numeric,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: uniswap_v3twap_pair_details; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.uniswap_v3twap_pair_details (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    oracle text NOT NULL,
    base text NOT NULL,
    quote text NOT NULL,
    pool bytea NOT NULL,
    fee integer NOT NULL,
    period numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: unknown_oracles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.unknown_oracles (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    type text NOT NULL,
    created_block integer,
    latest_block integer,
    latest_activity numeric,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: vesting_modules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vesting_modules (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    vesting_period numeric NOT NULL,
    beneficiary text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: vesting_streams; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vesting_streams (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    stream_id numeric NOT NULL,
    token text NOT NULL,
    total_amount numeric NOT NULL,
    start_time numeric NOT NULL,
    account text NOT NULL,
    claimed_amount numeric NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: warehouse_withdraw_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.warehouse_withdraw_configs (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    incentive numeric NOT NULL,
    paused boolean NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: waterfall_modules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.waterfall_modules (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    parent_entity_type text,
    token text NOT NULL,
    total_claimed_amount numeric NOT NULL,
    non_waterfall_recipient text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: waterfall_tranches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.waterfall_tranches (
    vid bigint NOT NULL,
    block_range text NOT NULL,
    id text NOT NULL,
    account text NOT NULL,
    start_amount numeric NOT NULL,
    size numeric,
    claimed_amount numeric NOT NULL,
    recipient text NOT NULL,
    _gs_chain text NOT NULL,
    _gs_gid text NOT NULL
);


--
-- Name: account_events account_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_events
    ADD CONSTRAINT account_events_pkey PRIMARY KEY (_gs_gid);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (_gs_gid);


--
-- Name: basic_contracts basic_contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.basic_contracts
    ADD CONSTRAINT basic_contracts_pkey PRIMARY KEY (_gs_gid);


--
-- Name: calls calls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calls
    ADD CONSTRAINT calls_pkey PRIMARY KEY (_gs_gid);


--
-- Name: chainlink_feeds chainlink_feeds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chainlink_feeds
    ADD CONSTRAINT chainlink_feeds_pkey PRIMARY KEY (_gs_gid);


--
-- Name: chainlink_oracles chainlink_oracles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chainlink_oracles
    ADD CONSTRAINT chainlink_oracles_pkey PRIMARY KEY (_gs_gid);


--
-- Name: chainlink_pair_details chainlink_pair_details_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chainlink_pair_details
    ADD CONSTRAINT chainlink_pair_details_pkey PRIMARY KEY (_gs_gid);


--
-- Name: contract_account_balances contract_account_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_account_balances
    ADD CONSTRAINT contract_account_balances_pkey PRIMARY KEY (_gs_gid);


--
-- Name: contract_account_deposits contract_account_deposits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_account_deposits
    ADD CONSTRAINT contract_account_deposits_pkey PRIMARY KEY (_gs_gid);


--
-- Name: contract_account_earnings contract_account_earnings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_account_earnings
    ADD CONSTRAINT contract_account_earnings_pkey PRIMARY KEY (_gs_gid);


--
-- Name: contract_account_withdrawals contract_account_withdrawals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contract_account_withdrawals
    ADD CONSTRAINT contract_account_withdrawals_pkey PRIMARY KEY (_gs_gid);


--
-- Name: holders holders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.holders
    ADD CONSTRAINT holders_pkey PRIMARY KEY (_gs_gid);


--
-- Name: liquid_splits liquid_splits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.liquid_splits
    ADD CONSTRAINT liquid_splits_pkey PRIMARY KEY (_gs_gid);


--
-- Name: pass_through_funds_balances pass_through_funds_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pass_through_funds_balances
    ADD CONSTRAINT pass_through_funds_balances_pkey PRIMARY KEY (_gs_gid);


--
-- Name: pass_through_wallet_swap_balance_outputs pass_through_wallet_swap_balance_outputs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pass_through_wallet_swap_balance_outputs
    ADD CONSTRAINT pass_through_wallet_swap_balance_outputs_pkey PRIMARY KEY (_gs_gid);


--
-- Name: pass_through_wallet_swap_balances pass_through_wallet_swap_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pass_through_wallet_swap_balances
    ADD CONSTRAINT pass_through_wallet_swap_balances_pkey PRIMARY KEY (_gs_gid);


--
-- Name: pass_through_wallets pass_through_wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pass_through_wallets
    ADD CONSTRAINT pass_through_wallets_pkey PRIMARY KEY (_gs_gid);


--
-- Name: split_recipients split_recipients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.split_recipients
    ADD CONSTRAINT split_recipients_pkey PRIMARY KEY (_gs_gid);


--
-- Name: splits splits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.splits
    ADD CONSTRAINT splits_pkey PRIMARY KEY (_gs_gid);


--
-- Name: swap_balances swap_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swap_balances
    ADD CONSTRAINT swap_balances_pkey PRIMARY KEY (_gs_gid);


--
-- Name: swap_diversifier_funds_balances swap_diversifier_funds_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swap_diversifier_funds_balances
    ADD CONSTRAINT swap_diversifier_funds_balances_pkey PRIMARY KEY (_gs_gid);


--
-- Name: swapper_pair_overrides swapper_pair_overrides_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swapper_pair_overrides
    ADD CONSTRAINT swapper_pair_overrides_pkey PRIMARY KEY (_gs_gid);


--
-- Name: swappers swappers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.swappers
    ADD CONSTRAINT swappers_pkey PRIMARY KEY (_gs_gid);


--
-- Name: token_distributions token_distributions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.token_distributions
    ADD CONSTRAINT token_distributions_pkey PRIMARY KEY (_gs_gid);


--
-- Name: tokens tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tokens
    ADD CONSTRAINT tokens_pkey PRIMARY KEY (_gs_gid);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (_gs_gid);


--
-- Name: uniswap_v3twap_oracles uniswap_v3twap_oracles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uniswap_v3twap_oracles
    ADD CONSTRAINT uniswap_v3twap_oracles_pkey PRIMARY KEY (_gs_gid);


--
-- Name: uniswap_v3twap_pair_details uniswap_v3twap_pair_details_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uniswap_v3twap_pair_details
    ADD CONSTRAINT uniswap_v3twap_pair_details_pkey PRIMARY KEY (_gs_gid);


--
-- Name: unknown_oracles unknown_oracles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.unknown_oracles
    ADD CONSTRAINT unknown_oracles_pkey PRIMARY KEY (_gs_gid);


--
-- Name: vesting_modules vesting_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vesting_modules
    ADD CONSTRAINT vesting_modules_pkey PRIMARY KEY (_gs_gid);


--
-- Name: vesting_streams vesting_streams_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vesting_streams
    ADD CONSTRAINT vesting_streams_pkey PRIMARY KEY (_gs_gid);


--
-- Name: warehouse_withdraw_configs warehouse_withdraw_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.warehouse_withdraw_configs
    ADD CONSTRAINT warehouse_withdraw_configs_pkey PRIMARY KEY (_gs_gid);


--
-- Name: waterfall_modules waterfall_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waterfall_modules
    ADD CONSTRAINT waterfall_modules_pkey PRIMARY KEY (_gs_gid);


--
-- Name: waterfall_tranches waterfall_tranches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waterfall_tranches
    ADD CONSTRAINT waterfall_tranches_pkey PRIMARY KEY (_gs_gid);


--
-- Name: account_events_chain_account; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_events_chain_account ON public.account_events USING btree (_gs_chain, account);


--
-- Name: account_events_chain_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_events_chain_id ON public.account_events USING btree (_gs_chain, id);


--
-- Name: account_events_event_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_events_event_type ON public.account_events USING btree (event_type);


--
-- Name: account_events_event_type_upstream_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_events_event_type_upstream_event_id ON public.account_events USING btree (event_type, upstream_event_id);


--
-- Name: account_events_timestamp; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_events_timestamp ON public.account_events USING btree ("timestamp");


--
-- Name: accounts_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX accounts_id_chain_key ON public.accounts USING btree (id, _gs_chain);


--
-- Name: contract_account_balances_account_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX contract_account_balances_account_chain ON public.contract_account_balances USING btree (account, _gs_chain);


--
-- Name: contract_account_earnings_account_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX contract_account_earnings_account_chain ON public.contract_account_earnings USING btree (account, _gs_chain);


--
-- Name: contract_account_withdrawals_account_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX contract_account_withdrawals_account_chain ON public.contract_account_withdrawals USING btree (account, _gs_chain);


--
-- Name: liquid_splits_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX liquid_splits_id_chain_key ON public.liquid_splits USING btree (id, _gs_chain);


--
-- Name: pass_through_wallets_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX pass_through_wallets_id_chain_key ON public.pass_through_wallets USING btree (id, _gs_chain);


--
-- Name: split_recipients_account_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX split_recipients_account_chain ON public.split_recipients USING btree (account, _gs_chain);


--
-- Name: split_recipients_chain_split; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX split_recipients_chain_split ON public.split_recipients USING btree (_gs_chain, split);


--
-- Name: splits_controller_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX splits_controller_chain ON public.splits USING btree (controller, _gs_chain);


--
-- Name: splits_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX splits_id_chain_key ON public.splits USING btree (id, _gs_chain);


--
-- Name: splits_new_potential_controller_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX splits_new_potential_controller_chain ON public.splits USING btree (new_potential_controller, _gs_chain);


--
-- Name: swappers_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX swappers_id_chain_key ON public.swappers USING btree (id, _gs_chain);


--
-- Name: token_distributions_account_chain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX token_distributions_account_chain ON public.token_distributions USING btree (account, _gs_chain);


--
-- Name: tokens_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX tokens_id_chain_key ON public.tokens USING btree (id, _gs_chain);


--
-- Name: transactions_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX transactions_id_chain_key ON public.transactions USING btree (id, _gs_chain);


--
-- Name: vesting_modules_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX vesting_modules_id_chain_key ON public.vesting_modules USING btree (id, _gs_chain);


--
-- Name: waterfall_modules_id_chain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX waterfall_modules_id_chain_key ON public.waterfall_modules USING btree (id, _gs_chain);


-- =============================================================================
-- Additions (not in production)
-- =============================================================================

-- splits(filter:) and accounts(filter:) page through one chain in id order.
CREATE INDEX accounts_chain_id ON public.accounts USING btree (_gs_chain, id);
CREATE INDEX accounts_chain_type_id ON public.accounts USING btree (_gs_chain, type, id);
