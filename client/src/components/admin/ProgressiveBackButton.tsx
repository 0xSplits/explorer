import React from 'react'

import Link from '~/components/Link'
import Button from '~/components/ui/button'

const ProgressiveBackButton = ({
  hasProgress = false,
  onClick,
  homePath,
}: {
  hasProgress: boolean
  onClick: () => void
  homePath: string
}) => {
  return (
    <div className="inline text-sm">
      {hasProgress ? (
        <Button variant="secondary" onClick={onClick}>
          &larr; Back
        </Button>
      ) : (
        <Link path={homePath} className="inline-block">
          <Button asChild variant="secondary">
            &larr; Back
          </Button>
        </Link>
      )}
    </div>
  )
}

export default ProgressiveBackButton
