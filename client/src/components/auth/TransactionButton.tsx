import * as React from 'react'

import { toast } from 'sonner'

import ConnectWallet from '~/components/auth/ConnectWallet'
import Button, { ButtonProps } from '~/components/ui/button'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { useSwitchConnectedNetwork } from '~/hooks/utils'
import {
  selectWeb3ConnectedAddress,
  selectWeb3ConnectedChain,
} from '~/store/splitsSlice'

type TransactionButtonProps = ButtonProps & {
  chainId: SupportedChainId
}
const TransactionButton = React.forwardRef<
  HTMLButtonElement,
  TransactionButtonProps
>((props, ref) => {
  const { chainId, eventProperties, ...buttonProps } = props
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const connectedChain = useAppSelector(selectWeb3ConnectedChain)

  const isChainMismatch = connectedChain?.id !== chainId

  const switchNetwork = useSwitchConnectedNetwork()

  if (!connectedAddress) {
    return (
      <ConnectWallet
        fluid={buttonProps.fullWidth}
        location={eventProperties?.location as string}
      />
    )
  }

  if (isChainMismatch) {
    return (
      <Button
        ref={ref}
        fullWidth={buttonProps.fullWidth}
        variant={buttonProps.variant}
        size={buttonProps.size}
        onClick={async (e) => {
          e.preventDefault()
          await switchNetwork(chainId, () => {
            toast.success(`Updated network to ${CHAIN_INFO[chainId].label}`)
          })
        }}
        eventName={'updateWalletNetwork'}
        eventProperties={
          eventProperties?.location
            ? {
                location: eventProperties.location,
              }
            : {}
        }
      >
        Update wallet network
      </Button>
    )
  }

  return <Button {...buttonProps}>{buttonProps.children}</Button>
})
TransactionButton.displayName = 'TransactionButton'
export default TransactionButton
