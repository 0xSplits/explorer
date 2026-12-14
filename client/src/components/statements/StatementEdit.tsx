import React, { useCallback, useState } from 'react'

import { Dialog } from '@headlessui/react'
import { PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/20/solid'
import { EllipsisVerticalIcon } from '@heroicons/react/24/outline'
import { useForm } from 'react-hook-form'

import DropdownMenu from '~/components/DropdownMenu'
import Group from '~/components/Group'
import Modal from '~/components/Modal'
import TextInput from '~/components/inputs/TextInput'
import Button from '~/components/ui/button'
import { useActiveOrgId } from '~/hooks/useActiveOrg'
import { useNavigation } from '~/hooks/useNavigation'
import { useStatements } from '~/hooks/useStatements'
import { BackendStatement, IPublicStatement } from '~/types'
import { sendTrackingData } from '~/utils/tracking'

export const StatementEdit = ({
  statement,
}: {
  statement: BackendStatement
}): JSX.Element => {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false)

  const menuItems = [
    {
      title: 'Rename',
      onClick: () => setIsRenameModalOpen(true),
      icon: <PencilIcon className={'w-3.5'} />,
    },
    {
      title: 'Delete',
      onClick: () => setIsDeleteModalOpen(true),
      icon: <TrashIcon className={`w-3.5`} />,
    },
  ]

  return (
    <div>
      <DropdownMenu
        menuItems={menuItems}
        buttonBody={<EllipsisVerticalIcon className="w-4" />}
        menuPosition="left"
      />
      {isDeleteModalOpen && (
        <DeleteStatementModal
          statement={statement}
          setIsModalOpen={setIsDeleteModalOpen}
        />
      )}
      {isRenameModalOpen && (
        <RenameStatementModal
          statement={statement}
          setIsModalOpen={setIsRenameModalOpen}
        />
      )}
    </div>
  )
}

export const DeleteStatementModal = ({
  statement,
  setIsModalOpen,
}: {
  statement: BackendStatement | IPublicStatement
  setIsModalOpen: (arg0: boolean) => void
}): JSX.Element => {
  const orgId = useActiveOrgId()
  const navigate = useNavigation()

  const { removeStatement, isProcessing } = useStatements()

  const closeModal = () => {
    setIsModalOpen(false)
    sendTrackingData('closeDeleteStatementModal', { orgId })
  }

  const onClick = useCallback(() => {
    removeStatement(statement.id, () => {
      setIsModalOpen(false)
      navigate('/statements')
    })
  }, [removeStatement, navigate, setIsModalOpen, statement.id])

  return (
    <Modal onClose={closeModal}>
      <div className={'flex min-h-screen items-center justify-center'}>
        <Dialog.Overlay className={'fixed inset-0 z-40 bg-black opacity-25'} />
        <div
          className={
            'z-50 w-full max-w-sm space-y-4 rounded-lg bg-white p-4 md:mx-auto md:p-5 dark:bg-gray-800'
          }
        >
          <Dialog.Title
            className={'flex items-start justify-between font-medium'}
          >
            <div className="text-sm">
              Are you sure you want to delete this statement?
            </div>
            <button
              onClick={closeModal}
              className={
                'opacity-50 transition hover:opacity-100 focus:outline-none'
              }
            >
              <XMarkIcon className="w-5" />
            </button>
          </Dialog.Title>
          <div className={'grid w-full grid-cols-1 gap-5'}>
            <div className="text-sm">
              {statement.name} will be permanently deleted and any shared links
              will stop working. This action cannot be undone.
            </div>
            <div className="flex justify-between">
              <Button
                eventName={'clickedCancelStatement'}
                eventProperties={{
                  orgId,
                }}
                onClick={() => setIsModalOpen(false)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                isLoading={isProcessing}
                type="submit"
                eventName={'clickedDeleteStatement'}
                eventProperties={{ orgId }}
                variant="danger"
                onClick={onClick}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

type RenameStatementForm = {
  name: string
}

export const RenameStatementModal = ({
  statement,
  setIsModalOpen,
}: {
  statement: BackendStatement | IPublicStatement
  setIsModalOpen: (arg0: boolean) => void
}): JSX.Element => {
  const orgId = useActiveOrgId()

  const { renameStatement, isProcessing } = useStatements()

  const closeModal = () => {
    setIsModalOpen(false)
    sendTrackingData('closeRenameStatementModal', { orgId })
  }

  const { control, handleSubmit } = useForm<RenameStatementForm>({
    defaultValues: {
      name: statement.name,
    },
  })

  const onSubmit = useCallback(
    (data: RenameStatementForm) => {
      renameStatement(statement.id, data.name, () => setIsModalOpen(false))
    },
    [renameStatement, setIsModalOpen, statement.id],
  )

  return (
    <Modal onClose={closeModal}>
      <div className={'flex min-h-screen items-center justify-center'}>
        <Dialog.Overlay className={'fixed inset-0 z-40 bg-black opacity-25'} />
        <div
          className={
            'z-50 w-full max-w-sm space-y-4 rounded-lg bg-white p-4 md:mx-auto md:p-5 dark:bg-gray-800'
          }
        >
          <Dialog.Title
            className={'flex items-start justify-between font-medium'}
          >
            <div className="text-sm">
              Add a name to this statement for easy future reference.
            </div>
            <button
              onClick={closeModal}
              className={
                'opacity-50 transition hover:opacity-100 focus:outline-none'
              }
            >
              <XMarkIcon className="w-5" />
            </button>
          </Dialog.Title>
          <form onSubmit={handleSubmit(onSubmit)} className={`space-y-4`}>
            <div className={'w-full'}>
              <Group label="Name">
                <TextInput
                  control={control}
                  inputName={'name'}
                  placeholder={''}
                  autoSelect
                />
              </Group>
            </div>
            <div className="flex justify-between">
              <Button
                isLoading={isProcessing}
                isDisabled={false}
                type="submit"
                eventName={'clickedRenameStatement'}
                eventProperties={{ orgId }}
                size="sm"
              >
                Save name
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Modal>
  )
}
