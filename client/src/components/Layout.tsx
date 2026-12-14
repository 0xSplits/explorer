import React, { useCallback, useState } from 'react'

import {
  HomeIcon,
  MagnifyingGlassIcon,
  MapIcon,
  Cog6ToothIcon,
  DocumentChartBarIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline'
import {
  BookUser,
  Check,
  ChevronsUpDown,
  ExternalLink,
  LogOut,
  PlusSquare,
} from 'lucide-react'
import { usePathname } from 'next/navigation'

import Link from '~/components/Link'
import { SearchModal } from '~/components/Search'
import AccountMenu from '~/components/auth/AccountMenu'
import { ConnectWalletMobile } from '~/components/auth/ConnectWallet'
import { NewOrgModal } from '~/components/settings/NewOrgModal'
import { Dialog } from '~/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import { useAuth } from '~/context/authContext'
import { useAppSelector } from '~/hooks/redux'
import { useActiveOrg, useSetActiveOrg } from '~/hooks/useActiveOrg'
import useKeyup from '~/hooks/useKeyup'
import { useNavigation } from '~/hooks/useNavigation'
import { useClearAuth, useServerRequests } from '~/hooks/useRequests'
import { selectAuthUser, selectTestnetMode } from '~/store/authSlice'
import { selectIsModalOpen } from '~/store/pageSlice'
import { selectWeb3ConnectedAddress } from '~/store/splitsSlice'
import { isMobileDevice } from '~/utils/devices'
import { cn } from '~/utils/tailwind-utils'
import { sendTrackingData } from '~/utils/tracking'

function MenuItem({
  className,
  path,
  icon,
  title,
  isActive,
  onClick,
}: {
  className?: string
  path?: string
  icon: JSX.Element
  title: string
  isActive?: boolean
  onClick?: () => void
}): JSX.Element {
  const item = (
    <div
      onClick={() => sendTrackingData('navigation', { title })}
      className={cn(
        'group flex cursor-pointer items-center justify-center space-x-2.5 rounded-lg px-2 py-2 transition md:w-full md:justify-start',
        className,
        {
          'bg-black/5 dark:bg-white/10': isActive,
          'hover:bg-black/5 dark:hover:bg-white/5': !isActive,
        },
      )}
    >
      <div
        className={cn('relative flex transition', {
          'text-primary-500': isActive,
          'text-gray-500 md:text-black md:dark:text-white': !isActive,
        })}
      >
        {icon}
      </div>
      <div className="hidden w-full overflow-hidden md:flex md:justify-between">
        {title}
      </div>
    </div>
  )
  if (onClick) return <div onClick={onClick}>{item}</div>
  if (path) return <Link path={path}>{item}</Link>
  return item
}

function MenuButtonItem({
  className,
  isActive,
  onClick,
  icon,
  title,
  shortcut,
}: {
  className?: string
  isActive?: boolean
  onClick: React.MouseEventHandler<HTMLButtonElement>
  icon: JSX.Element
  title: string
  shortcut?: string
}): JSX.Element {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group flex cursor-pointer items-center justify-between rounded-[40px] p-2 text-sm transition md:w-full md:bg-black/5 md:hover:bg-black/10 md:dark:bg-white/10 md:dark:hover:bg-white/20',
        className,
        {
          'text-black': isActive,
          'text-gray-500': !isActive,
        },
      )}
    >
      <div className="hidden md:block"></div>
      <div className="flex items-center space-x-2">
        <div className="">{icon}</div>
        <div className="hidden md:flex">{title}</div>
      </div>
      <div className="hidden rounded-sm bg-black/5 px-1 font-mono text-xs text-gray-500 md:flex dark:bg-white/10 dark:text-white/50">
        {shortcut}
      </div>
    </button>
  )
}

const LogoutButton = (): JSX.Element => {
  const navigate = useNavigation()
  const { serverPostRequest } = useServerRequests()
  const clearAuth = useClearAuth()

  return (
    <DropdownMenuItem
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
      <div className="flex items-center space-x-2">
        <LogOut className="h-4 w-4" />
        <div>Log out</div>
      </div>
    </DropdownMenuItem>
  )
}

function OrgSelector(): JSX.Element {
  const authUser = useAppSelector(selectAuthUser)
  const { org: activeOrg } = useActiveOrg()
  const { setActiveOrg } = useSetActiveOrg()

  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  if (!authUser || !activeOrg) return <></>

  return (
    <div className="hidden border-b border-gray-200 pb-6 md:flex dark:border-gray-700">
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <div
            className={cn(
              'hidden w-full cursor-pointer items-center justify-between space-x-1 rounded-lg p-0.5 text-left transition hover:bg-gray-100 md:flex dark:hover:bg-gray-700',
              { 'border-gray-300 dark:border-gray-600': isDropdownOpen },
            )}
          >
            <div className="flex flex-grow items-center space-x-2 overflow-hidden">
              <div className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-gray-500">
                <div className="text-center font-semibold text-white">
                  {activeOrg.name.charAt(0)}
                </div>
              </div>
              <div className="min-w-0 -space-y-0.5">
                <div className="truncate text-sm font-medium">
                  {activeOrg.name}
                </div>
                <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {authUser.email}
                </div>
              </div>
            </div>
            <ChevronsUpDown className="h-4 w-4 flex-shrink-0" />
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={`z-40 w-48 max-w-xs divide-y divide-gray-200 overflow-clip rounded-md border border-gray-200 bg-white text-sm focus:outline-none md:w-60 md:shadow-lg dark:divide-gray-700 dark:border-gray-700 dark:bg-black`}
        >
          <div className="p-1">
            <div className="p-3 pb-1.5 text-xs text-gray-500">Teams</div>
            {authUser.orgs.map((org, index) => (
              <DropdownMenuItem
                key={index}
                onClick={() => {
                  setActiveOrg(org, '/')
                }}
              >
                <div className="flex flex-grow items-center space-x-2 overflow-hidden">
                  <div className="relative flex h-5 w-5 flex-shrink-0 items-center justify-center rounded bg-gray-500">
                    <div className="text-center text-xs font-semibold text-white">
                      {org.name.charAt(0)}
                    </div>
                  </div>
                  <div className="w-full truncate">{org.name}</div>
                </div>
                {org.id === activeOrg.id && (
                  <Check className="ml-1 h-4 w-4" strokeWidth={2} />
                )}
              </DropdownMenuItem>
            ))}
            <div
              className="flex cursor-pointer items-center p-3 hover:bg-gray-100 dark:hover:bg-gray-900"
              onClick={() => {
                setIsDropdownOpen(false)
                setIsModalOpen(true)
              }}
            >
              <PlusSquare className="mr-2 h-5 w-5 text-primary-500" />
              Create a team
            </div>
          </div>
          <div className="p-1">
            <Link path="/settings">
              <DropdownMenuItem
                onClick={() => {
                  setIsDropdownOpen(false)
                }}
              >
                Settings
              </DropdownMenuItem>
            </Link>
            <Link path="https://splits.org/help/" newTab>
              <DropdownMenuItem
                onClick={() => {
                  setIsDropdownOpen(false)
                }}
              >
                <div className="flex flex-grow items-center space-x-2">
                  <div>Support</div>
                </div>
                <ExternalLink className="h-4 w-4 flex-shrink-0 text-gray-300 dark:text-gray-700" />
              </DropdownMenuItem>
            </Link>
            {authUser && authUser.isSplitsAdmin && (
              <Link path="/admin">
                <DropdownMenuItem
                  onClick={() => {
                    setIsDropdownOpen(false)
                  }}
                >
                  Admin tools
                </DropdownMenuItem>
              </Link>
            )}
          </div>
          <div className="p-1">
            <LogoutButton />
          </div>
        </DropdownMenuContent>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <NewOrgModal
            isModalOpen={isModalOpen}
            setIsModalOpen={setIsModalOpen}
          />
        </Dialog>
      </DropdownMenu>
    </div>
  )
}

const Sidebar = ({
  setIsSearchModalOpen,
  isSearchModalOpen,
}: {
  setIsSearchModalOpen: (isOpen: boolean) => void
  isSearchModalOpen: boolean
}) => {
  const testnetMode = useAppSelector(selectTestnetMode)

  return (
    <div
      className={cn(
        'sticky hidden w-[240px] flex-shrink-0 flex-col items-start justify-between bg-white md:flex lg:w-[260px] dark:bg-black',
        'top-0 h-screen',
      )}
    >
      <div className={'flex h-full w-full flex-col justify-between p-6'}>
        <div
          className={cn('flex flex-col space-y-8', {
            'mt-6': testnetMode,
          })}
        >
          <div className="flex flex-col space-y-2">
            <NavigationMenu
              setIsSearchModalOpen={setIsSearchModalOpen}
              isSearchModalOpen={isSearchModalOpen}
            />
          </div>
        </div>
        <AccountSettingsMenu />
      </div>
    </div>
  )
}

const Layout = ({
  children,
  displaySidebar = true,
}: {
  children: React.ReactNode
  displaySidebar?: boolean
}): JSX.Element => {
  const isModalOpen = useAppSelector(selectIsModalOpen)
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false)
  const pathname = usePathname()

  const testnetMode = useAppSelector(selectTestnetMode)

  const handlePageKeyup = useCallback(
    (event: KeyboardEvent) => {
      // Headlessui does not allow two Dialog components to be open at the same time, unless
      // one is nested inside the other. Just disable the search feature for now if a modal
      // is open.
      if (isModalOpen) return // TODO: I think this is not relevant anymore. Should cleanup.

      if (event.target instanceof Element) {
        if (
          event.target.nodeName === 'INPUT' ||
          event.target.nodeName === 'TEXTAREA'
        ) {
          // If the user is typing in an input, don't process any of those keystrokes here
          return
        }
      }
      if (event.code === 'Slash' && pathname !== '/search/')
        setIsSearchModalOpen(true)
    },
    [isModalOpen, pathname],
  )

  useKeyup(handlePageKeyup)

  return (
    <>
      {testnetMode && (
        <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-center bg-blue-800 py-1 text-xs text-blue-50">
          <Link path={'/settings#testnet-mode'}>
            Testnet mode enabled &rarr;
          </Link>
        </div>
      )}
      <main className="flex text-black dark:text-white">
        {displaySidebar && (
          <Sidebar
            setIsSearchModalOpen={setIsSearchModalOpen}
            isSearchModalOpen={isSearchModalOpen}
          />
        )}
        <div
          className={cn(
            'mx-auto w-full max-w-5xl px-3 pb-32 md:px-6 md:pb-12 lg:px-8 2xl:px-0',
            testnetMode && 'pt-3',
          )}
        >
          {children}
        </div>
        <div className="fixed bottom-0 z-30 flex w-full md:hidden">
          <div className="flex w-full items-center justify-evenly border-y border-gray-300 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-black">
            <NavigationMenu
              setIsSearchModalOpen={setIsSearchModalOpen}
              isSearchModalOpen={isSearchModalOpen}
            />
          </div>
        </div>
        {isSearchModalOpen && (
          <SearchModal
            onClose={() => {
              setIsSearchModalOpen(false)
            }}
          />
        )}
      </main>
    </>
  )
}

const NavigationMenu = ({
  setIsSearchModalOpen,
  isSearchModalOpen,
}: {
  setIsSearchModalOpen: (isOpen: boolean) => void
  isSearchModalOpen: boolean
}) => {
  const pathname = usePathname()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const authUser = useAppSelector(selectAuthUser)
  const isMobile = isMobileDevice()
  const { setLoginModalState } = useAuth()

  return (
    <>
      <OrgSelector />
      {!isMobile && (
        <div className="md:py-4">
          <MenuButtonItem
            onClick={() => setIsSearchModalOpen(true)}
            icon={<MagnifyingGlassIcon className="w-6" />}
            isActive={isSearchModalOpen}
            title={'Search'}
          />
        </div>
      )}
      {(connectedAddress || authUser) && (
        <MenuItem
          path={'/'}
          icon={<HomeIcon className="w-5" />}
          title={'Dashboard'}
          isActive={pathname === '/'}
        />
      )}
      {isMobile && (
        <MenuButtonItem
          onClick={() => setIsSearchModalOpen(true)}
          icon={<MagnifyingGlassIcon className="w-5" />}
          title={'Search'}
        />
      )}
      <MenuItem
        path={'/new'}
        icon={<PencilSquareIcon className="w-5" />}
        title={'New contract'}
        isActive={pathname.startsWith('/new/')}
      />
      {!isMobile && authUser && (
        <MenuItem
          path={'/addresses'}
          icon={<BookUser className="w-5 stroke-[1.5px]" />}
          title={'Address book'}
          isActive={pathname === '/addresses/'}
        />
      )}
      <MenuItem
        path={'/accounts'}
        icon={<MapIcon className="w-5" />}
        title={'Explore'}
        isActive={pathname === '/accounts/'}
      />
      {!isMobile && authUser && (
        <MenuItem
          path={'/statements'}
          icon={<DocumentChartBarIcon className="w-5" />}
          title={`Statements`}
          isActive={pathname.startsWith('/statements/')}
        />
      )}
      {!isMobile && authUser && (
        <MenuItem
          path={'/settings'}
          icon={<Cog6ToothIcon className="w-5" />}
          className="md:hidden"
          title={authUser.email}
          isActive={pathname === '/settings/'}
          onClick={authUser ? undefined : () => setLoginModalState(true)}
        />
      )}
      {isMobile && <ConnectWalletMobile location={'authBox'} />}
    </>
  )
}

const AccountSettingsMenu = () => {
  return <AccountMenu />
}

export default Layout
