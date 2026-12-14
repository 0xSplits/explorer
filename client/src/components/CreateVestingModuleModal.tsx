import React, { useEffect, useState } from 'react'

import { Dialog } from '@headlessui/react'
import { ArrowRightIcon, XMarkIcon } from '@heroicons/react/20/solid'
import { useForm, SubmitHandler } from 'react-hook-form'
import { usePromise } from 'react-use'

import Link from '~/components/Link'
import Modal from '~/components/Modal'
import SplitsAvatar from '~/components/SplitsAvatar'
import Button from '~/components/ui/button'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import { useCreateVestingModule } from '~/hooks/useVestActions'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { vestingModuleLookup } from '~/subgraph'
import { IAddress } from '~/types'
import { getAddress, shortenAddress } from '~/utils/addresses'
import { getNativeTokenSymbol } from '~/utils/display'
import { daysToSeconds } from '~/utils/numbers'
import { sendTrackingData } from '~/utils/tracking'

type CreateVestingModuleForm = {
  vestingPeriod: number
}

const CreateVestingModuleModal = ({
  beneficiary,
  setIsModalOpen,
  cancelButtonRef,
}: {
  beneficiary: IAddress
  setIsModalOpen: (arg0: boolean) => void
  cancelButtonRef: React.MutableRefObject<null>
}): JSX.Element => {
  const chain = useAppSelector(selectWeb3Chain)
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const { createVestingModule, isProcessing: isCreatingVestingModule } =
    useCreateVestingModule()
  const [isProcessing, setIsProcessing] = useState(false)
  const [existingVestingModule, setExistingVestingModule] = useState('')

  const accountName = useDisplayName(beneficiary, chain?.id)

  const mounted = usePromise()
  const { register, watch, handleSubmit, reset } =
    useForm<CreateVestingModuleForm>()
  const vestingPeriod = watch('vestingPeriod')

  const onSubmit: SubmitHandler<CreateVestingModuleForm> = async ({
    vestingPeriod,
  }) => {
    if (!chain) throw new Error('chain not found')

    // Check for existing module
    setIsProcessing(true)
    const existingModuleId = await mounted(
      vestingModuleLookup(beneficiary, daysToSeconds(vestingPeriod), chain.id),
    )
    setIsProcessing(false)
    if (existingModuleId) {
      setExistingVestingModule(existingModuleId)
      return
    }

    // Create new module
    await mounted(
      createVestingModule(beneficiary, daysToSeconds(vestingPeriod)),
    )
    setIsModalOpen(false)
    reset()
  }

  const closeModal = () => {
    setIsModalOpen(false)
    sendTrackingData('closeCreateVestingModuleModal', {
      beneficiary,
    })
  }

  useEffect(() => {
    setExistingVestingModule('')
  }, [vestingPeriod])

  return (
    <Modal onClose={closeModal} initialFocus={cancelButtonRef}>
      <div className={'flex min-h-screen items-center justify-center'}>
        <Dialog.Overlay className={'fixed inset-0 z-40'} />
        <div
          className={
            'z-50 mx-2 w-full max-w-sm space-y-4 rounded border border-gray-200 bg-white p-4 md:mx-auto md:p-5 dark:border-white/10 dark:bg-black'
          }
        >
          <Dialog.Title className={'flex items-center justify-between'}>
            <div>New Vesting Module</div>
            <button
              ref={cancelButtonRef}
              onClick={closeModal}
              className={
                'opacity-50 transition hover:opacity-100 focus:outline-none'
              }
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </Dialog.Title>
          <div className="space-y-4">
            <div className="text-xs leading-relaxed">
              A Vesting Module gradually sends all {getNativeTokenSymbol(chain)}{' '}
              &amp; ERC20s it receives to the Beneficiary over the Vesting
              Period.
            </div>
            <div className="space-y-1.5">
              <div className="text-xs">Beneficiary</div>
              <div className="flex w-full cursor-not-allowed items-center space-x-2 rounded border border-gray-200 bg-transparent p-2 text-sm dark:border-gray-700 dark:bg-transparent">
                <SplitsAvatar address={beneficiary} size={20} />
                <div>{accountName}</div>
              </div>
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className={`space-y-4`}>
            <div className={'grid w-full grid-cols-1 gap-5'}>
              <div className={'relative space-y-1.5 md:col-span-1'}>
                <label className="text-xs">Vesting Period (in days)</label>
                <input
                  placeholder={'365'}
                  type={'number'}
                  autoComplete={'off'}
                  disabled={
                    !connectedAddress || isProcessing || isCreatingVestingModule
                  }
                  {...register('vestingPeriod', {
                    required: {
                      value: true,
                      message: 'Required',
                    },
                  })}
                  required
                  min={1}
                  max={365 * 10}
                  className={`overflow-hidden' w-full rounded border border-gray-200 bg-transparent p-2 text-sm transition focus:outline-none focus:ring-2 dark:border-gray-700`}
                />
              </div>
              {existingVestingModule ? (
                <div
                  className={
                    'space-y-3 border-t border-gray-200 pt-3 dark:border-gray-800'
                  }
                >
                  <div className="space-y-1">
                    <div className="text-sm font-medium">
                      An identical Vesting Module already exists
                    </div>
                    <p className="text-xs">
                      The below vesting module is identical to the one
                      you&apos;ve tried to create. Either use the existing
                      module, or change the vesting period to create a new one.
                    </p>
                  </div>
                  <Link path={`/accounts/${existingVestingModule}`}>
                    <a
                      className={
                        'dark:hover-bg-gray-900 flex w-full items-center justify-between rounded border border-gray-200 p-2 text-sm transition hover:bg-gray-50 dark:border-gray-800'
                      }
                    >
                      <div className="flex items-center">
                        <SplitsAvatar
                          address={getAddress(existingVestingModule)}
                          size={20}
                          className={'pr-2'}
                        />
                        {shortenAddress(existingVestingModule)}
                      </div>
                      <ArrowRightIcon className="h-4 w-4" />
                    </a>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <Button
                    fullWidth
                    isDisabled={
                      !!existingVestingModule ||
                      !vestingPeriod ||
                      vestingPeriod <= 0 ||
                      vestingPeriod > 365 * 10
                    }
                    type="submit"
                    eventName={'clickedCreateVestingModule'}
                    eventProperties={{
                      beneficiary,
                      vestingPeriod,
                    }}
                    isLoading={isProcessing || isCreatingVestingModule}
                  >
                    {connectedAddress
                      ? 'Create Vesting Module'
                      : 'Wallet not conneected'}
                  </Button>
                  <div className="text-center text-xs text-gray-400 dark:text-gray-500">
                    Vesting Modules are immutable smart contracts. Double check
                    the Vesting Period is correct before submitting.
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </Modal>
  )
}

export default CreateVestingModuleModal
