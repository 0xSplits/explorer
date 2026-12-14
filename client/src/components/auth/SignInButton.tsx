import * as React from 'react'

import Button from '~/components/ui/button'
import { useAuth } from '~/context/authContext'

export const SignInButton = ({ fluid }: { fluid?: boolean }): JSX.Element => {
  const { setLoginModalState } = useAuth()

  return (
    <Button
      fullWidth={fluid}
      variant={'secondary'}
      onClick={() => setLoginModalState(true)}
      eventName={'openSignUp'}
    >
      Sign in or register
    </Button>
  )
}
