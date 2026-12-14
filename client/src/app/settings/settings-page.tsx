'use client'

import React, { useCallback, useState } from 'react'

import { compact, sortBy } from 'lodash'
import { Building, UserRound } from 'lucide-react'
import moment from 'moment'
import { Controller, SubmitHandler, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import ChainLogo from '~/components/ChainLogo'
import Group from '~/components/Group'
import Link from '~/components/Link'
import List from '~/components/List'
import Pill from '~/components/Pill'
import SplitsAvatar from '~/components/SplitsAvatar'
import { TokenWithoutMetadata } from '~/components/TokenLogo'
import {
  AccountListItem,
  AccountSettingsDialogContent,
  AccountSettingsDialogState,
  AddAccountDialogContent,
} from '~/components/auth/AccountDialog'
import {
  DeleteApiKeyModal,
  NewApiKeyModal,
} from '~/components/auth/ApiKeyModal'
import TextInput from '~/components/inputs/TextInput'
import ToggleInput from '~/components/inputs/ToggleInput'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import OrgMemberModal from '~/components/settings/OrgMemberModal'
import PasskeysEdit from '~/components/settings/PasskeysEdit'
import {
  AccountSettingsNavbar,
  SettingsSection,
} from '~/components/settings/utils'
import Button from '~/components/ui/button'
import {
  Dialog,
  DialogTrigger,
  SplitsDialogContent,
} from '~/components/ui/dialog'
import { SupportedChainId } from '~/constants/chains'
import { useAppDispatch, useAppSelector } from '~/hooks/redux'
import { useAccountSettings } from '~/hooks/useAccountSettings'
import {
  useActiveOrg,
  useActiveOrgMember,
  useActiveOrgUpdates,
} from '~/hooks/useActiveOrg'
import { useNavigation } from '~/hooks/useNavigation'
import { useClearAuth, useServerRequests } from '~/hooks/useRequests'
import {
  authActions,
  selectAllWatchedAccounts,
  selectApiKeys,
  selectAuthUser,
  selectTokenBlocklistTokens,
  selectTokenWhitelistTokens,
  selectTestnetMode,
} from '~/store/authSlice'
import { selectWeb3ConnectedAddress } from '~/store/splitsSlice'
import {
  AuthOrg,
  AuthUser,
  BackendApiKey,
  IAccount,
  IAddress,
  OrgMember,
} from '~/types'
import { isSupportedChainId } from '~/utils'
import { getAddress } from '~/utils/addresses'
import { isValidEmail } from '~/utils/authUser'
import { capitalizeFirstLetter } from '~/utils/display'
import { sendTrackingData } from '~/utils/tracking'

const AccountSettings = (): JSX.Element => {
  const authUser = useAppSelector(selectAuthUser)

  return (
    <OneColumnLayout>
      {authUser ? (
        <AccountSettingsOptions authUser={authUser} />
      ) : (
        <div className="mx-auto max-w-md space-y-2 rounded border bg-gray-50 px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800/20">
          <div className="font-medium">Please register with email.</div>
          <div>
            Access to this page requires an email account. Please log in or
            register using the options in the left menu.
          </div>
        </div>
      )}
    </OneColumnLayout>
  )
}

const AccountSettingsOptions = ({ authUser }: { authUser: AuthUser }) => {
  const { org: activeOrg } = useActiveOrg()

  // activeOrg.members is typed as an array but it can actually be undefined because
  // switching orgs set a minimal org as the active org that doesn't have members.
  // When we move the org to use react-query, this issue should be gone too
  const isTeamOrg =
    !!activeOrg && !activeOrg.isPersonal && activeOrg.members?.length > 0

  const teamNavItems = compact([
    {
      id: 'team-name',
      title: 'Name',
    },
    isTeamOrg && { id: 'team-members', title: 'Members' },
    {
      id: 'wallets',
      title: 'Wallets',
    },
    {
      id: 'token-allowlist',
      title: 'Token allowlist',
    },
    {
      id: 'api-keys',
      title: 'API keys',
    },
  ])

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="text-2xl font-medium lg:text-3xl">Settings</div>
        <div className="flex lg:hidden">
          <LogoutButton />
        </div>
      </div>
      <div className="flex lg:space-x-12">
        <AccountSettingsNavbar
          sections={[
            {
              icon: <Building className="h-4 w-4" />,
              title: 'Team',
              items: teamNavItems,
            },
            {
              icon: <UserRound className="h-4 w-4" />,
              title: 'Personal',
              items: [
                {
                  id: 'email',
                  title: 'Email',
                },
                {
                  id: 'passkeys',
                  title: 'Passkeys',
                },
                {
                  id: 'notifications',
                  title: 'Notifications',
                },
                {
                  id: 'testnet-mode',
                  title: 'Testnet mode',
                },
              ],
            },
          ]}
        />
        <div>
          <div className="text-lg font-medium lg:text-xl">
            {activeOrg?.name} Settings
          </div>
          <OrgNameEdit authOrg={activeOrg!} />
          {isTeamOrg && <OrgMembersEdit activeOrg={activeOrg} />}
          <WalletsEdit />
          <TokenWhitelistEdit />
          <ApiKeysEdit />

          <div className="pt-8 text-lg font-medium lg:text-xl">
            Personal Settings
          </div>
          <EmailEdit authUser={authUser} />
          <PasskeysEdit />
          <EmailNotificationsEdit authUser={authUser} />
          <TestnetView />
          <DeleteAccountEdit />
        </div>
      </div>
    </div>
  )
}

const LogoutButton = (): JSX.Element => {
  const navigate = useNavigation()
  const { serverPostRequest } = useServerRequests()
  const clearAuth = useClearAuth()

  return (
    <Button
      variant="secondary"
      onClick={() => {
        // Dont await on request, will clear cookie locally, dont need to wait
        // on server
        serverPostRequest({
          path: '/api/auth/logout',

          onError: () => {},
        })
        navigate('/accounts')
        clearAuth()
      }}
    >
      Logout
    </Button>
  )
}

type EditEmailForm = {
  email: string
}

const EmailEdit = ({ authUser }: { authUser: AuthUser }): JSX.Element => {
  const { serverPostRequest, isProcessing } = useServerRequests()
  const [requestMessage, setRequestMessage] = useState('')

  const {
    control,
    reset,
    watch,
    handleSubmit,
    formState: { defaultValues, errors },
  } = useForm<EditEmailForm>({
    mode: 'onChange',
    defaultValues: {
      email: authUser.email,
    },
  })
  const email = watch('email')

  const onSubmit = useCallback(
    async (data: EditEmailForm) => {
      setRequestMessage('')
      const result = await serverPostRequest({
        path: '/api/user/edit/email',
        params: {
          email: data.email,
        },
        processingMessage: 'Updating email...',
      })
      if (result) {
        setRequestMessage('Check your email for a verification link')
        reset({
          email: data.email,
        })
      }
    },
    [reset, serverPostRequest],
  )

  return (
    <SettingsSection id="email" title="Email Address">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Group>
          <TextInput
            control={control}
            inputName={'email'}
            placeholder={'Enter your email address'}
            validationFunc={(text) => {
              if (!isValidEmail(text)) return 'Invalid email address'
              return true
            }}
            autoFocus={false}
          />
        </Group>
        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            isDisabled={email === defaultValues?.email || !!errors.email}
            onClick={() => handleSubmit(onSubmit)}
            type={'submit'}
            eventName={'clickedEditEmail'}
            eventProperties={{
              userId: authUser.id,
              email,
            }}
            isLoading={isProcessing}
          >
            Update email
          </Button>
          {requestMessage && (
            <p
              className={
                'text-xs font-medium text-green-500 dark:text-green-400'
              }
            >
              {requestMessage}
            </p>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

type EditEmailNotificationsForm = {
  enabled: boolean
}

const EmailNotificationsEdit = ({
  authUser,
}: {
  authUser: AuthUser
}): JSX.Element => {
  const appDispatch = useAppDispatch()
  const { serverPostRequest } = useServerRequests()

  const { control, reset } = useForm<EditEmailNotificationsForm>({
    mode: 'onChange',
    defaultValues: {
      enabled: authUser.notificationsEnabled,
    },
  })

  const onSubmit = useCallback(
    async (data: EditEmailNotificationsForm) => {
      const result = await serverPostRequest({
        path: '/api/user/edit/notifications',
        params: {
          enabled: data.enabled,
        },
      })

      if (result) {
        appDispatch(authActions.setAuthUserNotificationsEnabled(data.enabled))
        reset({
          enabled: data.enabled,
        })
      }
    },
    [appDispatch, reset, serverPostRequest],
  )

  return (
    <SettingsSection
      id="notifications"
      title="Notifications"
      description="Manage your personal notification settings.

    "
    >
      <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
        <div>Receive weekly summaries of watched accounts</div>
        <ToggleInput
          control={control}
          inputName={'enabled'}
          setValue={(enabled) => onSubmit({ enabled })}
        />
      </div>
    </SettingsSection>
  )
}

const WalletsEdit = (): JSX.Element => {
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const watchedAccounts = useAppSelector(selectAllWatchedAccounts)
  const walletsToChainIdsMap = watchedAccounts.reduce(
    (acc, account) => {
      const { chainId, address } = account
      acc[address] = acc[address] ?? []
      if (!acc[address].includes(chainId)) {
        acc[address].push(chainId)
      }
      return acc
    },
    {} as Record<string, SupportedChainId[]>,
  )

  const [newWalletOpen, setNewWalletOpen] = useState(false)
  const [selectedWallet, setSelectedWallet] = useState<IAddress>()
  const [dialogState, setDialogState] = useState<AccountSettingsDialogState>()

  return (
    <SettingsSection
      id="wallets"
      title="Wallets"
      description={
        "Add external wallets you want to track in the protocol. These wallets will show up in your dashboard's activity feed and contribute towards your balance. You can select the specific networks for each wallet you want to monitor."
      }
    >
      <List
        items={[
          ...Object.entries(walletsToChainIdsMap).map(([address, chainIds]) => {
            const wallet = address as IAddress
            return {
              id: address,
              content: (
                <AccountListItem
                  isConnected={wallet === connectedAddress}
                  address={wallet}
                />
              ),
              image: (
                <SplitsAvatar
                  size={20}
                  address={wallet}
                  className="flex-shrink-0"
                />
              ),
              meta: <ChainLogo chainIds={chainIds} />,
              dialog: {
                content: (
                  <AccountSettingsDialogContent
                    state={dialogState}
                    setState={setDialogState}
                    address={wallet}
                    closeDialog={() => {
                      setSelectedWallet(undefined)
                      setDialogState(undefined)
                    }}
                  />
                ),
                open: selectedWallet === wallet,
                onOpenChange: (open: boolean) => {
                  setSelectedWallet(open ? wallet : undefined)
                  setDialogState(undefined)
                },
              },
            }
          }),
          {
            content: 'Add wallet',
            dialog: {
              content: (
                <AddAccountDialogContent
                  onClose={() => setNewWalletOpen(false)}
                />
              ),
              open: newWalletOpen,
              onOpenChange: setNewWalletOpen,
            },
            isCTA: true,
          },
        ]}
      />
    </SettingsSection>
  )
}

export const OrgMemberRolePill = ({ role }: { role: string }): JSX.Element => {
  return <Pill size="sm">{capitalizeFirstLetter(role)}</Pill>
}

const OrgMembersEdit = ({ activeOrg }: { activeOrg: AuthOrg }): JSX.Element => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<OrgMember>()
  const orgMember = useActiveOrgMember()
  const isOwner = orgMember?.role === 'OWNER'

  const membersAndInvitations = getOrgMembersAndInvitations(activeOrg)

  return (
    <SettingsSection
      id="team-members"
      title="Members"
      description="Manage team members and invite new members to join your team."
    >
      <>
        <List
          items={[
            ...membersAndInvitations.map((memberOrInvitation) => {
              const isInvite = memberOrInvitation.type === 'invitation'

              return {
                content: memberOrInvitation.email,
                meta: (
                  <OrgMemberRolePill
                    role={isInvite ? 'Invited' : memberOrInvitation.role}
                  />
                ),
                onClick: () => {
                  setSelectedMember(memberOrInvitation)
                  setIsModalOpen(true)
                },
                isDisabled:
                  !isOwner ||
                  isInvite ||
                  memberOrInvitation.id === orgMember?.id,
                tooltip: !isOwner
                  ? 'Only team owners can edit members'
                  : memberOrInvitation.id === orgMember?.id
                    ? 'Cannot edit your own membership'
                    : undefined,
              }
            }),
            {
              content: 'Invite member',
              isCTA: true,
              isDisabled: !isOwner,
              tooltip: !isOwner
                ? 'Only team owners can invite members'
                : undefined,
              onClick: () => {
                setIsModalOpen(true)
                setSelectedMember(undefined)
              },
            },
          ]}
        />
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <OrgMemberModal
            key={selectedMember?.id}
            orgId={activeOrg.id}
            isOpen={isModalOpen}
            setIsModalOpen={(open) => {
              setIsModalOpen(open)
              if (!open) {
                setSelectedMember(undefined)
              }
            }}
            member={selectedMember}
          />
        </Dialog>
      </>
    </SettingsSection>
  )
}

const getOrgMembersAndInvitations = (org: AuthOrg) => {
  return sortBy(
    [
      ...org.members.map((member) => ({
        ...member,
        type: 'member' as const,
      })),
      ...org.invitations.map((member) => ({
        ...member,
        type: 'invitation' as const,
      })),
    ],
    (memberOrInvitation) => new Date(memberOrInvitation.createdAt),
  )
}

type TokenWhitelistForm = {
  tokenWhitelist: string
}

const TokenWhitelistEdit = (): JSX.Element => {
  const tokenWhitelist = useAppSelector(selectTokenWhitelistTokens)
  const tokenBlocklist = useAppSelector(selectTokenBlocklistTokens)
  const { setTokenWhitelist } = useAccountSettings()

  const [confirmTokenWhitelist, setConfirmTokenWhitelist] =
    useState<IAccount[]>()

  const {
    control,
    handleSubmit,
    formState: { dirtyFields },
  } = useForm<TokenWhitelistForm>({
    mode: 'onChange',
    defaultValues: {
      tokenWhitelist: tokenWhitelist
        .map((token) => `${token.address}, ${token.chainId}`)
        .join('\n'),
    },
  })

  const formatTokenWhitelist = (tokenWhitelist: string) => {
    const trimmedWhitelist = tokenWhitelist.trim()
    const formattedTokens = trimmedWhitelist
      ? trimmedWhitelist.split('\n').map((tokenAndChain, index) => {
          const [tokenInput, chainIdInput, ...rest] = tokenAndChain.split(',')

          if (rest.length > 0) {
            throw new Error(`Invalid input on line ${index + 1}`)
          }

          let tokenAddress
          try {
            tokenAddress = getAddress(tokenInput.trim())
          } catch {
            throw new Error(`Invalid token address on line ${index + 1}`)
          }

          const chainId = parseInt(chainIdInput.trim())
          if (!isSupportedChainId(chainId)) {
            throw new Error(`Invalid chain ID on line ${index + 1}`)
          } else {
            return { address: tokenAddress, chainId }
          }
        })
      : []
    return formattedTokens
  }

  // TODO: should we validate erc20 here? i.e. fetch symbol and decimals?
  const onSubmit: SubmitHandler<TokenWhitelistForm> = async ({
    tokenWhitelist,
  }) => {
    try {
      const formattedTokens = formatTokenWhitelist(tokenWhitelist)
      const containsBlocklistedTokens = formattedTokens.some((token) =>
        tokenBlocklist.some(
          (blocklistedToken) =>
            blocklistedToken.address === token.address &&
            blocklistedToken.chainId === token.chainId,
        ),
      )
      if (containsBlocklistedTokens) {
        setConfirmTokenWhitelist(formattedTokens)
      } else {
        await setTokenWhitelist(formattedTokens)
      }
    } catch (e) {
      toast.error(`Error saving whitelist. ${e.message}.`)
      return
    }
  }

  return (
    <SettingsSection
      id="token-allowlist"
      title="Token Allowlist"
      description={
        <span>
          Paste the contract address and chain ID of ERC20 tokens you want
          displayed for your team. Chain IDs can be found on{' '}
          <Link path="https://chainlist.org/" underline newTab>
            ChainList
          </Link>
          .
        </span>
      }
    >
      <div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2 pt-2">
          <Controller
            control={control}
            defaultValue={''}
            name={`tokenWhitelist`}
            render={({ field }) => (
              <textarea
                placeholder={`0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48, 1\n0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48, 5`}
                className={
                  'h-32 w-full resize-none rounded-lg bg-gray-50 px-3 py-2 font-mono text-sm leading-relaxed ring-blue-500 transition focus:outline-none focus:ring-2 dark:bg-gray-900'
                }
                {...field}
              />
            )}
          />
          <Button
            variant="secondary"
            isDisabled={!dirtyFields.tokenWhitelist}
            type="submit"
            eventName={'clickedSaveTokenWhitelist'}
          >
            Save whitelist
          </Button>
        </form>
        <Dialog
          open={!!confirmTokenWhitelist}
          onOpenChange={(open) => {
            if (!open) {
              setConfirmTokenWhitelist(undefined)
            }
          }}
        >
          <SplitsDialogContent
            id={'confirmTokenWhitelist'}
            title={'Confirm token allowlist'}
            appButton={{
              text: 'Confirm',
              variant: 'appAction',
              onClick: async () => {
                if (!confirmTokenWhitelist)
                  throw new Error('No token allowlist to confirm')

                await setTokenWhitelist(confirmTokenWhitelist)
                setConfirmTokenWhitelist(undefined)
              },
              eventName: 'clickedConfirmTokenWhitelist',
            }}
            cancelButton={{
              eventName: 'clickedCancelTokenWhitelist',
            }}
          >
            <div className="space-y-4">
              <div>
                The following tokens are currently blocklisted and will be
                removed from the blocklist:
              </div>
              <List
                items={
                  confirmTokenWhitelist
                    ?.filter((token) =>
                      tokenBlocklist.some(
                        (blocklistedToken) =>
                          blocklistedToken.address === token.address &&
                          blocklistedToken.chainId === token.chainId,
                      ),
                    )
                    .map((token) => ({
                      image: (
                        <TokenWithoutMetadata
                          token={token.address}
                          chainId={token.chainId}
                          size={20}
                        />
                      ),
                      content: (
                        <TokenWithoutMetadata
                          token={token.address}
                          chainId={token.chainId}
                          size={20}
                          displaySymbol
                          hideImage
                        />
                      ),
                      actionIcon: <ChainLogo chainId={token.chainId} />,
                      isSelectable: false,
                    })) ?? []
                }
              />
            </div>
          </SplitsDialogContent>
        </Dialog>
      </div>
    </SettingsSection>
  )
}

type TestnetModeForm = {
  enabled: boolean
}

const TestnetView = (): JSX.Element => {
  const testnetMode = useAppSelector(selectTestnetMode)
  const appDispatch = useAppDispatch()

  const { control, reset } = useForm<TestnetModeForm>({
    mode: 'onChange',
    defaultValues: {
      enabled: testnetMode,
    },
  })

  const onSubmit = useCallback(
    async (data: TestnetModeForm) => {
      sendTrackingData('clickedTestnetMode', {
        enabled: data.enabled,
      })
      appDispatch(authActions.updateTestnetMode(data.enabled))
      reset({ enabled: data.enabled })
    },
    [appDispatch, reset],
  )

  return (
    <SettingsSection
      id="testnet-mode"
      title="Testnet Mode"
      description={
        'Display only activity on test networks in the app. Turn this on for testing and debugging.'
      }
    >
      <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
        <div>Show activity for test networks only</div>
        <ToggleInput
          control={control}
          inputName={'enabled'}
          setValue={(enabled) => onSubmit({ enabled })}
        />
      </div>
    </SettingsSection>
  )
}

const ApiKeysEdit = (): JSX.Element => {
  const apiKeys = useAppSelector(selectApiKeys)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedApiKey, setSelectedApiKey] = useState<BackendApiKey>()
  const orgMember = useActiveOrgMember()
  const isOwner = orgMember?.role === 'OWNER'

  return (
    <SettingsSection
      id="api-keys"
      title="API Keys"
      description={
        'Manage your API keys below. Reach out to our team about accessing the API to get started.'
      }
    >
      <>
        <List
          items={[
            ...Object.values(apiKeys).map((keyData) => {
              return {
                content: keyData.name,
                meta: `Added ${moment(keyData.createdAt).format(
                  'MMM D, YYYY',
                )}`,
                isDisabled: !isOwner,
                tooltip: !isOwner
                  ? 'Only team owners can edit API keys'
                  : undefined,
                dialog: {
                  content: (
                    <DeleteApiKeyModal
                      keyId={keyData.id}
                      keyName={keyData.name}
                      closeDialog={() => setSelectedApiKey(undefined)}
                    />
                  ),
                  open: selectedApiKey === keyData,
                  onOpenChange: (open: boolean) => {
                    setSelectedApiKey(open ? keyData : undefined)
                  },
                },
              }
            }),
            {
              content: 'Create API key',
              isCTA: true,
              isDisabled: !isOwner,
              tooltip: !isOwner
                ? 'Only team owners can create API keys'
                : undefined,
              onClick: () => setIsModalOpen(true),
            },
          ]}
        />
        <Dialog
          open={isModalOpen}
          onOpenChange={(open) => {
            setIsModalOpen(open)
          }}
        >
          {isModalOpen && <NewApiKeyModal setIsModalOpen={setIsModalOpen} />}
        </Dialog>
      </>
    </SettingsSection>
  )
}

const DeleteAccountEdit = (): JSX.Element => {
  const navigate = useNavigation()
  const { serverPostRequest, isProcessing } = useServerRequests()

  const clearAuth = useClearAuth()

  const onSubmit = async () => {
    const result = await serverPostRequest({
      path: '/api/user/edit/delete',
      processingMessage: 'Deleting account',
      successMessage: 'Account deleted!',
    })
    if (result) {
      navigate('/accounts')
      clearAuth()
    }
  }

  return (
    <SettingsSection
      id="delete-account"
      title="Delete Account"
      description={
        'Permanently delete your account and all its contents from the Splits Labs servers. This action is not reversible, so proceed with caution.'
      }
    >
      <div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="danger" isLoading={isProcessing}>
              Delete account
            </Button>
          </DialogTrigger>
          <SplitsDialogContent
            id={'deleteAccount'}
            title={'Delete account'}
            appButton={{
              text: 'Delete account',
              variant: 'danger',
              onClick: onSubmit,
            }}
          >
            <div>
              This will remove all data associated with your account from the
              Splits Labs servers. This does not impact your onchain activity in
              any way. This action is irreversible and cannot be undone. Proceed
              with caution.
            </div>
          </SplitsDialogContent>
        </Dialog>
      </div>
    </SettingsSection>
  )
}

type EditOrgNameForm = {
  name: string
}

const OrgNameEdit = ({ authOrg }: { authOrg: AuthOrg }): JSX.Element => {
  const { serverPutRequest, isProcessing } = useServerRequests()
  const orgMember = useActiveOrgMember()
  const { updateName } = useActiveOrgUpdates()

  const {
    control,
    watch,
    reset,
    handleSubmit,
    formState: { defaultValues, errors },
  } = useForm<EditOrgNameForm>({
    mode: 'onChange',
    defaultValues: {
      name: authOrg.name,
    },
  })
  const name = watch('name')

  const onSubmit = useCallback(
    async (data: EditOrgNameForm) => {
      const result = await serverPutRequest({
        path: '/api/org/edit/name',
        params: {
          orgId: authOrg.id,
          name: data.name,
        },
        processingMessage: 'Updating name...',
        successMessage: 'Name updated!',
      })
      if (result) {
        updateName(data.name)
        reset({
          name: data.name,
        })
      }
    },
    [authOrg.id, reset, serverPutRequest, updateName],
  )

  return (
    <SettingsSection
      id="team-name"
      title="Team Name"
      description="This is your team's visible name within the app."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="w-full">
          <TextInput
            control={control}
            inputName={'name'}
            placeholder={'Enter your team name'}
            validationFunc={() => {
              return true
            }}
            autoFocus={false}
            disabled={authOrg.isPersonal || orgMember?.role !== 'OWNER'}
            disabledTooltipMessage={
              authOrg.isPersonal
                ? 'Unable to change personal team name'
                : 'Only team owners can change the team name'
            }
          />
        </div>
        <div className="flex items-center space-x-2">
          {authOrg.isPersonal ? (
            <p className={'text-sm text-gray-500'}>
              Unable to change personal team name
            </p>
          ) : (
            <Button
              variant="secondary"
              isDisabled={
                authOrg.isPersonal ||
                name === defaultValues?.name ||
                !!errors.name
              }
              onClick={() => handleSubmit(onSubmit)}
              type={'submit'}
              eventName={'clickedEditTeamName'}
              eventProperties={{
                orgId: authOrg.id,
                name,
              }}
              isLoading={isProcessing}
            >
              Save
            </Button>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

export default AccountSettings
