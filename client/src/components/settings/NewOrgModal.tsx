import React, { useCallback, useEffect } from 'react'

import { useForm, SubmitHandler } from 'react-hook-form'

import Group from '~/components/Group'
import TextInput from '~/components/inputs/TextInput'
import { SplitsDialogContent } from '~/components/ui/dialog'
import { useAppDispatch } from '~/hooks/redux'
import { useSetActiveOrg } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'
import { AuthUserOrg } from '~/types'
import { sendTrackingData } from '~/utils/tracking'

type NewOrgForm = {
  name: string
}

const DEFAULT_NEW_ORG_FORM = {
  name: '',
}

type CreateOrgResponse = {
  org: AuthUserOrg
}

export const NewOrgModal = ({
  isModalOpen,
  setIsModalOpen,
}: {
  isModalOpen: boolean
  setIsModalOpen: (arg0: boolean) => void
}): JSX.Element => {
  const appDispatch = useAppDispatch()
  const { setActiveOrg } = useSetActiveOrg()

  const { serverPostRequest, isProcessing } = useServerRequests()

  const { control, handleSubmit, watch, setValue } = useForm<NewOrgForm>({
    defaultValues: DEFAULT_NEW_ORG_FORM,
  })
  const name = watch('name')

  useEffect(() => {
    if (!isModalOpen) setValue('name', '')
  }, [isModalOpen, setValue])

  const onSubmit: SubmitHandler<NewOrgForm> = useCallback(
    async ({ name }) => {
      sendTrackingData('submitNewOrgModal')

      const result = await serverPostRequest<CreateOrgResponse>({
        path: '/api/org',
        params: {
          name,
          appSource: 'explorer',
        },
        successMessage: `${name} created!`,
      })
      if (result) {
        appDispatch(authActions.addOrg(result.data.org))
        setActiveOrg(result.data.org, '/settings#team-members')
        setIsModalOpen(false)
      }
    },
    [appDispatch, setActiveOrg, serverPostRequest, setIsModalOpen],
  )

  return (
    <SplitsDialogContent
      id={'createOrg'}
      title={'Create a team'}
      appButton={{
        text: 'Continue',
        variant: 'appAction',
        onClick: handleSubmit(onSubmit),
        eventName: 'clickedCreateOrgModal',
        eventProperties: {
          name,
        },
        isDisabled: !name,
        isLoading: isProcessing,
      }}
      cancelButton={{
        eventName: 'clickedCancelCreateOrgModal',
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-6 text-sm">
          <p>Start working with your teammates in a shared workspace.</p>
          <Group label="Team name">
            <TextInput
              control={control}
              inputName={'name'}
              placeholder={'Enter name'}
              validationFunc={(name) => {
                const regex = /^[a-zA-Z0-9 _-]+$/
                if (name.trim().length === 0) {
                  return 'Name cannot be empty'
                } else if (!regex.test(name)) {
                  return 'Name can only use letters, numbers, spaces, - and _'
                } else {
                  return true
                }
              }}
              autoFocus={true}
            />
          </Group>
        </div>
      </form>
    </SplitsDialogContent>
  )
}
