import React, { forwardRef } from 'react'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { selectAuthUser } from '~/store/authSlice'
import {
  updateQueryStringParameter,
  getNavigationUriParam,
} from '~/utils/devices'
import { cn } from '~/utils/tailwind-utils'
import { TrackingProperties, sendTrackingData } from '~/utils/tracking'

export interface ISplitsLink extends React.HTMLAttributes<HTMLAnchorElement> {
  children: React.ReactNode
  path?: string
  newTab?: boolean
  className?: string
  chainId?: number
  underline?: boolean
  eventName?: string
  eventProperties?: TrackingProperties
  requireAuth?: boolean
}

const SplitsLink = forwardRef<HTMLAnchorElement, ISplitsLink>(
  (
    {
      path,
      children,
      newTab,
      className,
      chainId,
      underline = false,
      eventName,
      eventProperties,
      requireAuth,
      onClick,
    },
    ref,
  ) => {
    const searchParams = useSearchParams()
    const chainIdParam = searchParams?.get('chainId')
    const { setLoginModalState } = useAuth()
    const authUser = useAppSelector(selectAuthUser)

    if (!path) {
      return <>{children}</>
    }

    let href = path
    if (path.includes('/accounts/') || path.includes('/new/')) {
      if (chainId) {
        href = updateQueryStringParameter(path, 'chainId', chainId.toString())
      } else {
        href = getNavigationUriParam(chainIdParam, href)
      }
    }

    return (
      <Link href={href} passHref={newTab} legacyBehavior>
        <a
          target={newTab ? '_blank' : undefined}
          ref={ref}
          rel={newTab ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (requireAuth && !authUser) {
              e.preventDefault()
              setLoginModalState(true)
            } else {
              if (eventName) {
                sendTrackingData(eventName, eventProperties)
              }
              if (onClick) onClick(e)
            }
          }}
          className={cn(className, {
            'underline underline-offset-2': underline,
          })}
        >
          {children}
        </a>
      </Link>
    )
  },
)

SplitsLink.displayName = 'SplitsLink'

export default SplitsLink
