import React from 'react'

import { Dialog } from '@headlessui/react'

import Modal from '~/components/Modal'
import Button from '~/components/ui/button'

const ConfirmationModal = ({
  title = 'Warning',
  onCancel,
  onConfirm,
  text,
  confirmButtonText,
  location,
  type = 'warning',
}: {
  title?: string
  onCancel: () => void
  onConfirm: () => void
  text: string | JSX.Element
  confirmButtonText?: string
  location: string
  type?: 'warning' | 'danger'
}): JSX.Element => {
  return (
    <Modal onClose={onCancel}>
      <div className={'flex min-h-screen items-center justify-center'}>
        <Dialog.Overlay className={'fixed inset-0 z-40'} />
        <div
          className={
            'z-50 mx-2 w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6 md:mx-auto dark:border-white/10 dark:bg-black'
          }
        >
          <div className="mb-2 text-base font-medium">{title}</div>
          <div className="mb-6 text-sm leading-normal">{text}</div>
          <div className={'flex justify-between'}>
            <Button
              type="button"
              eventName={'canceledConfirmation'}
              eventProperties={{
                location,
              }}
              onClick={onCancel}
              variant="secondary"
              size="sm"
            >
              Cancel
            </Button>
            <Button
              type="button"
              eventName={'clickedConfirmation'}
              eventProperties={{
                location,
              }}
              onClick={onConfirm}
              size="sm"
              variant={type}
            >
              {confirmButtonText ?? 'Confirm'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmationModal
