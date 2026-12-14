import React, { useEffect } from 'react'

import { Control, Controller, FieldValues, Path } from 'react-hook-form'

const TextAreaInput = <FormType extends FieldValues>({
  id,
  control,
  inputName,
  placeholder,
  validationFunc = () => true,
  autoSelect,
  autoFocus,
  autoComplete = 'off',
  required = true,
  disabled = false,
  maxLength,
}: {
  id?: string
  control: Control<FormType>
  inputName: Path<FormType>
  placeholder?: string
  validationFunc?: (
    text: string,
  ) => (boolean | string) | Promise<boolean | string>
  autoSelect?: boolean
  autoFocus?: boolean
  displayMessage?: string
  inputType?: string
  autoComplete?: string
  required?: boolean
  onClearInput?: () => void
  disabledTooltipMessage?: string
  disabled?: boolean
  maxLength?: number
}): JSX.Element => {
  const inputElement = React.useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (inputElement.current) {
      if (autoSelect) inputElement.current.select()
      else if (autoFocus) inputElement.current.focus()
    }
  }, [autoFocus, autoSelect])

  return (
    <Controller
      control={control}
      name={inputName}
      render={({ field }) => (
        <textarea
          id={id}
          className="w-full resize-none rounded-lg bg-transparent focus:outline-none"
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          name={inputName}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          disabled={disabled}
          maxLength={maxLength}
        />
      )}
      rules={{
        required: {
          value: required,
          message: 'Required',
        },
        validate: validationFunc,
      }}
    />
  )
}

export default TextAreaInput
