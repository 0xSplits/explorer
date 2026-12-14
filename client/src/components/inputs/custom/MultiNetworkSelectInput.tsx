import React from 'react'

import {
  Control,
  FieldValues,
  Path,
  PathValue,
  UseFormSetError,
  UseFormSetValue,
  useWatch,
} from 'react-hook-form'

import ChainLogo from '~/components/ChainLogo'
import MultiselectInput from '~/components/inputs/MultiselectInput'
import { useAllChainIds } from '~/hooks/utils'

const MultiNetworkSelectInput = <FormType extends FieldValues>({
  control,
  inputName,
  setValue,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  setValue: UseFormSetValue<FormType>
  setError: UseFormSetError<FormType>
}): JSX.Element => {
  const selectedOptions = useWatch({
    control,
    name: inputName,
  })

  const allChainIds = useAllChainIds()

  const options = allChainIds.map((chainId) => {
    return {
      value: chainId,
      display: () => <ChainLogo withLabel chainId={chainId} />,
    }
  })

  return (
    <MultiselectInput
      selectedOptions={selectedOptions}
      options={options}
      emptyText={'Select networks'}
      multiselectedText={''}
      selectOptions={(options) => {
        const typedOptions = options as PathValue<FormType, Path<FormType>>
        setValue(inputName, typedOptions)
      }}
    />
  )
}

export default MultiNetworkSelectInput
