// Loads a small synthetic data set so you can try the server without the real
// indexer database. Every address and hash here is made up.
//
//   pnpm seed           # refuses to run if the database already has accounts
//   pnpm seed --reset   # empties every table first
//
// What it creates:
//   mainnet: a v1 split (3 recipients, one removed recipient), a waterfall,
//            a vesting module, balances, earnings, and an activity feed
//            (set split, distribution, withdrawal, waterfall events)
//   base:    a v2 split, a swapper with a Uniswap V3 TWAP oracle, swap
//            balances, and swapper events
//   mainnet: 1,205 filler splits, to exercise the 1,000-row filter cap

import { Client } from 'pg'

const MAINNET = 'mainnet'
const BASE = 'base'

// SplitMain (v1) and the Warehouse (v2), lowercase.
const SPLIT_MAIN = '0x2ed6c4b5da6378c7897ac67ba9e43102feb694ee'
const WAREHOUSE = '0x8fb66f38cf86a3d5e8768f8f1754a24a6c661fb8'

const addr = (hexDigit: string, suffix = '') =>
  '0x' + hexDigit.repeat(40 - suffix.length) + suffix

export const USER_A = addr('a')
export const USER_B = addr('b')
export const USER_C = addr('c')
export const USER_D = addr('d')
export const SPLIT_V1 = addr('1', '01')
export const SPLIT_V2 = addr('2', '02')
export const WATERFALL = addr('3', '03')
export const SWAPPER = addr('4', '04')
export const ORACLE = addr('5', '05')
export const VESTING = addr('6', '06')
const POOL = addr('7', '07')

const NATIVE = '0x0000000000000000000000000000000000000000'
const ZERO = NATIVE
const USDC_MAINNET = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'
const USDC_BASE = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'

const tx = (n: number) => '0x' + n.toString(16).padStart(64, 'e')

const ETH = 10n ** 18n
const USDC = 10n ** 6n

type Row = Record<string, unknown>

// Goldsky gives immutable entities a `block` column instead of `block_range`.
const IMMUTABLE_TABLES = new Set([
  'tokens',
  'transactions',
  'calls',
  'pass_through_funds_balances',
  'swap_diversifier_funds_balances',
])

let nextVid = 1

const insert = async (
  client: Client,
  table: string,
  chain: string,
  rows: Row[],
) => {
  for (const row of rows) {
    const full: Row = {
      vid: nextVid++,
      ...(IMMUTABLE_TABLES.has(table) ? { block: 0 } : { block_range: '[0,)' }),
      ...row,
      _gs_chain: chain,
      _gs_gid: `${chain}:${row.id}`,
    }
    const columns = Object.keys(full)
    const values = columns.map((column) => {
      const value = full[column]
      return typeof value === 'bigint' ? value.toString() : value
    })
    const placeholders = columns.map((_, i) => `$${i + 1}`)
    await client.query(
      `INSERT INTO ${table} (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${placeholders.join(', ')})`,
      values,
    )
  }
}

const account = (
  id: string,
  type: string,
  createdBlock: number,
  latestBlock: number,
  latestActivity: number,
): Row => ({
  id,
  type,
  created_block: createdBlock,
  latest_block: latestBlock,
  latest_activity: latestActivity,
})

const event = (
  id: string,
  eventType: string,
  accountId: string,
  timestamp: number,
  logIndex: number,
  transaction: string,
  extra: {
    upstreamAccount?: string
    upstreamEventId?: string
    data?: Record<string, string>
  } = {},
): Row => ({
  id,
  event_type: eventType,
  account: accountId,
  timestamp,
  log_index: logIndex,
  transaction,
  upstream_account: extra.upstreamAccount ?? null,
  upstream_event_id: extra.upstreamEventId ?? null,
  data: extra.data ? JSON.stringify(extra.data) : null,
})

const seedMainnet = async (client: Client) => {
  const t0 = 1735689600 // 2025-01-01T00:00:00Z

  await insert(client, 'tokens', MAINNET, [
    { id: NATIVE, symbol: null, decimals: null },
    { id: USDC_MAINNET, symbol: 'USDC', decimals: 6 },
  ])

  await insert(client, 'accounts', MAINNET, [
    account(USER_A, 'user', 21000100, 21000400, t0 + 400),
    account(USER_B, 'user', 21000100, 21000300, t0 + 300),
    account(USER_C, 'user', 21000100, 21000300, t0 + 300),
    account(USER_D, 'user', 21000050, 21000100, t0 + 100),
    account(SPLIT_V1, 'split', 21000100, 21000300, t0 + 300),
    account(WATERFALL, 'waterfall', 21000200, 21000400, t0 + 400),
    account(VESTING, 'vesting', 21000150, 21000150, t0 + 150),
  ])

  await insert(client, 'splits', MAINNET, [
    {
      id: SPLIT_V1,
      account: SPLIT_V1,
      parent_entity_type: null,
      controller: USER_A,
      distributor_fee: 10000, // 1%
      new_potential_controller: ZERO,
      distributions_paused: false,
      distribute_direction: 'pull',
      creator: USER_A,
      salt: null,
    },
  ])

  // block_range "[n,)" is live; "[n,m)" was removed and must not show up.
  await insert(client, 'split_recipients', MAINNET, [
    { id: `${SPLIT_V1}-${USER_A}-0`, split: SPLIT_V1, idx: 0, account: USER_A, ownership: 500000, block_range: '[21000100,)' },
    { id: `${SPLIT_V1}-${USER_B}-1`, split: SPLIT_V1, idx: 1, account: USER_B, ownership: 300000, block_range: '[21000100,)' },
    { id: `${SPLIT_V1}-${USER_C}-2`, split: SPLIT_V1, idx: 2, account: USER_C, ownership: 200000, block_range: '[21000100,)' },
    { id: `${SPLIT_V1}-${USER_D}-9`, split: SPLIT_V1, idx: 9, account: USER_D, ownership: 1000000, block_range: '[21000050,21000100)' },
  ])

  await insert(client, 'waterfall_modules', MAINNET, [
    {
      id: WATERFALL,
      account: WATERFALL,
      parent_entity_type: null,
      token: NATIVE,
      total_claimed_amount: 2n * ETH,
      non_waterfall_recipient: USER_B,
    },
  ])
  await insert(client, 'waterfall_tranches', MAINNET, [
    { id: `${WATERFALL}-0`, account: WATERFALL, start_amount: 0, size: ETH, claimed_amount: ETH, recipient: USER_A },
    { id: `${WATERFALL}-1`, account: WATERFALL, start_amount: ETH, size: null, claimed_amount: ETH, recipient: SPLIT_V1 },
  ])

  await insert(client, 'vesting_modules', MAINNET, [
    { id: VESTING, account: VESTING, parent_entity_type: null, vesting_period: 31536000, beneficiary: USER_A },
  ])
  await insert(client, 'vesting_streams', MAINNET, [
    {
      id: `${VESTING}-0`,
      stream_id: 0,
      token: NATIVE,
      total_amount: 5n * ETH,
      start_time: t0 + 150,
      account: VESTING,
      claimed_amount: 0,
    },
  ])

  // Balances
  await insert(client, 'contract_account_balances', MAINNET, [
    // USER_A has 0.5 ETH sitting in SplitMain (internalBalances)
    { id: `b-${SPLIT_MAIN}-${NATIVE}-${USER_A}`, token: NATIVE, amount: ETH / 2n, account: USER_A, contract: SPLIT_MAIN },
    // SplitMain leaves 1 wei per split and token
    { id: `b-${SPLIT_MAIN}-${NATIVE}-${SPLIT_V1}`, token: NATIVE, amount: 1, account: SPLIT_V1, contract: SPLIT_MAIN },
  ])
  await insert(client, 'contract_account_withdrawals', MAINNET, [
    { id: `w-${SPLIT_MAIN}-${NATIVE}-${USER_A}`, token: NATIVE, amount: ETH / 4n, account: USER_A, contract: SPLIT_MAIN },
  ])
  await insert(client, 'contract_account_earnings', MAINNET, [
    { id: `e-${SPLIT_V1}-${NATIVE}-${USER_A}`, token: NATIVE, amount: ETH / 2n, account: USER_A, contract: SPLIT_V1 },
    { id: `e-${WATERFALL}-${NATIVE}-${USER_A}`, token: NATIVE, amount: ETH, account: USER_A, contract: WATERFALL },
  ])
  await insert(client, 'token_distributions', MAINNET, [
    { id: `d-${SPLIT_V1}-${NATIVE}`, amount: ETH, token: NATIVE, account: SPLIT_V1 },
  ])
  await insert(client, 'warehouse_withdraw_configs', MAINNET, [
    { id: USER_B, account: USER_B, incentive: 100, paused: true },
  ])

  // Events
  const createTx = tx(1)
  const distTx = tx(2)
  const withdrawTx = tx(3)
  const waterfallCreateTx = tx(4)
  const waterfallTx = tx(5)
  const vestingTx = tx(6)
  await insert(client, 'transactions', MAINNET, [
    { id: createTx }, { id: distTx }, { id: withdrawTx },
    { id: waterfallCreateTx }, { id: waterfallTx }, { id: vestingTx },
  ])

  const sse = `sse-${createTx}-10`
  const de = `de-${distTx}-20`
  const we = `we-${withdrawTx}-30`
  const cwme = `cwme-${waterfallCreateTx}-40`
  const wfe = `wfe-${waterfallTx}-50`
  await insert(client, 'account_events', MAINNET, [
    event(sse, 'setSplitEvent', SPLIT_V1, t0 + 100, 10, createTx, { data: { type: 'create' } }),
    ...[USER_A, USER_B, USER_C].map((user, idx) =>
      event(`add-${sse}-${user}-${idx}`, 'recipientAddedEvent', user, t0 + 100, 10, createTx, {
        upstreamAccount: SPLIT_V1,
        upstreamEventId: sse,
        data: { ownership: String([500000, 300000, 200000][idx]), totalAllocation: '1000000', idx: String(idx) },
      }),
    ),
    event(`cvme-${vestingTx}-15`, 'createVestingModuleEvent', VESTING, t0 + 150, 15, vestingTx),

    event(de, 'distributionEvent', SPLIT_V1, t0 + 300, 20, distTx, {
      upstreamAccount: SPLIT_V1,
      data: { token: NATIVE, amount: ETH.toString(), distributor: USER_C },
    }),
    ...[USER_A, USER_B, USER_C].map((user, idx) =>
      event(`rec-${de}-${user}`, 'receiveDistributionEvent', user, t0 + 300, 20, distTx, {
        upstreamAccount: SPLIT_V1,
        upstreamEventId: de,
        data: { token: NATIVE, amount: ((ETH * [495000n, 297000n, 198000n][idx]) / 1000000n).toString() },
      }),
    ),
    event(`d-${de}-${USER_C}`, 'distributeDistributionEvent', USER_C, t0 + 300, 20, distTx, {
      upstreamAccount: SPLIT_V1,
      upstreamEventId: de,
      data: { token: NATIVE, amount: (ETH / 100n).toString() },
    }),

    event(we, 'withdrawalEvent', USER_A, t0 + 350, 30, withdrawTx),
    // Excluded from activity lists; only reachable as a child of the withdrawal.
    event(`t-${we}-${NATIVE}`, 'tokenWithdrawalEvent', USER_A, t0 + 350, 30, withdrawTx, {
      upstreamEventId: we,
      data: { token: NATIVE, amount: (ETH / 4n).toString() },
    }),

    event(cwme, 'createWaterfallModuleEvent', WATERFALL, t0 + 200, 40, waterfallCreateTx),
    event(`add-${cwme}-${USER_A}-0`, 'waterfallRecipientAddedEvent', USER_A, t0 + 200, 40, waterfallCreateTx, {
      upstreamAccount: WATERFALL,
      upstreamEventId: cwme,
    }),
    event(`add-${cwme}-${SPLIT_V1}-1`, 'waterfallRecipientAddedEvent', SPLIT_V1, t0 + 200, 40, waterfallCreateTx, {
      upstreamAccount: WATERFALL,
      upstreamEventId: cwme,
    }),
    event(wfe, 'waterfallFundsEvent', WATERFALL, t0 + 400, 50, waterfallTx, {
      data: { amount: (2n * ETH).toString() },
    }),
    event(`rec-${wfe}-${USER_A}`, 'receiveWaterfallFundsEvent', USER_A, t0 + 400, 50, waterfallTx, {
      upstreamAccount: WATERFALL,
      upstreamEventId: wfe,
      data: { amount: ETH.toString() },
    }),
    event(`rec-${wfe}-${SPLIT_V1}`, 'receiveWaterfallFundsEvent', SPLIT_V1, t0 + 400, 50, waterfallTx, {
      upstreamAccount: WATERFALL,
      upstreamEventId: wfe,
      data: { amount: ETH.toString() },
    }),
  ])
}

const seedBase = async (client: Client) => {
  const t0 = 1738368000 // 2025-02-01T00:00:00Z

  await insert(client, 'tokens', BASE, [
    { id: NATIVE, symbol: null, decimals: null },
    { id: USDC_BASE, symbol: 'USDC', decimals: 6 },
  ])

  await insert(client, 'accounts', BASE, [
    account(USER_A, 'user', 25000100, 25000300, t0 + 300),
    account(USER_B, 'user', 25000100, 25000300, t0 + 300),
    account(SPLIT_V2, 'splitV2o1', 25000100, 25000300, t0 + 300),
    account(SWAPPER, 'swapper', 25000200, 25000250, t0 + 250),
  ])

  await insert(client, 'splits', BASE, [
    {
      id: SPLIT_V2,
      account: SPLIT_V2,
      parent_entity_type: null,
      controller: ZERO,
      distributor_fee: 0,
      new_potential_controller: ZERO,
      distributions_paused: false,
      distribute_direction: 'push',
      creator: USER_B,
      salt: null,
    },
  ])
  await insert(client, 'split_recipients', BASE, [
    { id: `${SPLIT_V2}-${USER_A}-0`, split: SPLIT_V2, idx: 0, account: USER_A, ownership: 600000, block_range: '[25000100,)' },
    { id: `${SPLIT_V2}-${USER_B}-1`, split: SPLIT_V2, idx: 1, account: USER_B, ownership: 400000, block_range: '[25000100,)' },
  ])

  await insert(client, 'uniswap_v3twap_oracles', BASE, [
    {
      id: ORACLE,
      type: 'uniswapV3TWAP',
      created_block: 25000150,
      latest_block: 25000150,
      latest_activity: t0 + 150,
      owner: USER_A,
      paused: false,
      default_period: 1800,
    },
  ])
  await insert(client, 'uniswap_v3twap_pair_details', BASE, [
    {
      id: `${ORACLE}-${NATIVE}-${USDC_BASE}`,
      oracle: ORACLE,
      base: NATIVE,
      quote: USDC_BASE,
      pool: Buffer.from(POOL.slice(2), 'hex'),
      fee: 500,
      period: 1800,
    },
  ])

  await insert(client, 'swappers', BASE, [
    {
      id: SWAPPER,
      account: SWAPPER,
      parent_entity_type: null,
      owner: USER_A,
      paused: false,
      beneficiary: SPLIT_V2,
      token_to_beneficiary: USDC_BASE,
      default_scaled_offer_factor: 990000,
      oracle: ORACLE,
    },
  ])
  await insert(client, 'swap_balances', BASE, [
    {
      id: `${SWAPPER}-${NATIVE}-${USDC_BASE}`,
      swapper: SWAPPER,
      input_token: NATIVE,
      input_amount: ETH,
      output_token: USDC_BASE,
      output_amount: 3000n * USDC,
    },
  ])
  await insert(client, 'swapper_pair_overrides', BASE, [
    { id: `${SWAPPER}-${NATIVE}-${USDC_BASE}`, swapper: SWAPPER, base: NATIVE, quote: USDC_BASE, scaled_offer_factor: 995000, block_range: '[25000220,)' },
  ])

  // USER_A holds USDC in the Warehouse (warehouseBalances)
  await insert(client, 'contract_account_balances', BASE, [
    { id: `b-${WAREHOUSE}-${USDC_BASE}-${USER_A}`, token: USDC_BASE, amount: 1800n * USDC, account: USER_A, contract: WAREHOUSE },
  ])
  await insert(client, 'contract_account_earnings', BASE, [
    { id: `e-${SPLIT_V2}-${USDC_BASE}-${USER_A}`, token: USDC_BASE, amount: 1800n * USDC, account: USER_A, contract: SPLIT_V2 },
  ])
  await insert(client, 'token_distributions', BASE, [
    { id: `d-${SPLIT_V2}-${USDC_BASE}`, amount: 3000n * USDC, token: USDC_BASE, account: SPLIT_V2 },
  ])

  const createSplitTx = tx(101)
  const createSwapperTx = tx(102)
  const swapTx = tx(103)
  const distTx = tx(104)
  await insert(client, 'transactions', BASE, [
    { id: createSplitTx }, { id: createSwapperTx }, { id: swapTx }, { id: distTx },
  ])

  const sse = `sse-${createSplitTx}-1`
  const cswe = `cswe-${createSwapperTx}-2`
  const sfe = `sfe-${swapTx}-3`
  const de = `de-${distTx}-4`
  await insert(client, 'account_events', BASE, [
    event(sse, 'setSplitEvent', SPLIT_V2, t0 + 100, 1, createSplitTx, { data: { type: 'create' } }),
    ...[USER_A, USER_B].map((user, idx) =>
      event(`add-${sse}-${user}-${idx}`, 'recipientAddedEvent', user, t0 + 100, 1, createSplitTx, {
        upstreamAccount: SPLIT_V2,
        upstreamEventId: sse,
        data: { ownership: String([600000, 400000][idx]), totalAllocation: '1000000', idx: String(idx) },
      }),
    ),
    event(cswe, 'createSwapperEvent', SWAPPER, t0 + 200, 2, createSwapperTx, {
      data: { token: USDC_BASE },
    }),
    event(`add-${cswe}-${SPLIT_V2}`, 'swapperBeneficiaryAddedEvent', SPLIT_V2, t0 + 200, 2, createSwapperTx, {
      upstreamAccount: SWAPPER,
      upstreamEventId: cswe,
    }),
    event(sfe, 'swapFundsEvent', SWAPPER, t0 + 250, 3, swapTx, {
      data: {
        inputToken: NATIVE,
        inputAmount: ETH.toString(),
        outputToken: USDC_BASE,
        outputAmount: (3000n * USDC).toString(),
      },
    }),
    event(`rec-${sfe}-${SPLIT_V2}`, 'receiveSwappedFundsEvent', SPLIT_V2, t0 + 250, 3, swapTx, {
      upstreamAccount: SWAPPER,
      upstreamEventId: sfe,
    }),
    event(de, 'distributionEvent', SPLIT_V2, t0 + 300, 4, distTx, {
      upstreamAccount: SPLIT_V2,
      data: { token: USDC_BASE, amount: (3000n * USDC).toString(), distributor: USER_B },
    }),
    ...[USER_A, USER_B].map((user, idx) =>
      event(`rec-${de}-${user}`, 'receiveDistributionEvent', user, t0 + 300, 4, distTx, {
        upstreamAccount: SPLIT_V2,
        upstreamEventId: de,
        data: { token: USDC_BASE, amount: ([1800n, 1200n][idx] * USDC).toString() },
      }),
    ),
  ])
}

// Filler splits on mainnet: ids 0xf000...0001 to 0xf000...04b5. Every third
// one has a distributor fee.
const FILLER_SPLITS = 1205

const seedFillerSplits = async (client: Client) => {
  await client.query(
    `
    WITH ids AS (
      SELECT n, '0xf' || lpad(to_hex(n), 39, '0') AS id
      FROM generate_series(1, $1::int) AS n
    )
    INSERT INTO accounts (vid, block_range, id, type, created_block, latest_block, latest_activity, _gs_chain, _gs_gid)
    SELECT 100000 + n, '[0,)', id, 'split', 20000000 + n, 20000000 + n, 1700000000 + n, $2, $2 || ':' || id FROM ids
    `,
    [FILLER_SPLITS, MAINNET],
  )
  await client.query(
    `
    WITH ids AS (
      SELECT n, '0xf' || lpad(to_hex(n), 39, '0') AS id
      FROM generate_series(1, $1::int) AS n
    )
    INSERT INTO splits (vid, block_range, id, account, controller, distributor_fee, new_potential_controller,
      distributions_paused, distribute_direction, creator, _gs_chain, _gs_gid)
    SELECT 100000 + n, '[0,)', id, id, $3, CASE WHEN n % 3 = 0 THEN 5000 ELSE 0 END, $3,
      false, 'pull', $4, $2, $2 || ':' || id FROM ids
    `,
    [FILLER_SPLITS, MAINNET, ZERO, USER_D],
  )
}

const TABLES = [
  'accounts', 'basic_contracts', 'splits', 'split_recipients', 'vesting_modules',
  'vesting_streams', 'waterfall_modules', 'waterfall_tranches', 'liquid_splits',
  'holders', 'swappers', 'swap_balances', 'swapper_pair_overrides',
  'pass_through_wallets', 'pass_through_wallet_swap_balances',
  'pass_through_wallet_swap_balance_outputs', 'warehouse_withdraw_configs',
  'tokens', 'transactions', 'token_distributions', 'contract_account_balances',
  'contract_account_deposits', 'contract_account_withdrawals',
  'contract_account_earnings', 'uniswap_v3twap_oracles',
  'uniswap_v3twap_pair_details', 'chainlink_oracles', 'chainlink_pair_details',
  'chainlink_feeds', 'unknown_oracles', 'account_events',
  'pass_through_funds_balances', 'swap_diversifier_funds_balances', 'calls',
]

const main = async () => {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')
  const ssl = ['1', 'true', 'yes'].includes(
    (process.env.DATABASE_SSL ?? '').toLowerCase(),
  )
  const reset = process.argv.includes('--reset')

  const client = new Client({
    connectionString,
    ssl: ssl ? { rejectUnauthorized: false } : undefined,
  })
  await client.connect()
  try {
    await client.query('BEGIN')
    if (reset) {
      await client.query(`TRUNCATE ${TABLES.join(', ')}`)
    } else {
      const { rows } = await client.query('SELECT count(*)::int AS n FROM accounts')
      if (rows[0].n > 0) {
        throw new Error(
          'accounts is not empty. Run with --reset to empty every table first.',
        )
      }
    }
    await seedMainnet(client)
    await seedBase(client)
    await seedFillerSplits(client)
    await client.query('COMMIT')
    console.log('Seeded mainnet and base with synthetic data.')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    await client.end()
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
