import React from 'react'

import { Control, FieldValues, Path } from 'react-hook-form'

import Group from '~/components/Group'
import InputRow from '~/components/inputs/InputRow'
import TextInput from '~/components/inputs/TextInput'
import ToggleInput from '~/components/inputs/ToggleInput'
import { useAppSelector } from '~/hooks/redux'
import { useGlobalToggle } from '~/hooks/utils'
import { selectAuthUser } from '~/store/authSlice'
const LabelInput = <FormType extends FieldValues>({
  control,
  inputName,
  isGlobalInputName,
  setGlobalValue,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  isGlobalInputName: Path<FormType>
  setGlobalValue: (isGlobal: boolean) => void
}): JSX.Element => {
  const { setGlobalToggle } = useGlobalToggle()
  const authUser = useAppSelector(selectAuthUser)

  return (
    <div className="space-y-2">
      <Group>
        <InputRow
          label={'Name'}
          tooltip="This name will be displayed in the app instead of the contract's address"
          input={
            <TextInput
              control={control}
              inputName={inputName}
              disabledTooltipMessage="Must be signed in with email"
              disabled={!authUser}
              placeholder="Enter name"
              required={false}
            />
          }
        />
      </Group>
      <div className="flex justify-between">
        <div className="px-3 text-xs text-gray-500">
          Names are stored offchain
        </div>
        <div className="flex items-center justify-end space-x-2 pr-1 text-xs">
          <div>Display name publicly</div>
          <ToggleInput
            control={control}
            inputName={isGlobalInputName}
            disabled={!authUser}
            setValue={(enabled: boolean) => {
              setGlobalValue(enabled)
              setGlobalToggle(enabled)
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default LabelInput
