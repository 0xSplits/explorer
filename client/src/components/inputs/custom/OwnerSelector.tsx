import React from 'react'

import {
  Control,
  FieldValues,
  Path,
  UseFormSetError,
  UseFormSetValue,
} from 'react-hook-form'

import SplitsAvatar from '~/components/SplitsAvatar'
import YouTag from '~/components/YouTag'
import AddressSelectInput from '~/components/inputs/AddressSelectInput'
import { useAppSelector } from '~/hooks/redux'
import { useDisplayName } from '~/hooks/useENS'
import { selectWeb3ConnectedAddress } from '~/store/splitsSlice'

const OwnerSelector = <FormType extends FieldValues>({
  control,
  inputName,
  setValue,
  setError,
  className,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  setValue: UseFormSetValue<FormType>
  setError: UseFormSetError<FormType>
  className?: string
}): JSX.Element => {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const accountDisplayName = useDisplayName(connectedAddress)

  return (
    <AddressSelectInput
      control={control}
      inputName={inputName}
      className={className}
      options={[
        {
          value: '',

          display: () => <div>None (immutable)</div>,
        },
        ...(connectedAddress
          ? [
              {
                value: connectedAddress,

                display: () => (
                  <div className="flex w-full flex-grow items-center space-x-2">
                    <SplitsAvatar
                      address={connectedAddress}
                      size={18}
                      className={'flex-shrink-0'}
                    />
                    <div className={'flex truncate'}>{accountDisplayName}</div>
                    <YouTag classes={'text-xs'} />
                  </div>
                ),
              },
            ]
          : []),
      ]}
      emptyText={'None (immutable)'}
      setValue={setValue}
      setError={setError}
    />
  )
}

export default OwnerSelector
