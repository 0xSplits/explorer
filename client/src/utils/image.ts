export const getImageURLFromIPFS = (ipfs: string) => {
  const ipfsGateway = 'https://ipfs.io/ipfs/'
  if (ipfs.startsWith('ipfs://')) {
    return ipfsGateway + ipfs.slice(7)
  }
  throw new Error('Invalid IPFS URI')
}
