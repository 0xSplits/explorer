'use client'

import '@rainbow-me/rainbowkit/styles.css'

import React, { ReactNode, Suspense } from 'react'

import { SplitsProvider as SdkProvider } from '@0xsplits/splits-sdk-react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'

import GlobalModal from '~/components/GlobalModal'
import Layout from '~/components/Layout'
import LoadingIndicator from '~/components/LoadingIndicator'
import LoadingSpinner from '~/components/LoadingSpinner'
import LoginModal from '~/components/LoginModal'
import AuthProvider from '~/context/authContext'
import SplitsProvider from '~/context/splitsContext'
import { useAppSelector } from '~/hooks/redux'
import { selectWeb3Chain } from '~/store/splitsSlice'
import { store } from '~/store/store'
import { initTracking, sendTrackingData } from '~/utils/tracking'

// Dynamic imports with ssr: false to prevent indexedDB errors during build
// WalletConnect and other Web3 dependencies use indexedDB which is not available on the server
const WagmiProviderWrapper = dynamic(
  () =>
    import('~/context/externalContext').then((mod) => mod.WagmiProviderWrapper),
  { ssr: false },
)
const RainbowProvider = dynamic(
  () => import('~/context/externalContext').then((mod) => mod.RainbowProvider),
  { ssr: false },
)

const isClientSide = typeof window !== 'undefined'

if (isClientSide) {
  initTracking()
}

const queryClient = new QueryClient()

export default function App({
  children,
}: {
  children: ReactNode
}): JSX.Element {
  const pathname = usePathname()
  React.useEffect(() => {
    if (pathname) {
      sendTrackingData('pageview', {
        pathname,
      })
    }
  }, [pathname])

  const toasterElement = (
    <Toaster
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'px-4 py-3.5 text-xs flex space-x-2 items-start w-80 rounded shadow-lg border border-black/5 dark:border-white/10 backdrop-blur-lg text-black dark:text-white bg-white dark:bg-gray-500/50',
          error:
            'text-red-600 dark:text-red-300 bg-red-100/80 dark:bg-red-900/80',
          success:
            'text-green-600 dark:text-green-300 bg-green-100/80 dark:bg-green-900/80',
          warning:
            'text-yellow-600 dark:text-yellow-300 bg-yellow-100/80 dark:bg-yellow-900/80',
          info: 'text-blue-600 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-900/80',
          icon: 'relative shrink-0 h-4 w-4 flex items-center',
          actionButton:
            'text-white bg-gray-900 mr-0 !ml-auto rounded-sm h-6 text-xs px-2 cursor-pointer',
        },
        duration: 8000,
      }}
      icons={{
        loading: <LoadingSpinner size="lg" variant="black" />,
      }}
    />
  )

  return (
    <>
      <QueryClientProvider client={queryClient}>
        <WagmiProviderWrapper>
          <RainbowProvider>
            <SdkProvider>
              <Provider store={store}>
                <AuthProvider>
                  {toasterElement}
                  <SplitsProvider>
                    <AppContainer>{children}</AppContainer>
                  </SplitsProvider>
                </AuthProvider>
              </Provider>
            </SdkProvider>
          </RainbowProvider>
        </WagmiProviderWrapper>
      </QueryClientProvider>
    </>
  )
}

const shouldShowSidebar = (pathname = ''): boolean => {
  if (/\/statements\/[^/]*\/share\//.test(pathname)) {
    //hide sidebar on the statement share page
    return false
  }
  return true
}

const AppContainer = ({ children }: { children: ReactNode }): JSX.Element => {
  const pathname = usePathname()

  const chain = useAppSelector(selectWeb3Chain)

  const displaySidebar = shouldShowSidebar(pathname)
  return (
    <Layout displaySidebar={displaySidebar}>
      <Suspense fallback={<LoadingIndicator />}>
        <LoginModal />
        <GlobalModal />
        {chain ? children : <LoadingIndicator />}
      </Suspense>
    </Layout>
  )
}
