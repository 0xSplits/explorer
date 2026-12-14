import React from 'react'

import { get } from 'lodash'
import DatePicker from 'react-datepicker'
import {
  Control,
  Controller,
  FieldError,
  FieldValues,
  Path,
  useFormState,
} from 'react-hook-form'

import { InputMessage } from '~/components/inputs/Input'

const DateSelector = <FormType extends FieldValues>({
  control,
  inputName,
  validationFunc,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  validationFunc: (date: Date) => (boolean | string) | Promise<boolean | string>
}): JSX.Element => {
  const { errors } = useFormState({
    control,
    name: inputName,
  })
  const error = get(errors, inputName) as FieldError

  return (
    <div className="relative">
      <Controller
        control={control}
        name={inputName}
        render={({ field: { onChange, value, onBlur } }) => (
          <DatePicker
            selected={value}
            onBlur={onBlur}
            onChange={onChange}
            className="focus-visible:text-red w-full rounded bg-transparent px-3 py-2 transition focus-within:border-gray-400 focus:outline-none dark:focus-within:border-gray-500"
            calendarClassName="p-3"
            dateFormat="MMM d, yyyy"
          />
        )}
        rules={{
          required: {
            value: true,
            message: 'Required',
          },
          validate: validationFunc,
        }}
      />
      {error?.message && <InputMessage isError message={error.message} />}
    </div>
  )
}

export default DateSelector
