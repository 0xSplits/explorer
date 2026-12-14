import React, { useCallback, useEffect, useState } from 'react'

import { InformationCircleIcon } from '@heroicons/react/20/solid'
import { useForm, SubmitHandler } from 'react-hook-form'

import Group from '~/components/Group'
import Tooltip from '~/components/Tooltip'
import TextInput from '~/components/inputs/TextInput'
import ToggleInput from '~/components/inputs/ToggleInput'
import {
  Dialog,
  DialogTrigger,
  SplitsDialogContent,
} from '~/components/ui/dialog'
import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { useLabelAccounts } from '~/hooks/useRequests'
import { useAllChainIds, useGlobalToggle } from '~/hooks/utils'
import { selectAuthUser, selectLabel } from '~/store/authSlice'
import { IAddress } from '~/types'
import { isContract as verifyIsContract } from '~/utils/addresses'
import { sendTrackingData } from '~/utils/tracking'

type SetLabelForm = {
  label: string
  isGlobal: boolean
}

const EditLabel = ({
  address,
  chainId,
  children,
}: {
  address: IAddress
  chainId?: SupportedChainId
  children: React.ReactNode
}): JSX.Element => {
  const [open, setOpen] = useState(false)
  const { setLoginModalState } = useAuth()
  const authUser = useAppSelector(selectAuthUser)

  if (!authUser) {
    return (
      <div onClick={() => setLoginModalState(true)} className="cursor-pointer">
        {children}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <EditLabelDialogContent
        address={address}
        chainId={chainId}
        onClose={() => setOpen(false)}
      />
    </Dialog>
  )
}

export const EditLabelDialogContent = ({
  address,
  chainId,
  onBack,
  onClose,
}: {
  address: IAddress
  chainId?: SupportedChainId
  onBack?: () => void
  onClose?: () => void
}): JSX.Element => {
  const { globalToggle, setGlobalToggle } = useGlobalToggle()
  const currentLabel =
    useAppSelector((state) => selectLabel(state, address, chainId)) ?? ''

  const [isGlobalToggleChanged, setIsGlobalToggleChanged] = useState(false)
  const { isProcessing: isProcessingSet, setLabel } = useLabelAccounts()
  const { isProcessing: isProcessingRemove, removeLabel } = useLabelAccounts()

  const [isContract, setIsContract] = useState(false)

  const { control, handleSubmit, setValue, watch } = useForm<SetLabelForm>({
    defaultValues: {
      label: currentLabel ?? '',
      isGlobal: isContract ? globalToggle : false,
    },
  })
  const label = watch('label')

  const isLabeled = !!currentLabel

  const isLabelChanged = label.trim() !== currentLabel
  const allChainIds = useAllChainIds()

  useEffect(() => {
    async function checkIsContract() {
      if (await verifyIsContract(address)) {
        setIsContract(true)
        setValue('isGlobal', !!globalToggle)
      }
    }
    checkIsContract()
  }, [address, globalToggle, isContract, setValue])

  const onSubmit: SubmitHandler<SetLabelForm> = useCallback(
    ({ label, isGlobal }) => {
      const chainIds = chainId ? [chainId] : allChainIds

      if (label.trim().length === 0 && isLabeled) {
        sendTrackingData('removeLabel', {
          address,
          chainId,
          label: currentLabel,
        })
        removeLabel(address, chainIds, onClose)
      } else if (isLabelChanged || isGlobalToggleChanged) {
        sendTrackingData('setLabel', {
          address,
          chainId,
          label,
          isGlobal,
        })
        setLabel(address, chainIds, label.trim(), isGlobal, onClose)
      }
    },
    [
      address,
      allChainIds,
      chainId,
      currentLabel,
      isGlobalToggleChanged,
      isLabelChanged,
      isLabeled,
      onClose,
      removeLabel,
      setLabel,
    ],
  )

  return (
    <SplitsDialogContent
      id="editLabel"
      onBack={onBack}
      title={`${isLabeled ? 'Edit ' : 'Add'} name ${
        chainId ? ` on ${CHAIN_INFO[chainId].viemChain.name}` : ''
      }`}
      appButton={{
        text: 'Save',
        variant: 'appAction',
        isDisabled:
          isProcessingRemove || !(isLabelChanged || isGlobalToggleChanged),
        onClick: handleSubmit(onSubmit),
        eventName: 'saveLabel',
        eventProperties: {
          address,
          chainId,
          isLabeled,
          isLabelChanged,
          isGlobalToggleChanged,
        },
        isLoading: isProcessingSet || isProcessingRemove,
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Group label="Account name">
            <TextInput
              control={control}
              inputName={'label'}
              placeholder={'Enter name'}
              required={false}
              autoFocus={true}
            />
          </Group>
          {isContract && (
            <div className="flex items-center justify-end space-x-2">
              <div className="flex items-center space-x-1">
                <Tooltip
                  content={'Approved public names will be visible to all users'}
                  delay={5}
                >
                  <InformationCircleIcon className="ml-1 hidden h-3.5 w-3.5 opacity-20 transition md:flex" />
                </Tooltip>
                <div className="text-xs">Make name public</div>
              </div>
              <ToggleInput
                control={control}
                inputName={'isGlobal'}
                setValue={(enabled) => {
                  setValue('isGlobal', enabled)
                  setGlobalToggle(enabled)
                  if (!isGlobalToggleChanged) {
                    setIsGlobalToggleChanged(true)
                  }
                }}
              />
            </div>
          )}
        </div>
      </form>
    </SplitsDialogContent>
  )
}

export default EditLabel
