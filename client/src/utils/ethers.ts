import { providers } from 'ethers'
import { HttpTransport, PublicClient } from 'viem'

export const publicClientToProvider = (publicClient: PublicClient) => {
  const { chain, transport } = publicClient
  if (!chain) throw new Error('Invalid public client, chain required')

  const network = {
    chainId: chain.id,
    name: chain.name,
    ensAddress: chain.contracts?.ensRegistry?.address,
  }
  if (transport.type === 'fallback')
    return new providers.FallbackProvider(
      (transport.transports as ReturnType<HttpTransport>[]).map(
        ({ value }) => new providers.JsonRpcProvider(value?.url, network),
      ),
    )
  return new providers.JsonRpcProvider(transport.url, network)
}
