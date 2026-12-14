import React from 'react'

import { PencilIcon } from '@heroicons/react/20/solid'

import ChainLogo from '~/components/ChainLogo'
import CopyableAddress from '~/components/CopyableAddress'
import SplitsToggle from '~/components/SplitsToggle'
import Tooltip from '~/components/Tooltip'
import SponsorBadge from '~/components/account-detail/SponsorBadge'
import EditLabel from '~/components/auth/LabelModal'
import LargeCurrencySmallCents from '~/components/contract-detail/LargeCurrencySmallCents'
import Button from '~/components/ui/button'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import useParseTokens from '~/hooks/useParseTokens'
import { useMultiTokenMetadata } from '~/hooks/useTokens'
import { selectLabeledAccountData } from '~/store/authSlice'
import styles from '~/styles/components/contract-detail/ContractDetailHeader.module.scss'
import { ISplit } from '~/types'
import { isMobileDevice } from '~/utils/devices'
import { isSplitSponsor } from '~/utils/splits'
import { cn } from '~/utils/tailwind-utils'
const ContractDetailHeader = ({
  split,
  isShowingTotalDistributions,
  toggleShowingTotalDistributions,
}: {
  split: ISplit
  isShowingTotalDistributions: boolean
  toggleShowingTotalDistributions: () => void
}) => {
  const { chainId, address, distributions } = split
  const isMobile = isMobileDevice()
  const labeledAccountData = useAppSelector((state) =>
    selectLabeledAccountData(state, address, chainId),
  )
  const { parseTokensToCurrency } = useParseTokens()

  const distributionTokenMetadata = useMultiTokenMetadata(
    Object.keys(split.distributions),
    split.chainId,
  )
  const distributionPricesLoading = distributionTokenMetadata.some(
    (t) => !t || t.price === undefined,
  )
  const totalDistributed = parseTokensToCurrency(
    split.distributions,
    split.chainId,
  )

  const hasDistributions = Object.keys(distributions).length

  const displayName = useDisplayName(split.address, split.chainId)

  const sponsorshipBadge = isSplitSponsor(split) ? (
    <SponsorBadge split={split} />
  ) : undefined
  return (
    <div className={styles.wrap}>
      <div className={styles['contract-header']}>
        <div className={styles['contract-title-wrap']}>
          <div className="mb-2 inline-block">{sponsorshipBadge}</div>
          <h1 className={cn(styles['contract-title'])}>
            {displayName}
            <span>
              &nbsp;
              <Tooltip
                className="inline-block"
                position="bottom"
                content={labeledAccountData ? 'Edit name' : 'Add name'}
              >
                <EditLabel address={address} chainId={chainId}>
                  <Button variant="tertiary" size={'sm'} circle>
                    <PencilIcon />
                  </Button>
                </EditLabel>
              </Tooltip>
            </span>
          </h1>
        </div>
        <div className={styles['contract-header-left']}>
          <div className={styles['contract-metadata']}>
            <div className={styles['contract-metadata-item']}>
              <div className={cn('text-s', styles.subtext)}>Network</div>
              <div className={cn(styles.text, 'flex flex-row gap-2')}>
                <ChainLogo
                  chainId={split.chainId}
                  withLabel
                  textColor="black"
                />
              </div>
            </div>
            <div className={styles['contract-metadata-item']}>
              <div className={cn('text-s', styles.subtext)}>Address</div>
              <div className={styles.text}>
                <CopyableAddress
                  address={split.address}
                  chainId={split.chainId}
                />
              </div>
            </div>
          </div>
        </div>
        <div
          className={cn(styles['contract-header-right'], {
            [styles['selected']]: isShowingTotalDistributions,
          })}
        >
          {hasDistributions && !isMobile ? (
            <button onClick={toggleShowingTotalDistributions}>
              <div className={styles.label}>Total Distributed</div>
              <div className={cn(styles.amount)}>
                {distributionPricesLoading ? (
                  <div className="ml-auto h-8 w-28 animate-pulse rounded bg-black/5 dark:bg-white/5" />
                ) : (
                  <LargeCurrencySmallCents amount={totalDistributed} />
                )}
              </div>
              <div className={styles['button-text']}>
                View Breakdown
                <SplitsToggle
                  isEnabled={isShowingTotalDistributions}
                  setValue={() => {}}
                  wrapperComponent={'div'}
                />
              </div>
            </button>
          ) : (
            <div>
              <div className={styles.label}>Total Distributed</div>
              <div className={cn(styles.amount)}>
                {distributionPricesLoading ? (
                  <div className="ml-auto h-8 w-28 animate-pulse rounded bg-black/5 dark:bg-white/5" />
                ) : (
                  <LargeCurrencySmallCents amount={totalDistributed} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ContractDetailHeader
