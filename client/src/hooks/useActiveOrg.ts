import { useCallback } from 'react'

import { QueryClient, useQueryClient } from '@tanstack/react-query'
import { Draft, produce } from 'immer'
import { useCookies } from 'react-cookie'

import { SPLITS_ACTIVE_ORG_COOKIE } from '~/constants/cookies'
import { QUERY_KEYS } from '~/constants/react-query'
import { useAppSelector } from '~/hooks/redux'
import { useNavigation } from '~/hooks/useNavigation'
import { useQueryWrapper } from '~/hooks/useQueryWrapper'
import { useServerRequests } from '~/hooks/useRequests'
import { selectAuthUser } from '~/store/authSlice'
import {
  AuthOrg,
  AuthUserOrg,
  BackendPasskey,
  OrgInvitation,
  OrgMember,
} from '~/types'

export const useActiveOrgId = () => {
  const authUser = useAppSelector(selectAuthUser)
  const [cookies] = useCookies([SPLITS_ACTIVE_ORG_COOKIE.name])

  // Ignore the org id if there's no auth user. We save it after logout so that
  // we can redirect the user back to the correct org on login, but otherwise
  // should treat it as undefined if not authed.
  if (!authUser) return undefined
  return cookies[SPLITS_ACTIVE_ORG_COOKIE.name] as string | undefined
}

type ActiveOrgResponse = {
  org: AuthOrg
}

export const useActiveOrg = () => {
  const authUser = useAppSelector(selectAuthUser)
  const activeOrgId = useActiveOrgId()
  const { serverGetRequest } = useServerRequests()

  const fetchActiveOrg = useCallback(async () => {
    const orgId = activeOrgId ?? authUser!.personalOrg.id

    if (!orgId) throw new Error('No orgId')

    const activeOrgResponse = (await serverGetRequest<ActiveOrgResponse>({
      path: `/api/org/${orgId}`,
      onError: (error) => {
        // throwing here means activeOrgResponse can no longer be undefined,
        // hence the ! on the whole call
        throw error
      },
    }))!

    return activeOrgResponse.data
  }, [activeOrgId, serverGetRequest, authUser])

  const {
    data: responseData,
    isLoading: isLoadingOrg,
    refetch,
  } = useQueryWrapper<ActiveOrgResponse>({
    queryKey: getQueryKey(activeOrgId),
    queryFn: fetchActiveOrg,
    refetchInterval: 10_000,
    enabled: !!authUser,
    initialData: (): ActiveOrgResponse | undefined => {
      if (authUser && authUser.orgs && activeOrgId) {
        const userOrg = authUser.orgs.find((org) => org.id === activeOrgId)
        if (userOrg) {
          return {
            org: {
              ...userOrg,
              invitations: [],
              members: [],
              passkeys: [],
            },
          }
        }
      }
    },
  })

  return {
    org: responseData?.org,
    isLoading: isLoadingOrg,
    refetch,
  }
}

const getQueryKey = (activeOrgId: string | undefined) => [
  QUERY_KEYS.ACTIVE_ORG,
  activeOrgId,
]

export const useActiveOrgMember = (): OrgMember | undefined => {
  const { org: activeOrg } = useActiveOrg()
  const authUser = useAppSelector(selectAuthUser)
  return activeOrg?.members.find((member) => member.id === authUser?.id)
}

export const useActiveOrgUpdates = () => {
  const queryClient = useQueryClient()
  const authUser = useAppSelector(selectAuthUser)
  const activeOrgId = useActiveOrgId()

  const updateActiveOrg = useCallback(
    (recipe: (org: Draft<AuthOrg>) => void) => {
      updateActiveOrgInQueryCache(activeOrgId, queryClient, recipe)
    },
    [queryClient, activeOrgId],
  )

  return {
    updateOrgMember: useCallback(
      (member: OrgMember) => {
        updateActiveOrg((org) => {
          org.members = org.members.map((m) =>
            m.id === member.id ? member : m,
          )
        })
      },
      [updateActiveOrg],
    ),
    addInvite: useCallback(
      (invite: OrgInvitation) => {
        updateActiveOrg((org) => {
          org.invitations.push(invite)
        })
      },
      [updateActiveOrg],
    ),
    removeOrgMember: useCallback(
      (memberId: string) => {
        updateActiveOrg((org) => {
          org.members = org.members.filter((member) => member.id !== memberId)
        })
      },
      [updateActiveOrg],
    ),
    addPasskey: useCallback(
      (passkeyData: BackendPasskey) => {
        updateActiveOrg((org) => {
          org.passkeys.push({
            ...passkeyData,
            displayName: org.isPersonal
              ? passkeyData.name
              : `${authUser!.email} - ${passkeyData.name}`,
            user: {
              id: authUser!.id,
              email: authUser!.email,
            },
          })
        })
      },
      [updateActiveOrg, authUser],
    ),
    removePasskey: useCallback(
      (passkeyId: string) => {
        updateActiveOrg((org) => {
          org.passkeys = org.passkeys.filter(
            (passkey) => passkey.id !== passkeyId,
          )
        })
      },
      [updateActiveOrg],
    ),
    updateName: useCallback(
      (name: string) => {
        updateActiveOrg((org) => {
          org.name = name
        })
      },
      [updateActiveOrg],
    ),
  }
}

const updateActiveOrgInQueryCache = (
  activeOrgId: string | undefined,
  queryClient: QueryClient,
  recipe: (org: Draft<AuthOrg>) => void,
) => {
  queryClient.setQueryData<ActiveOrgResponse>(
    getQueryKey(activeOrgId),
    (data) => {
      if (data?.org) {
        return { org: produce(data.org, (draft) => recipe(draft)) }
      }
    },
  )
}

export function useSetActiveOrg(): {
  setActiveOrg: (org: AuthUserOrg, destinationPath?: string) => void
} {
  const navigate = useNavigation()
  const [, setCookie] = useCookies([SPLITS_ACTIVE_ORG_COOKIE.name])
  const activeOrgId = useActiveOrgId()

  const setActiveOrg = useCallback(
    (org: AuthUserOrg, destinationPath?: string) => {
      if (org.id === activeOrgId) return
      setCookie(
        SPLITS_ACTIVE_ORG_COOKIE.name,
        org.id,
        SPLITS_ACTIVE_ORG_COOKIE.options,
      )
      if (destinationPath) navigate(destinationPath)
    },
    [navigate, setCookie, activeOrgId],
  )

  return { setActiveOrg }
}
