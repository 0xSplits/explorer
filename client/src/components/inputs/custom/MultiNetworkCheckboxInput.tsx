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
import Group from '~/components/Group'
import List from '~/components/List'
import { useAllChainIds } from '~/hooks/utils'
import { cn } from '~/utils/tailwind-utils'

const MultiNetworkCheckboxInput = <FormType extends FieldValues>({
  control,
  inputName,
  setValue,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  setValue: UseFormSetValue<FormType>
  setError: UseFormSetError<FormType>
}): JSX.Element => {
  const selectedOptions: number[] = useWatch({
    control,
    name: inputName,
  })

  const allChainIds = useAllChainIds()

  return (
    <>
      <Group
        label="Chains"
        secondaryDisplay={
          <div className="flex space-x-2 text-xs">
            <div
              className={cn('cursor-pointer text-blue-500', {
                'cursor-not-allowed text-blue-200 dark:text-blue-800':
                  selectedOptions.length === allChainIds.length,
              })}
              onClick={() => {
                if (selectedOptions.length === allChainIds.length) return
                setValue(
                  inputName,
                  allChainIds as PathValue<FormType, Path<FormType>>,
                )
              }}
            >
              Select all
            </div>
            <div
              className={cn('cursor-pointer text-blue-500', {
                'cursor-not-allowed text-blue-200 dark:text-blue-800':
                  selectedOptions.length === 0,
              })}
              onClick={() => {
                if (selectedOptions.length === 0) return
                setValue(inputName, [] as PathValue<FormType, Path<FormType>>)
              }}
            >
              Deselect all
            </div>
          </div>
        }
      >
        <List
          items={allChainIds.map((chainId) => ({
            content: <ChainLogo withLabel chainId={chainId} />,
            isSelected: selectedOptions.includes(chainId),
            onClick: () => {
              const newValue = selectedOptions.includes(chainId)
                ? selectedOptions.filter((id) => id !== chainId)
                : [...selectedOptions, chainId]
              setValue(
                inputName,
                newValue as PathValue<FormType, Path<FormType>>,
              )
            },
          }))}
        />
      </Group>
    </>
  )
}

export default MultiNetworkCheckboxInput
