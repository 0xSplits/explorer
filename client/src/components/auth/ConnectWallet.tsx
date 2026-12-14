import * as React from 'react'
import { useState } from 'react'

import {
  ArrowTopRightOnSquareIcon,
  Cog6ToothIcon,
  EnvelopeIcon,
  Square2StackIcon,
  WalletIcon,
} from '@heroicons/react/20/solid'
import { UserCircleIcon } from '@heroicons/react/24/outline'
import { useConnectModal } from '@rainbow-me/rainbowkit'
import { usePathname } from 'next/navigation'
import { useDisconnect } from 'wagmi'

import List from '~/components/List'
import SplitsAvatar from '~/components/SplitsAvatar'
import CustomLogoutIcon from '~/components/custom-icons/CustomLogoutIcon'
import Button from '~/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  SplitsDialogContent,
} from '~/components/ui/dialog'
import { CHAIN_INFO } from '~/constants/chains'
import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { selectAuthUser } from '~/store/authSlice'
import {
  selectWeb3ConnectedAddress,
  selectWeb3ConnectedChain,
} from '~/store/splitsSlice'
import { isSupportedChainId } from '~/utils'
import {
  getExplorerAddressLinkChainId,
  shortenAddress,
} from '~/utils/addresses'
import { copyToClipboard } from '~/utils/copyToClipboard'

export default function ConnectWallet({
  fluid,
  location,
  preventDefault,
}: {
  fluid?: boolean
  location?: string
  preventDefault?: boolean
}): JSX.Element {
  const { openConnectModal } = useConnectModal()

  return (
    <Button
      type="button"
      fullWidth={fluid}
      onClick={(e) => {
        if (preventDefault) {
          e.preventDefault()
        }
        if (openConnectModal) {
          openConnectModal()
        }
      }}
      eventName={'openConnectWallet'}
      eventProperties={
        location
          ? {
              location,
            }
          : {}
      }
    >
      <div>
        Connect<span className="hidden md:inline">&nbsp;Wallet</span>
      </div>
    </Button>
  )
}

export const ConnectWalletMobile = ({ location }: { location: string }) => {
  const authUser = useAppSelector(selectAuthUser)
  const { setLoginModalState } = useAuth()
  const { openConnectModal } = useConnectModal()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const { disconnect } = useDisconnect()
  const connectedChain = useAppSelector(selectWeb3ConnectedChain)
  const pathname = usePathname()

  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>
        {!connectedAddress && !authUser && (
          <Button
            type="button"
            fullWidth
            eventName={'openConnectWalletMobile'}
            size="sm"
            eventProperties={{
              location,
            }}
          >
            Connect
          </Button>
        )}
        {authUser && !connectedAddress && (
          <UserCircleIcon className="w-5 text-gray-500" />
        )}
        {connectedAddress && (
          <SplitsAvatar address={connectedAddress} size={28} />
        )}
      </DialogTrigger>
      <SplitsDialogContent
        id="connect"
        title={authUser ? 'Account' : 'Connect'}
      >
        <>
          <List
            header="Email"
            footer={
              authUser
                ? undefined
                : 'Track crosschain activity and earnings for multiple wallets'
            }
            items={[
              authUser
                ? {
                    content: 'Settings',
                    meta: authUser.email,
                    image: <Cog6ToothIcon className="w-5" />,
                    href: { path: '/settings', newTab: false },
                    onClick: () => {
                      if (pathname === '/settings/') {
                        setOpen(false)
                      }
                    },
                  }
                : {
                    content: 'Sign in or register',
                    image: <EnvelopeIcon className="w-5" />,
                    onClick: () => setLoginModalState(true),
                  },
            ]}
          />
          <List
            header="Wallet"
            footer={
              connectedAddress
                ? undefined
                : 'Sign and submit onchain transactions'
            }
            items={
              connectedAddress
                ? [
                    {
                      content: 'Copy address',
                      onClick: () =>
                        copyToClipboard(connectedAddress, 'Address copied!'),
                      meta: shortenAddress(connectedAddress),
                      image: <Square2StackIcon className="w-5" />,
                    },
                    ...(connectedChain && isSupportedChainId(connectedChain.id)
                      ? [
                          {
                            content: `Open ${
                              CHAIN_INFO[connectedChain.id].explorerName
                            }`,
                            image: (
                              <ArrowTopRightOnSquareIcon className="w-5" />
                            ),
                            href: {
                              path: getExplorerAddressLinkChainId(
                                connectedAddress,
                                connectedChain.id,
                              ) as string,
                              newTab: true,
                            },
                          },
                        ]
                      : []),
                    {
                      content: 'Disconnect',
                      image: <CustomLogoutIcon className="w-5" />,
                      onClick: () => disconnect(),
                    },
                  ]
                : [
                    {
                      content: 'Connect wallet',
                      image: <WalletIcon className="w-5" />,
                      onClick: openConnectModal,
                    },
                  ]
            }
          />
        </>
      </SplitsDialogContent>
    </Dialog>
  )
}
