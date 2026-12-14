import React from 'react'

import { Dialog } from '~/components/ui/dialog'
import { useAuth } from '~/context/authContext'

const GlobalModal = (): JSX.Element => {
  const { globalModalState, setGlobalModalState } = useAuth()
  const { isOpen, content } = globalModalState

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        // When the modal gets closed, we need to unmount the old content
        // to prevent it from lingering during subsequent openings
        const modalContent = open ? content : undefined

        setGlobalModalState({
          isOpen: open,
          content: modalContent,
        })
      }}
    >
      {content}
    </Dialog>
  )
}

export default GlobalModal
