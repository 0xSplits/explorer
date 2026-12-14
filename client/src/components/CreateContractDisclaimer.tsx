import React from 'react'

const CreateContractDisclaimer = ({
  contractName,
  templateName,
}: {
  contractName?: string
  templateName?: string
}): JSX.Element => {
  if (!contractName && !templateName)
    throw new Error('At least one of contract or template required')
  if (contractName && templateName)
    throw new Error('Only one of contract or template allowed')

  return (
    <div className="mx-auto -mt-4 max-w-md text-center text-xs text-gray-400 dark:text-gray-500">
      By creating a{' '}
      {contractName ? `${contractName} contract` : `${templateName}`} you agree
      to the{' '}
      <a
        className="hover:underline"
        target="blank"
        href="https://splits.org/terms/"
      >
        Terms of Service
      </a>{' '}
      and acknowledge that you have read &amp; understand the{' '}
      <a
        className="hover:underline"
        target="blank"
        href="https://splits.org/disclaimer/"
      >
        Protocol Disclaimer
      </a>
    </div>
  )
}

export default CreateContractDisclaimer
