import React, { useCallback, useEffect, useState } from 'react'

import { useForm, SubmitHandler } from 'react-hook-form'

import RadioGroupInput from '~/components/inputs/RadioGroupInput'
import TextInput from '~/components/inputs/TextInput'
import { SplitsDialogContent } from '~/components/ui/dialog'
import { useActiveOrgUpdates } from '~/hooks/useActiveOrg'
import { useServerRequests } from '~/hooks/useRequests'
import { OrgInvitation, OrgMember, OrgMemberRole } from '~/types'
import { isValidEmail } from '~/utils/authUser'
import { sendTrackingData } from '~/utils/tracking'

type OrgMemberForm = {
  email: string
  role: OrgMemberRole
}

const DEFAULT_ORG_MEMBER_FORM = {
  email: '',
  role: OrgMemberRole.Member,
}

const OrgMemberModal = ({
  orgId,
  isOpen,
  setIsModalOpen,
  member,
}: {
  orgId: string
  isOpen: boolean
  setIsModalOpen: (arg0: boolean) => void
  member?: OrgMember
}): JSX.Element => {
  const { serverPostRequest, isProcessing: isProcessingCreateRequest } =
    useServerRequests()
  const { serverPutRequest, isProcessing: isProcessingEditRequest } =
    useServerRequests()

  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false)

  const { updateOrgMember, addInvite } = useActiveOrgUpdates()

  const { control, handleSubmit, watch, reset } = useForm<OrgMemberForm>({
    defaultValues: member
      ? {
          email: member.email,
          role: member.role,
        }
      : DEFAULT_ORG_MEMBER_FORM,
  })
  const email = watch('email')
  const role = watch('role')

  const isValid = !!email && (!member || role !== member.role)

  useEffect(() => {
    if (!isOpen) reset()
    setIsRemoveModalOpen(false)
  }, [isOpen, reset])

  const onSubmit: SubmitHandler<OrgMemberForm> = useCallback(
    async (data) => {
      if (member) {
        sendTrackingData('submitEditOrgMemberModal')

        const result = await serverPutRequest({
          path: '/api/org/user/role',
          params: {
            orgId,
            memberId: member.id,
            role: data.role,
          },
          successMessage: 'Member updated!',
        })
        if (result) {
          updateOrgMember({ ...member, role: data.role })
          setIsModalOpen(false)
        }
      } else {
        sendTrackingData('submitInviteOrgMemberModal')

        const result = await serverPostRequest<OrgInvitation>({
          path: '/api/org/user/invite',
          params: {
            orgId,
            email: data.email,
            role: data.role,
          },
          successMessage: 'Invite sent!',
        })
        if (result) {
          if (result.data) {
            addInvite(result.data)
          }
          setIsModalOpen(false)
        }
      }
    },
    [
      member,
      orgId,
      serverPostRequest,
      serverPutRequest,
      setIsModalOpen,
      updateOrgMember,
      addInvite,
    ],
  )

  if (isRemoveModalOpen && member) {
    return (
      <RemoveMemberModal
        orgId={orgId}
        member={member}
        onClose={() => setIsModalOpen(false)}
        onBack={() => setIsRemoveModalOpen(false)}
      />
    )
  }

  return (
    <SplitsDialogContent
      id={'addOrgMember'}
      title={member ? 'Member Details' : 'Invite member'}
      appButton={{
        text: member ? 'Save' : 'Invite',
        variant: 'appAction',
        onClick: handleSubmit(onSubmit),
        eventName: member
          ? 'clickedEditOrgMemberModal'
          : 'clickedInviteOrgMemberModal',
        eventProperties: {
          email,
          role,
        },
        isDisabled: !isValid,
        isLoading: isProcessingCreateRequest || isProcessingEditRequest,
      }}
      cancelButton={{
        eventName: 'clickedCancelInviteOrgMemberModal',
      }}
      deleteButton={
        member
          ? {
              eventName: 'clickedOpenRemoveOrgMemberModal',
              text: 'Remove',
              onClick: () => setIsRemoveModalOpen(true),
            }
          : undefined
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2 text-sm">
          <div className="text-xs font-medium">Email</div>
          <TextInput
            control={control}
            inputName={'email'}
            placeholder={'Enter email'}
            disabled={!!member}
            validationFunc={(text) => {
              if (!isValidEmail(text)) return 'Invalid email address'
              return true
            }}
            autoFocus={true}
          />
        </div>
        <div className="space-y-2 text-sm">
          <div className="text-xs font-medium">Role</div>
          <RadioGroupInput
            control={control}
            inputName={'role'}
            options={[
              {
                value: OrgMemberRole.Owner,
                display: () => (
                  <div>Owner: Admin access to the entire team</div>
                ),
              },
              {
                value: OrgMemberRole.Member,
                display: () => <div>Member: Create and sign transactions</div>,
              },
            ]}
          />
        </div>
      </form>
    </SplitsDialogContent>
  )
}

const RemoveMemberModal = ({
  member,
  orgId,
  onClose,
  onBack,
}: {
  member: OrgMember
  orgId: string
  onClose: () => void
  onBack: () => void
}) => {
  const { serverPostRequest, isProcessing } = useServerRequests()
  const { removeOrgMember } = useActiveOrgUpdates()

  const onSubmit = useCallback(async () => {
    const result = await serverPostRequest({
      path: '/api/org/user/remove',
      params: {
        orgId: orgId,
        memberId: member.id,
      },
      successMessage: 'Member removed!',
    })
    if (result) {
      removeOrgMember(member.id)
      onClose()
    }
  }, [member.id, onClose, orgId, serverPostRequest, removeOrgMember])

  return (
    <SplitsDialogContent
      id={'removeOrgMember'}
      title={'Remove member'}
      appButton={{
        text: 'Remove',
        variant: 'danger',
        onClick: onSubmit,
        eventName: 'clickedConfirmRemoveOrgMemberModal',
        eventProperties: {
          memberId: member.id,
        },
        isLoading: isProcessing,
      }}
      cancelButton={{
        text: 'Back',
        eventName: 'clickedBackRemoveOrgMemberModal',
        onClick: onBack,
      }}
    >
      <div className="space-y-6">
        <div className="text-sm">
          Are you sure you want to remove <span>{member.email}</span> from this
          team?
        </div>
      </div>
    </SplitsDialogContent>
  )
}

export default OrgMemberModal
