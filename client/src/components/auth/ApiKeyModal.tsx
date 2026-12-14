import React, { useCallback, useState } from 'react'

import { useForm, SubmitHandler } from 'react-hook-form'

import Copyable from '~/components/Copyable'
import Group from '~/components/Group'
import TextInput from '~/components/inputs/TextInput'
import { SplitsDialogContent } from '~/components/ui/dialog'
import { useAppDispatch } from '~/hooks/redux'
import { useActiveOrgId } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions } from '~/store/authSlice'
import { BackendApiKey } from '~/types'
import { sendTrackingData } from '~/utils/tracking'
type ApiKeyForm = {
  name: string
}

const DEFAULT_CREATE_API_KEY_FORM = {
  name: '',
}

type CreateApiKeyResponse = {
  key: BackendApiKey & {
    apiKey: string
  }
}

export const NewApiKeyModal = ({
  setIsModalOpen,
}: {
  setIsModalOpen: (arg0: boolean) => void
}): JSX.Element => {
  const appDispatch = useAppDispatch()
  const orgId = useActiveOrgId()

  const [apiKey, setApiKey] = useState('')

  const { serverPostRequest, isProcessing } = useServerRequests()

  const { control, handleSubmit, watch, setValue } = useForm<ApiKeyForm>({
    defaultValues: DEFAULT_CREATE_API_KEY_FORM,
  })
  const name = watch('name')

  const closeModal = () => {
    setIsModalOpen(false)
    sendTrackingData('closeApiKeyModal', {
      orgId,
    })
    setApiKey('')
    setValue('name', '')
  }

  const onSubmit: SubmitHandler<ApiKeyForm> = useCallback(
    async ({ name }) => {
      sendTrackingData('submitApiKeyModal', {
        orgId,
      })

      const result = await serverPostRequest<CreateApiKeyResponse>({
        path: '/api/org/keys',
        params: {
          orgId,
          name,
        },
      })
      if (result) {
        appDispatch(authActions.addApiKey(result.data.key))
        setApiKey(result.data.key.apiKey)
      }
    },
    [orgId, appDispatch, serverPostRequest, setApiKey],
  )

  if (apiKey) {
    return (
      <SplitsDialogContent
        id={'createApiKey'}
        title={'API Key Created'}
        appButton={{
          text: 'Close',
          onClick: closeModal,
          eventName: 'clickedCloseCreateApiKeyModal',
          eventProperties: {
            orgId,
            name,
          },
        }}
      >
        <>
          <div>
            Here{"'"}s your API key. It will only be displayed once. Please copy
            and store it in a safe place before closing this dialog box.
          </div>

          <Copyable
            textToCopy={apiKey}
            variant="code"
            copySuccessMessage="API key copied to clipboard"
            className="w-full"
          ></Copyable>
        </>
      </SplitsDialogContent>
    )
  }

  return (
    <SplitsDialogContent
      id={'createApiKey'}
      title={'Create API Key'}
      appButton={{
        text: 'Create API key',
        variant: 'appAction',
        onClick: handleSubmit(onSubmit),
        eventName: 'clickedCreateApiKeyModal',
        eventProperties: {
          orgId,
          name,
        },
        isDisabled: !name,
        isLoading: isProcessing,
      }}
      cancelButton={{
        eventName: 'clickedCancelCreateApiKeyModal',
        eventProperties: {
          orgId,
          name,
        },
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2 text-sm">
          <Group label="Name">
            <TextInput
              control={control}
              inputName={'name'}
              placeholder={'Enter name'}
              validationFunc={(name) => {
                // prevent empty string or string with only whitespace
                if (name.replace(/\s/g, '').length === 0) {
                  return 'Not a valid name'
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

export const DeleteApiKeyModal = ({
  keyId,
  keyName,
  closeDialog,
}: {
  keyId: string
  keyName: string
  closeDialog: () => void
}): JSX.Element => {
  const appDispatch = useAppDispatch()
  const orgId = useActiveOrgId()

  const { serverDeleteRequest, isProcessing } = useServerRequests()

  const onSubmit = async () => {
    const result = await serverDeleteRequest({
      path: `/api/org/keys/${keyId}`,
    })
    if (result) {
      appDispatch(authActions.removeApiKey(keyId))
      closeDialog()
    }
  }

  return (
    <SplitsDialogContent
      id={'deleteApiKey'}
      title={`Are you sure you want to delete “${keyName}”?`}
      appButton={{
        text: 'Delete',
        variant: 'danger',
        onClick: onSubmit,
        eventName: 'clickedDeleteApiKey',
        eventProperties: {
          orgId,
        },
        isLoading: isProcessing,
      }}
      cancelButton={{
        eventName: 'clickedCancelDeleteApiKey',
        eventProperties: {
          orgId,
        },
      }}
    >
      Access to this key will be immediately revoked. This action cannot be
      undone.
    </SplitsDialogContent>
  )
}
