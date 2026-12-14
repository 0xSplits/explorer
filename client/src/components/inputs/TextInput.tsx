import React, { useEffect } from 'react'

import { get } from 'lodash'
import {
  Control,
  Controller,
  FieldError,
  FieldValues,
  Path,
  useFormState,
} from 'react-hook-form'

import Input from '~/components/inputs/Input'

const TextInput = <FormType extends FieldValues>({
  control,
  inputName,
  placeholder,
  id,
  validationFunc = () => true,
  autoSelect,
  autoFocus,
  displayMessage,
  inputType = 'text',
  autoComplete = 'off',
  required = true,
  onClearInput,
  disabledTooltipMessage = '',
  disabled = false,
  isLoading,
  backgroundShadow = true,
  focusRing = true,
  rounded = true,
  className,
}: {
  control: Control<FormType>
  inputName: Path<FormType>
  placeholder: string
  id?: string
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
  isLoading?: boolean
  backgroundShadow?: boolean
  focusRing?: boolean
  rounded?: boolean
  className?: string
}): JSX.Element => {
  const { errors } = useFormState({
    control,
    name: inputName,
  })
  const error = get(errors, inputName) as FieldError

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
        <Input
          id={id}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          type={inputType}
          name={inputName}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          disabledTooltipMessage={disabledTooltipMessage}
          disabled={disabled}
          error={error?.message}
          message={displayMessage}
          onClearInput={onClearInput}
          isLoading={isLoading}
          backgroundShadow={backgroundShadow}
          focusRing={focusRing}
          rounded={rounded}
          className={className}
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

export default TextInput
