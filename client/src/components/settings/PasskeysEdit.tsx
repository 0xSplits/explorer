'use client'

import React, { useCallback, useState } from 'react'

import { startRegistration } from '@simplewebauthn/browser'
import { PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/types'
import { SubmitHandler, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import Group from '~/components/Group'
import List from '~/components/List'
import TextInput from '~/components/inputs/TextInput'
import { SettingsSection } from '~/components/settings/utils'
import { Dialog, SplitsDialogContent } from '~/components/ui/dialog'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useActiveOrgUpdates } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { authActions, selectPasskeys } from '~/store/authSlice'
import { BackendPasskey } from '~/types'
import { captureException } from '~/utils/errors'
import { sendTrackingData } from '~/utils/tracking'

const PasskeysEdit = (): JSX.Element => {
  const passkeys = useAppSelector(selectPasskeys)
  const { serverGetRequest } = useServerRequests()
  const [registrationInfo, setRegistrationInfo] = useState<string | undefined>()
  const [newPasskeyModalOpen, setNewPasskeyModalOpen] = useState(false)

  const addNewPasskey = async () => {
    const registrationOptionsResponse = await serverGetRequest<{
      options: PublicKeyCredentialCreationOptionsJSON
    }>({
      path: '/api/passkey/register/options',
    })
    if (!registrationOptionsResponse) {
      toast.error('Error creating passkey, please try again')
      return
    }

    let attResp
    try {
      // Pass the options to the authenticator and wait for a response
      attResp = await startRegistration(
        registrationOptionsResponse.data.options,
      )
    } catch (error) {
      // User likely cancelled the registration
      if (error.name === 'NotAllowedError') {
        return
      } else if (error.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') {
        toast.error(
          'This passkey provider is already in use, please select a different one.',
        )
      } else {
        toast.error('Error, please try again')
      }

      captureException(error)
      return
    }

    setRegistrationInfo(JSON.stringify(attResp))
    setNewPasskeyModalOpen(true)
  }

  const [selectedPasskey, setSelectedPassKey] = useState<BackendPasskey>()

  return (
    <SettingsSection
      id="passkeys"
      title="Passkeys"
      description={
        'Passkeys allow you to log in and sign transactions using biometrics, a device password, or a PIN.'
      }
    >
      <>
        <List
          items={[
            ...Object.values(passkeys)
              .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
              .map((passkey, index) => {
                return {
                  id: `passkey-${index}`,
                  content: <div>{passkey.name}</div>,
                  meta: (
                    <div>
                      Added{' '}
                      {new Date(passkey.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  ),
                  onClick: () => setSelectedPassKey(passkey),
                  dialog: {
                    content: (
                      <NamePasskeyDialogContent
                        key={selectedPasskey?.id}
                        passkey={selectedPasskey}
                        closeDialog={() => setSelectedPassKey(undefined)}
                        isEditing={true}
                      />
                    ),
                    open: selectedPasskey?.id === passkey.id,
                    onOpenChange: (open: boolean) => {
                      setSelectedPassKey(open ? passkey : undefined)
                    },
                  },
                }
              }),
            {
              content: 'Add passkey',
              onClick: () => {
                sendTrackingData('clickAddPasskey')
                addNewPasskey()
              },
              isCTA: true,
            },
          ]}
        />
        <Dialog
          open={newPasskeyModalOpen}
          onOpenChange={setNewPasskeyModalOpen}
        >
          <NamePasskeyDialogContent
            registrationInfo={registrationInfo}
            closeDialog={() => setNewPasskeyModalOpen(false)}
            isEditing={false}
          />
        </Dialog>
      </>
    </SettingsSection>
  )
}

const NamePasskeyDialogContent = ({
  registrationInfo,
  passkey,
  closeDialog,
  isEditing,
}: {
  registrationInfo?: string
  passkey?: BackendPasskey
  closeDialog: () => void
  isEditing: boolean
}): JSX.Element => {
  const appDispatch = useAppDispatch()
  const { serverPostRequest, isProcessing } = useServerRequests()
  const { serverPutRequest, isProcessing: isProcessingRename } =
    useServerRequests()

  const { addPasskey } = useActiveOrgUpdates()

  const verifyRegistration = useCallback(
    async (registrationInfo: string, name: string) => {
      const verificationResponse = await serverPostRequest<{
        verified: boolean
        credentialData: BackendPasskey
      }>({
        path: '/api/passkey/register/verify',
        params: {
          name,
          registration: registrationInfo,
        },
      })

      if (verificationResponse?.data.verified) {
        toast.success('Passkey created!')
        appDispatch(
          authActions.addPasskey(verificationResponse.data.credentialData),
        )
        addPasskey(verificationResponse.data.credentialData)
        sendTrackingData('addedPasskey')
      } else {
        toast.error('Something went wrong! Please try again')
      }
    },
    [appDispatch, serverPostRequest, addPasskey],
  )

  const renamePasskey = useCallback(
    async (passkeyId: string, name: string) => {
      const result = await serverPutRequest<{
        authenticator: BackendPasskey
      }>({
        path: `/api/passkey/${passkeyId}`,
        params: {
          name,
        },
        successMessage: 'Passkey renamed!',
      })

      if (result?.data.authenticator) {
        appDispatch(authActions.updatePasskey(result.data.authenticator))
      }
    },
    [appDispatch, serverPutRequest],
  )

  type PasskeyNameForm = {
    name: string
  }
  const defaultName = passkey ? passkey.name : ''
  const { control, handleSubmit, watch, reset } = useForm<PasskeyNameForm>({
    defaultValues: {
      name: defaultName,
    },
  })
  const passkeyName = watch('name')

  const onSubmitName: SubmitHandler<PasskeyNameForm> = useCallback(
    async ({ name }) => {
      if (isEditing) {
        if (!passkey)
          throw new Error('passkey must be set when editing a passkey')

        if (passkey.name === name) {
          closeDialog()
          return
        }

        await renamePasskey(passkey.id, name)
      } else {
        if (!registrationInfo)
          throw new Error('registration info must be set at this point')

        await verifyRegistration(registrationInfo, name)
      }
      closeDialog()
      reset({
        name: '',
      })
    },
    [
      closeDialog,
      isEditing,
      passkey,
      registrationInfo,
      renamePasskey,
      reset,
      verifyRegistration,
    ],
  )

  return (
    <SplitsDialogContent
      id={isEditing ? 'editPasskey' : 'newPasskey'}
      title={`${isEditing ? 'Edit' : 'Name'} your passkey`}
      appButton={{
        text: isEditing ? 'Save' : 'Add passkey',
        variant: 'appAction',
        onClick: handleSubmit(onSubmitName),
        isDisabled: !passkeyName || passkeyName === defaultName,
        isLoading: isProcessing || isProcessingRename,
      }}
      cancelButton={{
        eventName: 'clickedCancelPasskeyEdit',
      }}
    >
      <form
        onSubmit={handleSubmit(onSubmitName)}
        autoComplete={'off'}
        spellCheck={'false'}
        className="space-y-6"
      >
        <Group>
          <TextInput
            control={control}
            inputName={'name'}
            placeholder={'Name your passkey'}
            validationFunc={() => {
              return true
            }}
            autoFocus={true}
          />
        </Group>
      </form>
    </SplitsDialogContent>
  )
}

export default PasskeysEdit
