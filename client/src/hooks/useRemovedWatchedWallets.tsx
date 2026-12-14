import { useLocalStorage } from 'react-use'

const useRemovedWatchedWallets = (): {
  removedWallets: string[]
  addRemovedWallet: (address: string) => void
} => {
  const [removedWallets, setRemovedWallets] = useLocalStorage<string[]>(
    'splits.removedWallets',
    [],
  )

  const addRemovedWallet = (address: string) => {
    setRemovedWallets((prevWallets) => {
      if (prevWallets) {
        if (prevWallets.includes(address)) {
          return prevWallets
        }
        return [...prevWallets, address]
      } else {
        return [address]
      }
    })
  }

  return {
    removedWallets: removedWallets || [],
    addRemovedWallet,
  }
}

export default useRemovedWatchedWallets
