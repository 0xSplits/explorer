import React, { useEffect } from 'react'

import { groupBy } from 'lodash'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { getAddress, isAddress } from 'viem'

import ChainLogo from '~/components/ChainLogo'
import Group from '~/components/Group'
import Message from '~/components/Message'
import AddressInput from '~/components/inputs/AddressInput'
import TextInput from '~/components/inputs/TextInput'
import MultiNetworkCheckboxInput from '~/components/inputs/custom/MultiNetworkCheckboxInput'
import { SplitsDialogContent } from '~/components/ui/dialog'
import { SupportedChainId } from '~/constants/chains'
import { useAppSelector } from '~/hooks/redux'
import { AddressBookData } from '~/hooks/useAddressBook'
import { useLabelAccounts } from '~/hooks/useRequests'
import { useAllChainIds } from '~/hooks/utils'
import { selectAllLabeledAccounts } from '~/store/authSlice'
import { shortenAddress } from '~/utils/addresses'

interface AddressBookDialogProps {
  onClose: () => void
  state: AddressBookDialogState
  selectedEntry?: AddressBookData
}

type AddressBookEntryForm = {
  label: string
  address: string
  chainIds: SupportedChainId[]
}

export type AddressBookDialogState = 'new' | 'edit' | 'delete' | undefined

const AddressBookDialog: React.FC<AddressBookDialogProps> = ({
  onClose,
  state,
  selectedEntry,
}) => {
  if (state === 'new') {
    return <EntryDialog onClose={onClose} />
  } else if (state === 'edit') {
    return <EntryDialog onClose={onClose} selectedEntry={selectedEntry} />
  } else if (state === 'delete') {
    if (!selectedEntry) throw new Error('No selected entry')
    return <DeleteEntryDialog onClose={onClose} selectedEntry={selectedEntry} />
  } else {
    return null
  }
}

const EntryDialog: React.FC<Omit<AddressBookDialogProps, 'state'>> = ({
  onClose,
  selectedEntry,
}) => {
  const { isProcessing: isProcessingSet, setLabel } = useLabelAccounts()
  const { isProcessing: isProcessingRemove, removeLabel } = useLabelAccounts()
  const isEditing = selectedEntry !== undefined
  const labels = useAppSelector(selectAllLabeledAccounts)

  const allChainIds = useAllChainIds()

  const { control, setValue, setError, handleSubmit, reset, watch } =
    useForm<AddressBookEntryForm>({
      defaultValues: selectedEntry || {
        label: '',
        address: '',
        chainIds: allChainIds,
      },
    })

  useEffect(() => {
    if (isEditing) reset()
  }, [isEditing, reset])

  const address = watch('address')
  const chainIds = watch('chainIds')
  const label = watch('label')

  const chainIdsToAdd = chainIds.filter(
    (chainId) => !selectedEntry?.chainIds.includes(chainId),
  )

  const chainIdsToRemove = isEditing
    ? selectedEntry.chainIds.filter((chainId) => !chainIds.includes(chainId))
    : []

  const existingLabels = groupBy(
    labels.filter(
      (label) =>
        isAddress(address) &&
        label.address === getAddress(address) &&
        chainIdsToAdd.includes(label.chainId),
    ),
    'label',
  )

  const onSubmit = async (data: AddressBookEntryForm) => {
    if (isEditing && !selectedEntry) throw new Error('No selected entry')
    if (!isAddress(data.address)) throw new Error('Invalid address')
    const formattedAddress = getAddress(data.address)

    const removeLabelsPromise =
      chainIdsToRemove.length === 0
        ? Promise.resolve()
        : removeLabel(formattedAddress, chainIdsToRemove)

    const addLabelsPromise = setLabel(
      formattedAddress,
      isLabelChanged ? data.chainIds : chainIdsToAdd,
      data.label,
      false,
    )

    await Promise.all([removeLabelsPromise, addLabelsPromise])
      .then(() => {
        toast.success(isEditing ? 'Entry updated' : 'Entry added')
        onClose()
      })
      .catch(() => toast.error('Failed to save entry'))
  }

  const isLabelChanged = label !== selectedEntry?.label

  const isChainsChanged =
    chainIdsToAdd.length > 0 || chainIdsToRemove.length > 0

  const isValid =
    isAddress(address) &&
    label !== '' &&
    (isLabelChanged || isChainsChanged) &&
    (chainIds.length > 0 || isEditing)

  return (
    <SplitsDialogContent
      id={isEditing ? 'editAddressBookDialog' : 'newAddressBookDialog'}
      title={`${isEditing ? 'Edit' : 'New'} Entry`}
      cancelButton={{
        eventName: isEditing
          ? 'clickedCancelEditAddressBookEntry'
          : 'clickedCancelNewAddressBookEntry',
      }}
      appButton={{
        text: 'Save',
        onClick: handleSubmit(onSubmit),
        isLoading: isProcessingSet || isProcessingRemove,
        isDisabled: !isValid,
        eventName: isEditing
          ? 'clickedSaveEditAddressBookEntry'
          : 'clickedSaveNewAddressBookEntry',
      }}
      footer={
        Object.keys(existingLabels).length > 0 ? (
          <Message variant="warning">
            <div className="inline">
              This address is already labeled{' '}
              <div className="inline">
                {Object.entries(existingLabels).map(
                  ([label, labels], index, arr) => (
                    <span key={index} className="inline-flex space-x-1">
                      <span className="font-bold">{label}</span>
                      <span>on</span>
                      <ChainLogo
                        withLabel
                        chainIds={labels.map((label) => label.chainId)}
                        textColor={'none'}
                      />
                      {index < arr.length - 2 && <span>,</span>}
                      {index === arr.length - 2 && arr.length > 1 && (
                        <span>and</span>
                      )}
                    </span>
                  ),
                )}
              </div>
              . Saving will overwrite the existing label
              {Object.values(existingLabels).flatMap((labels) => labels)
                .length > 1 && 's'}
              .
            </div>
          </Message>
        ) : undefined
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Group label="Address">
          <AddressInput
            control={control}
            inputName={'address'}
            placeholder={'Enter address or ENS'}
            setValue={setValue}
            setError={setError}
            isDisabled={isEditing}
          />
        </Group>
        <Group label="Display name">
          <TextInput
            control={control}
            inputName={'label'}
            placeholder={'Enter name'}
          />
        </Group>
        <MultiNetworkCheckboxInput
          control={control}
          inputName={'chainIds'}
          setValue={setValue}
          setError={setError}
        />
      </form>
    </SplitsDialogContent>
  )
}

const DeleteEntryDialog: React.FC<
  Omit<AddressBookDialogProps, 'state' | 'selectedEntry'> & {
    selectedEntry: AddressBookData
  }
> = ({ onClose, selectedEntry }) => {
  const { isProcessing, removeLabel } = useLabelAccounts()

  const onSubmit = () => {
    removeLabel(selectedEntry?.address, selectedEntry.chainIds, () => {
      toast.success('Entry deleted')
      onClose()
    })
  }

  return (
    <SplitsDialogContent
      id="deleteAddressBookDialog"
      title="Delete Entry"
      cancelButton={{
        eventName: 'clickedCancelDeleteAddressBookEntry',
      }}
      appButton={{
        text: 'Delete',
        onClick: onSubmit,
        variant: 'danger',
        isLoading: isProcessing,
        eventName: 'clickedDeleteAddressBookEntry',
      }}
    >
      <div className="space-y-6">
        <div>Are you sure you want to delete this entry?</div>
        <div className="grid grid-cols-3 gap-2">
          <div className="text-gray-500">Name</div>
          <div className="col-span-2">{selectedEntry?.label}</div>
          <div className="text-gray-500">Address</div>
          <div className="col-span-2">
            {shortenAddress(selectedEntry?.address)}
          </div>
          <div className="text-gray-500">Chains</div>
          <div className="col-span-2">
            <ChainLogo chainIds={selectedEntry?.chainIds} />
          </div>
        </div>
      </div>
    </SplitsDialogContent>
  )
}

export default AddressBookDialog
