import React, { Fragment } from 'react'

import { Listbox, Transition } from '@headlessui/react'
import {
  CheckIcon,
  ChevronDownIcon,
  LockClosedIcon,
} from '@heroicons/react/20/solid'

import { cn } from '~/utils/tailwind-utils'

type MultiSelectOption<ValueType> = {
  value: ValueType
  display: (active: boolean) => JSX.Element
}

const MultiSelectInput = <ValueType,>({
  selectedOptions,
  options,
  emptyText,
  multiselectedText,
  selectOptions,
  isDisabled = false,
  noOptionsText = 'No options',
  className,
}: {
  selectedOptions: ValueType[]
  options: MultiSelectOption<ValueType>[]
  emptyText: string
  multiselectedText: string
  selectOptions: (options: ValueType[]) => void
  isDisabled?: boolean
  noOptionsText?: string
  className?: string
}): JSX.Element => {
  const selectedDisplay =
    selectedOptions.length === 1
      ? getSelectedDisplay(selectedOptions[0], options)
      : undefined

  return (
    <Listbox value={selectedOptions} onChange={selectOptions} multiple>
      {({ open }) => {
        return (
          <div className={`relative transition`}>
            <Listbox.Button
              className={cn(
                `group flex w-full items-center justify-between transition md:max-w-xs`,
                className,
                {
                  'cursor-not-allowed border-gray-200 bg-black/5 dark:border-gray-700 dark:bg-white/5':
                    isDisabled,
                  'hover:bg-gray-100 dark:hover:bg-gray-800': !isDisabled,
                },
              )}
            >
              <div className={cn('w-full p-3 text-left')}>
                {selectedOptions.length === options.length
                  ? `All ${multiselectedText} (${selectedOptions.length})`
                  : selectedOptions.length === 0
                    ? emptyText
                    : selectedOptions.length === 1
                      ? selectedDisplay
                      : `${selectedOptions.length} ${multiselectedText}`}
              </div>
              {isDisabled ? (
                <LockClosedIcon className="mr-1.5 h-3 w-3 flex-shrink-0 opacity-25" />
              ) : (
                <ChevronDownIcon
                  className={`mr-1.5 h-4 w-4 flex-shrink-0 transition ${
                    open ? `opacity-100` : `opacity-50 group-hover:opacity-100`
                  }`}
                />
              )}
            </Listbox.Button>
            <Transition
              show={open}
              as={Fragment}
              enter="transform duration-100 transition"
              enterFrom="opacity-50 -translate-y-0.5"
              enterTo="opacity-100"
              leave="transform duration-100 transition"
              leaveFrom="opacity-100 translate-y-0 "
              leaveTo="opacity-25 -translate-y-1"
            >
              <Listbox.Options
                className={`no-scrollbar absolute z-40 mt-1 w-full max-w-xs rounded-lg bg-white focus:outline-none md:shadow-2xl dark:bg-gray-800`}
              >
                {options.length > 0 ? (
                  options.map((option, index) => (
                    <Listbox.Option key={index} value={option.value}>
                      {({ active, selected }) => {
                        return (
                          <div
                            key={index}
                            className={`focus:outline-none-sm flex w-full cursor-pointer items-center justify-between rounded-sm px-3 py-2 ${
                              active && `bg-gray-100 dark:bg-white/5`
                            }`}
                          >
                            {option.display(active)}
                            {selected ? (
                              <CheckIcon
                                className={`h-3 w-3 rounded-sm bg-black text-white dark:bg-white dark:text-black`}
                              />
                            ) : (
                              <div
                                className={`h-3 w-3 cursor-pointer rounded-sm border border-gray-500 transition ${
                                  selected
                                    ? 'bg-black dark:bg-white'
                                    : 'bg-transparent dark:bg-transparent'
                                }`}
                              />
                            )}
                          </div>
                        )
                      }}
                    </Listbox.Option>
                  ))
                ) : (
                  <div
                    className={`w-full cursor-default rounded-sm px-3 py-2 text-xs`}
                  >
                    {noOptionsText}
                  </div>
                )}
              </Listbox.Options>
            </Transition>
          </div>
        )
      }}
    </Listbox>
  )
}

const getSelectedDisplay = <ValueType,>(
  selected: ValueType,
  options: MultiSelectOption<ValueType>[],
) => {
  const selectedOption = options.filter((option) => option.value === selected)
  if (selectedOption.length !== 1)
    throw new Error('Invalid arguments, selected not found in options')

  return selectedOption[0].display(false)
}

export default MultiSelectInput
