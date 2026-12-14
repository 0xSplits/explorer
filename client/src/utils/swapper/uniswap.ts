import {
  TradeType,
  Currency,
  CurrencyAmount,
  Percent,
  Token,
  ChainId,
  WETH9,
} from '@uniswap/sdk-core'
import {
  AlphaRouter,
  nativeOnChain,
  SUPPORTED_CHAINS,
  SwapRoute,
  SwapOptionsUniversalRouter,
  SwapOptionsSwapRouter02,
} from '@uniswap/smart-order-router'
import { UniversalRouterVersion } from '@uniswap/universal-router-sdk'
import {
  decodeAbiParameters,
  decodeFunctionData,
  encodeAbiParameters,
  encodeFunctionData,
  parseAbi,
} from 'viem'

import { ADDRESS_ZERO } from '~/constants/addresses'
import { CHAIN_INFO, SupportedChainId, SwapType } from '~/constants/chains'
import { IAddress } from '~/types'
import { publicClientToProvider } from '~/utils/ethers'
import { getReadPublicClient } from '~/utils/requests'
import { SWAP_SLIPPAGE_TOLERANCE_PERCENT } from '~/utils/swapper/constants'

export const SLIPPAGE_TOLERANCE = new Percent(
  SWAP_SLIPPAGE_TOLERANCE_PERCENT * 100,
  10_000,
) // 0.5%
const TRADE_TIME_LIMIT = 60 * 5 // 5 minutes

const UniswapSupportedChains = SUPPORTED_CHAINS.slice() as SupportedChainId[]

export const isUniswapSupportedChain = (chainId: SupportedChainId): boolean => {
  return UniswapSupportedChains.includes(chainId)
}

export const getTradeBytes = async (
  chainId: SupportedChainId,
  recipient: string,
  outputTokenData: { address: string; decimals: number },
  inputTokenData: { address: string; decimals: number; amount: bigint },
): Promise<SwapRoute> => {
  if (!isUniswapSupportedChain(chainId))
    throw new Error('Invalid chain for uniswap')

  const inputToken = getUniswapToken(
    chainId,
    inputTokenData.address,
    inputTokenData.decimals,
  )
  const outputToken = getUniswapToken(
    chainId,
    outputTokenData.address,
    outputTokenData.decimals,
  )

  const buyFeeBps = await getTokenBuyFees(outputToken, chainId)

  const uniswapRouter = CHAIN_INFO[chainId].supportedRouter

  if (uniswapRouter === SwapType.SWAP_ROUTER_02)
    return getTradeBytesForSwapRouter(
      chainId,
      recipient,
      outputTokenData,
      inputTokenData,
      buyFeeBps,
      inputToken,
      outputToken,
    )
  else if (uniswapRouter === SwapType.UNIVERSAL_ROUTER)
    return getTradeBytesForUniversalRouter(
      chainId,
      recipient,
      outputTokenData,
      inputTokenData,
      buyFeeBps,
      inputToken,
      outputToken,
    )
  else throw new Error('Invalid router type')
}

const getTradeBytesForUniversalRouter = async (
  chainId: SupportedChainId,
  recipient: string,
  outputTokenData: { address: string; decimals: number },
  inputTokenData: { address: string; decimals: number; amount: bigint },
  buyFeeBps: Percent,
  inputToken: Currency,
  outputToken: Currency,
) => {
  const ethersProvider = publicClientToProvider(getReadPublicClient(chainId))
  const router = new AlphaRouter({
    chainId: chainId as ChainId,
    provider: ethersProvider,
  })
  const options: SwapOptionsUniversalRouter = {
    recipient,
    slippageTolerance: getSlippage(buyFeeBps),
    type: SwapType.UNIVERSAL_ROUTER,
    // smart-order-router pins universal-router-sdk v4 while we depend on v5, so
    // the two `UniversalRouterVersion` enums are nominally distinct copies with
    // identical runtime values ("1.2"). Cast to the type the consumer expects.
    version:
      UniversalRouterVersion.V1_2 as SwapOptionsUniversalRouter['version'],
    deadlineOrPreviousBlockhash:
      Math.floor(Date.now() / 1000) + TRADE_TIME_LIMIT,
  }

  const routingConfig = {
    enableFeeOnTransferFeeFetching: true,
  }

  const route = await router.route(
    CurrencyAmount.fromRawAmount(inputToken, inputTokenData.amount.toString()),
    outputToken,
    TradeType.EXACT_INPUT,
    options,
    routingConfig,
  )

  if (!route || !route.methodParameters)
    throw new Error(
      `Unable to find route for ${inputTokenData.address} and ${outputTokenData.address}`,
    )

  // extract the args for the execute call going to the UniversalRouter
  const { args } = decodeFunctionData({
    abi: UniversalRouterABI,
    data: route.methodParameters.calldata as IAddress,
  })

  // extract the commands and commandBytes from the args
  const commands: string[] | null = args[0].slice(2).match(/.{1,2}/g)
  const commandBytes = args[1]

  if (!commands) throw new Error('Invalid calldata for UniversalRouter')

  // modify the commands to change isUserPayer to false for V3_SWAP_EXACT_IN
  const newCommandBytes = commands.map((command, i) => {
    // 00 is V3_SWAP_EXACT_IN
    if (command === '00') {
      // execute
      const values = decodeAbiParameters(
        [
          { name: 'recipient', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'minAmountOut', type: 'uint256' },
          { name: 'path', type: 'bytes' },
          { name: 'isUserPayer', type: 'bool' },
        ],
        commandBytes[i],
      )

      // change isUserPayer to false since we are sending the funds to the router
      return encodeAbiParameters(
        [
          { name: 'recipient', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'minAmountOut', type: 'uint256' },
          { name: 'path', type: 'bytes' },
          { name: 'isUserPayer', type: 'bool' },
        ],
        [values[0], values[1], values[2], values[3], false],
      )
    } else return commandBytes[i]
  })

  // encode the new commandBytes
  const newCalldata = encodeFunctionData({
    abi: UniversalRouterABI,
    functionName: 'execute',
    args: [args[0], newCommandBytes, args[2]],
  })

  // update the route with the new calldata
  route.methodParameters.calldata = newCalldata
  return route
}

const getTradeBytesForSwapRouter = async (
  chainId: SupportedChainId,
  recipient: string,
  outputTokenData: { address: string; decimals: number },
  inputTokenData: { address: string; decimals: number; amount: bigint },
  buyFeeBps: Percent,
  inputToken: Currency,
  outputToken: Currency,
) => {
  const options: SwapOptionsSwapRouter02 = {
    recipient,
    slippageTolerance: getSlippage(buyFeeBps),
    type: SwapType.SWAP_ROUTER_02,
    deadline: Math.floor(Date.now() / 1000) + TRADE_TIME_LIMIT,
  }

  const routingConfig = {
    enableFeeOnTransferFeeFetching: true,
  }

  const ethersProvider = publicClientToProvider(getReadPublicClient(chainId))
  const router = new AlphaRouter({
    chainId: chainId as ChainId,
    provider: ethersProvider,
  })

  const route = await router.route(
    CurrencyAmount.fromRawAmount(inputToken, inputTokenData.amount.toString()),
    outputToken,
    TradeType.EXACT_INPUT,
    options,
    routingConfig,
  )

  if (!route || !route.methodParameters)
    throw new Error(
      `Unable to find route for ${inputTokenData.address} and ${outputTokenData.address}`,
    )

  return route
}

const getUniswapToken = (
  chainId: number,
  address: string,
  decimals: number,
): Currency => {
  if (address === ADDRESS_ZERO) return nativeOnChain(chainId)

  return new Token(chainId, address, decimals)
}

export const getCustomSwapRoute = (
  chainId: SupportedChainId,
  inputTokenAddress: string,
  inputTokenDecimals: number,
  inputAmount: bigint,
): SwapRoute => {
  const inputToken = getUniswapToken(
    chainId,
    inputTokenAddress,
    inputTokenDecimals,
  )

  return {
    quote: CurrencyAmount.fromRawAmount(inputToken, inputAmount.toString()),
  } as SwapRoute
}

function getSlippage(buyFeeBps: Percent): Percent {
  return SLIPPAGE_TOLERANCE.add(buyFeeBps)
}

async function getTokenBuyFees(
  outputToken: Currency,
  chainId: SupportedChainId,
): Promise<Percent> {
  if (chainId !== ChainId.MAINNET) return new Percent(0)
  const client = getReadPublicClient(chainId)
  try {
    const data = await client.simulateContract({
      address: '0x19C97dc2a25845C7f9d1d519c8C2d4809c58b43f',
      abi: FEE_ON_TRANSFER_ABI,
      functionName: 'validate',
      args: [
        outputToken.wrapped.address as `0x${string}`,
        WETH9[chainId].address as `0x${string}`,
        BigInt(10_000),
      ],
    })
    return new Percent(Number(data.result.buyFeeBps), 10_000)
  } catch {
    return new Percent(0)
  }
}

const FEE_ON_TRANSFER_ABI = [
  {
    inputs: [{ internalType: 'address', name: '_factoryV2', type: 'address' }],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  { inputs: [], name: 'PairLookupFailed', type: 'error' },
  { inputs: [], name: 'SameToken', type: 'error' },
  {
    inputs: [
      { internalType: 'address[]', name: 'tokens', type: 'address[]' },
      { internalType: 'address', name: 'baseToken', type: 'address' },
      { internalType: 'uint256', name: 'amountToBorrow', type: 'uint256' },
    ],
    name: 'batchValidate',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'buyFeeBps', type: 'uint256' },
          { internalType: 'uint256', name: 'sellFeeBps', type: 'uint256' },
        ],
        internalType: 'struct TokenFees[]',
        name: 'fotResults',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '', type: 'address' },
      { internalType: 'uint256', name: 'amount0', type: 'uint256' },
      { internalType: 'uint256', name: '', type: 'uint256' },
      { internalType: 'bytes', name: 'data', type: 'bytes' },
    ],
    name: 'uniswapV2Call',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'token', type: 'address' },
      { internalType: 'address', name: 'baseToken', type: 'address' },
      { internalType: 'uint256', name: 'amountToBorrow', type: 'uint256' },
    ],
    name: 'validate',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'buyFeeBps', type: 'uint256' },
          { internalType: 'uint256', name: 'sellFeeBps', type: 'uint256' },
        ],
        internalType: 'struct TokenFees',
        name: 'fotResult',
        type: 'tuple',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const

const UniversalRouterABI = parseAbi([
  'function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) external',
])
