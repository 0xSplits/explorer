'use client'

import React, { useState } from 'react'

import Card from '~/components/Card'
import Button from '~/components/ui/button'

const ErrorComponent = () => {
  throw new Error('Test error')
}

function Page() {
  const [error, setError] = useState(false)

  return (
    <div className="mt-8">
      <Card>
        <div className="flex gap-2">
          <Button onClick={() => setError(true)}>Render error</Button>
        </div>
      </Card>

      {error && <ErrorComponent />}
    </div>
  )
}

export default Page
