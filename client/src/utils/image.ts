import axios from 'axios'

export enum ImageType {
  video,
  image,
}

export async function getImageType(url: string): Promise<ImageType> {
  try {
    const response = await axios.head(url)
    const contentType = response.headers['content-type']

    if (typeof contentType !== 'string') return ImageType.image

    return contentType.toString().startsWith('video/')
      ? ImageType.video
      : ImageType.image
  } catch {
    return ImageType.image
  }
}

export const getImageURLFromIPFS = (ipfs: string) => {
  const ipfsGateway = 'https://ipfs.io/ipfs/'
  if (ipfs.startsWith('ipfs://')) {
    return ipfsGateway + ipfs.slice(7)
  }
  throw new Error('Invalid IPFS URI')
}
