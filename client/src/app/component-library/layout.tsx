'use client'

import React from 'react'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRouter } from 'next/navigation'

import ProgressiveBackButton from '~/components/admin/ProgressiveBackButton'
import { cn } from '~/utils/tailwind-utils'
const links = [
  {
    href: 'address-link',
    name: 'AddressLink',
  },
  {
    href: 'avatar',
    name: 'Avatar',
  },
  {
    href: 'button',
    name: 'Button',
  },
  {
    href: 'chain-logo',
    name: 'ChainLogo',
  },
  {
    href: 'collapsible',
    name: 'Collapsible',
  },
  {
    href: 'copyable',
    name: 'Copyable',
  },
  {
    href: 'copyable-address',
    name: 'CopyableAddress',
  },
  { href: 'dialog', name: 'Dialog' },
  {
    href: 'empty-state',
    name: 'EmptyState',
  },
  {
    href: 'group',
    name: 'Group',
  },
  {
    href: 'inputs',
    name: 'Inputs',
  },
  {
    href: 'loading-spinner',
    name: 'LoadingSpinner',
  },
  {
    href: 'message',
    name: 'Message',
  },
  {
    href: 'pill',
    name: 'Pill',
  },
  {
    href: 'skeleton',
    name: 'Skeleton',
  },
  {
    href: 'tabs',
    name: 'Tabs',
  },
  {
    href: 'token',
    name: 'Token',
  },
]

const ComponentLibraryLayout = ({ children }: { children: JSX.Element }) => {
  const pathname = usePathname()
  const router = useRouter()
  return (
    // -mb-12 to offset bottom padding in main Layout component
    <div className="-mb-12 flex space-x-8">
      <div className="no-scrollbar sticky top-0 flex h-screen w-48 flex-shrink-0 flex-col space-y-1 overflow-y-scroll py-8">
        <ProgressiveBackButton
          homePath="/admin"
          hasProgress={pathname !== '/component-library/'}
          onClick={() => {
            router.push('/component-library/')
          }}
        />

        <div className="px-3 pt-8 text-sm font-medium">Foundations</div>
        <Link
          href={`/component-library/`}
          className={cn(
            'rounded-lg px-3 py-2 text-sm text-gray-500 transition hover:bg-black/5 dark:hover:bg-white/5',
            {
              'bg-black/5 font-medium text-black dark:bg-white/5 dark:text-white':
                pathname === `/component-library/`,
            },
          )}
        >
          Home
        </Link>
        <div className="h-4 w-full" />
        <div className="px-3 text-sm font-medium">Components</div>
        {links.map(({ href, name }) => (
          <Link
            key={href}
            href={`/component-library/${href}`}
            className={cn(
              'rounded-lg px-3 py-2 text-sm text-gray-500 transition hover:bg-black/5 dark:hover:bg-white/5',
              {
                'bg-black/5 font-medium text-black dark:bg-white/5 dark:text-white':
                  pathname === `/component-library/${href}/`,
              },
            )}
          >
            {name}
          </Link>
        ))}
      </div>
      <div className="w-full p-8">{children}</div>
    </div>
  )
}
export default ComponentLibraryLayout
