import React from 'react'

import { Control, Controller, FieldValues, Path } from 'react-hook-form'

import { RadioGroup, RadioGroupItem } from '~/components/ui/radio-group'

type RadioGroupOption<ValueType> = {
  value: ValueType
  display: (active: boolean) => JSX.Element
}

const RadioGroupInput = <FormType extends FieldValues>({
  control,
  inputName,
  options,
  isDisabled = false,
  required = true,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  className?: string
  top?: number
  options: RadioGroupOption<string>[]
  isDisabled?: boolean
  required?: boolean
}): JSX.Element => {
  return (
    <Controller
      control={control}
      name={inputName}
      render={({ field }) => (
        <RadioGroup
          onValueChange={field.onChange}
          defaultValue={field.value}
          className="rounded-xl"
          disabled={isDisabled}
        >
          {options.map((option, index) => (
            <div key={index} className="flex items-center space-x-2 p-2">
              <RadioGroupItem value={option.value} id={option.value} />
              <label className="cursor-pointer" htmlFor={option.value}>
                {option.display(option.value === field.value)}
              </label>
            </div>
          ))}
        </RadioGroup>
      )}
      rules={{
        required: {
          value: required,
          message: 'Required',
        },
      }}
    />
  )
}

export default RadioGroupInput
