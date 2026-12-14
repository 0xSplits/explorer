import React from 'react'

export default function ProgressBar({
  minLabel,
  maxLabel,
  fill,
  currentAmount,
  maxAmount,
  unit,
  isError,
}: {
  minLabel: string
  maxLabel: string
  fill: number
  currentAmount: number
  maxAmount: number
  unit?: string
  isError?: boolean
}): JSX.Element {
  return (
    <div>
      <div className={`relative h-2 overflow-hidden rounded`}>
        <div className={'absolute h-full w-full bg-indigo-100'} />
        <div
          className={`h-full ${
            isError ? `bg-red-500` : `bg-indigo-500`
          } absolute`}
          style={{ width: `${fill}%` }}
        />
      </div>
      <div
        className={`flex items-center justify-between pt-1 text-sm text-gray-400`}
      >
        <div>
          {currentAmount}
          {unit} {minLabel}
        </div>
        <div>
          {maxAmount.toString()}
          {unit} {maxLabel}
        </div>
      </div>
    </div>
  )
}
