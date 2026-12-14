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
  minDate,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  validationFunc: (date: Date) => (boolean | string) | Promise<boolean | string>
  minDate?: Date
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
            popperPlacement="top-end"
            onChange={onChange}
            onBlur={onBlur}
            className="focus-visible:text-red w-full rounded bg-transparent px-3 py-2 transition focus-within:border-gray-400 focus:outline-none dark:focus-within:border-gray-500"
            calendarClassName="!flex"
            dateFormat="MMM d, yyyy h:mm aa"
            showTimeSelect
            timeFormat="HH:mm"
            minDate={minDate} // Sets the minimum date to the current date
            filterTime={filterTime}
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

const filterTime = (date: Date) => {
  const isPastTime = new Date().getTime() > date.getTime()
  return !isPastTime
}

export default DateSelector
