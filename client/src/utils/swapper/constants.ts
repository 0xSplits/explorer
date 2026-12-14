import {
  arbitrum,
  aurora,
  avalanche,
  base,
  cronos,
  fantom,
  mainnet,
  optimism,
  polygon,
  polygonZkEvm,
  scroll,
  zkSync,
  bsc,
  linea,
} from 'viem/chains'

// 0.5%
export const SWAP_SLIPPAGE_TOLERANCE_PERCENT = 0.5

export const KYBERSWAP_API = `https://aggregator-api.kyberswap.com`

export const kyberSwapChainName: { [chainId: number]: string } = {
  [mainnet.id]: 'ethereum',
  [bsc.id]: `bsc`,
  [arbitrum.id]: `arbitrum`,
  [polygon.id]: `polygon`,
  [optimism.id]: `optimism`,
  [avalanche.id]: `avalanche`,
  [base.id]: `base`,
  [cronos.id]: `cronos`,
  [zkSync.id]: `zksync`,
  [fantom.id]: `fantom`,
  [linea.id]: `linea`,
  [polygonZkEvm.id]: `polygon-zkevm`,
  [aurora.id]: `aurora`,
  [scroll.id]: `scroll`,
}
export const KyberSwapSupportedChainIds = Object.keys(kyberSwapChainName).map(
  (id) => parseInt(id),
)
