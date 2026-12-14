import React from 'react'

import { Control, FieldValues, Path, useWatch } from 'react-hook-form'

import SplitsToggle from '~/components/SplitsToggle'

const ToggleInput = <FormType extends FieldValues>({
  control,
  inputName,
  setValue,
  disabled = false,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  setValue: (enabled: boolean) => void
  disabled?: boolean
}): JSX.Element => {
  const enabled = useWatch({
    control,
    name: inputName,
  })

  return (
    <SplitsToggle disabled={disabled} isEnabled={enabled} setValue={setValue} />
  )
}

export default ToggleInput
