'use client'

import React, { useEffect, useState } from 'react'

import { useRouter } from 'next/navigation'
import { mainnet, sepolia } from 'viem/chains'

import AccountType from '~/components/AccountType'
import Group from '~/components/Group'
import SplitsLink from '~/components/Link'
import List from '~/components/List'
import Message from '~/components/Message'
import InputRow from '~/components/inputs/InputRow'
import NetworkSelectInput from '~/components/inputs/custom/NetworkSelectInput'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { selectTestnetMode } from '~/store/authSlice'
import { selectWeb3Chain } from '~/store/splitsSlice'
import { isTestnet } from '~/utils'
export default function NewContract(): JSX.Element {
  const chain = useAppSelector(selectWeb3Chain)
  const router = useRouter()
  const testnetMode = useAppSelector(selectTestnetMode)
  const defaultChain = testnetMode ? sepolia : mainnet

  const [selectedChainId, setSelectedChainId] = useState<SupportedChainId>(
    chain ? chain.id : defaultChain.id,
  )

  useEffect(() => {
    if (router) {
      router.push(`/new?chainId=${selectedChainId}`)
    }
  }, [router, selectedChainId])

  const supportsSwapper = CHAIN_INFO[selectedChainId].supportsSwapper
  const supportsWaterfall = CHAIN_INFO[selectedChainId].supportsWaterfall
  const supportsLiquidSplits = CHAIN_INFO[selectedChainId].supportsLiquidSplits

  const contracts = [
    {
      title: 'Split',
      description: 'Set the percent of future income each account receives',
      link: '/new/split',
      icon: <AccountType type="split" size={20} />,
      isEnabled: true,
    },
    {
      title: 'Swapper',
      description: 'Swap all incoming tokens into a specified output token',
      link: '/new/swapper',
      icon: <AccountType type="swapper" size={20} />,
      isEnabled: supportsSwapper,
    },
    {
      title: 'Waterfall',
      description: 'Set the order & amount each account gets paid',
      link: '/new/waterfall',
      icon: <AccountType type="waterfall" size={20} />,
      isEnabled: supportsWaterfall,
    },
    {
      title: 'Liquid Split',
      description: 'Let recipients transfer their shares in a Split using NFTs',
      link: '/new/split?type=liquid',
      icon: <AccountType type="liquidSplit" size={20} />,
      isEnabled: supportsLiquidSplits,
    },
    {
      title: 'Diversifier',
      description:
        'Automatically diversify an income stream into designated tokens',
      link: '/new/diversifier',
      icon: <AccountType type="passThroughWallet" size={20} />,
      isEnabled: supportsSwapper,
    },
  ]

  return (
    <OneColumnLayout narrow>
      <div className="space-y-12 rounded-3xl bg-white p-6 dark:bg-black">
        <div className="space-y-6">
          <div className="text-xl font-medium">New Contract</div>
          <div className="text-sm">
            Create a new smart contract that automatically routes onchain
            payments to different destinations. All contracts are audited and
            100% free to use.
          </div>
        </div>
        <div className="space-y-2">
          <Group>
            <InputRow
              label={'Network'}
              input={
                <NetworkSelectInput
                  selectedOption={selectedChainId}
                  emptyText="Select a network"
                  selectValue={(value) => {
                    setSelectedChainId(value as SupportedChainId)
                  }}
                />
              }
            />
          </Group>
          <div className="px-3 text-xs text-gray-500">
            This is the network on which your contract will be deployed
          </div>
        </div>
        {isTestnet(selectedChainId) && (
          <Message variant="info">
            <div>
              To view contracts created on testnets, turn on testnet mode from{' '}
              <SplitsLink requireAuth path="/settings#testnet-mode" underline>
                Settings
              </SplitsLink>
            </div>
          </Message>
        )}
        <List
          footer="Select a contract to get started"
          items={contracts.map((c) => ({
            content: c.title,
            image: c.icon,
            isDisabled: !c.isEnabled,
            tooltip: !c.isEnabled ? 'Coming soon' : undefined,
            href: {
              path:
                c.link === '/new/split?type=liquid'
                  ? `${c.link}&chainId=${selectedChainId}`
                  : `${c.link}?chainId=${selectedChainId}`,
              newTab: false,
            },
          }))}
        />
      </div>
    </OneColumnLayout>
  )
}
