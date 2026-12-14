'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { round, sumBy } from 'lodash'
import { XIcon } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import {
  useForm,
  useFieldArray,
  useWatch,
  Control,
  UseFormSetValue,
  UseFormSetError,
  FieldArrayWithId,
  UseFieldArrayRemove,
  UseFieldArrayAppend,
} from 'react-hook-form'
import { isAddress } from 'viem'

import ConfirmationModal from '~/components/ConfirmationModal'
import CreateContractDisclaimer from '~/components/CreateContractDisclaimer'
import Group, { GroupHeader } from '~/components/Group'
import SplitsLink from '~/components/Link'
import Message from '~/components/Message'
import NewContractHeader from '~/components/NewContractHeader'
import {
  DIVERSIFIER_EMPTY_RECIPIENT,
  DiversifierOutputTokenSelector,
  OracleSelector,
  PASS_THROUGH_TOKEN_ADDRESS,
  PairName,
  ScaleFactorSelector,
} from '~/components/SwapperDisplay'
import TransactionButton from '~/components/auth/TransactionButton'
import AddressInput from '~/components/inputs/AddressInput'
import InputRow from '~/components/inputs/InputRow'
import NumberInput from '~/components/inputs/NumberInput'
import LabelInput from '~/components/inputs/custom/LabelInput'
import OwnerSelector from '~/components/inputs/custom/OwnerSelector'
import TokenInput from '~/components/inputs/custom/TokenInput'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import Button from '~/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '~/components/ui/collapsible'
import {
  ADDRESS_ZERO,
  getSplitsUniV3OracleAddress,
} from '~/constants/addresses'
import { CHAIN_INFO } from '~/constants/chains'
import {
  MAX_SPLIT_OWNERSHIP,
  MIN_SPLIT_OWNERSHIP,
  SPLIT_RECIPIENT_MAX_DECIMALS,
} from '~/constants/splits'
import { useAppSelector } from '~/hooks/redux'
import { useCreateDiversifier } from '~/hooks/useTemplateAction'
import { useGlobalToggle } from '~/hooks/utils'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import {
  DEFAULT_SCALED_OFFER_FACTOR,
  DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN,
} from '~/utils/swapper'

type CreateDiversifierFormType = {
  recipients: {
    address: string
    ownership: number | undefined
    outputToken: string
  }[]
  owner: string
  oracle: string
  defaultScaledOfferFactor: number
  pairOverrides: {
    pairId: string
    scaledOfferFactor: number
  }[]
  label: {
    name: string
    isGlobal: boolean
  }
}

const FORM_DEFAULT_VALUES = {
  recipients: [DIVERSIFIER_EMPTY_RECIPIENT, DIVERSIFIER_EMPTY_RECIPIENT],
  owner: '',
  oracle: '',
  defaultScaledOfferFactor: DEFAULT_SCALED_OFFER_FACTOR,
  pairOverrides: [],
}

export default function NewDiversifier(): JSX.Element {
  return (
    <OneColumnLayout narrow>
      <div className="space-y-12">
        <NewContractHeader
          type="Diversifier"
          description={
            <div className="max-w-prose text-sm">
              Diversifier automatically splits and swaps an income stream into
              multiple tokens. You can use this contract to diversify an income
              stream before it hits your wallet.{' '}
              <SplitsLink
                path={'https://splits.org/protocol/docs/templates/diversifier'}
                underline
                newTab
              >
                Learn more
              </SplitsLink>
            </div>
          }
        />
        <CreateDiversifierForm />
      </div>
    </OneColumnLayout>
  )
}

const CreateDiversifierForm = (): JSX.Element => {
  const searchParams = useSearchParams()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const chain = useAppSelector(selectWeb3Chain)
  const { createDiversifier, isProcessing } = useCreateDiversifier()
  const { globalToggle } = useGlobalToggle()

  const { control, watch, handleSubmit, setError, setValue } =
    useForm<CreateDiversifierFormType>({
      mode: 'onChange',
      defaultValues: {
        ...FORM_DEFAULT_VALUES,
        owner: connectedAddress ? connectedAddress : '',
        oracle: chain ? getSplitsUniV3OracleAddress(chain.id) : '',
        recipients: [
          {
            ...FORM_DEFAULT_VALUES.recipients[0],
            address: connectedAddress ? connectedAddress : '',
          },
          {
            ...FORM_DEFAULT_VALUES.recipients[1],
            address: connectedAddress ? connectedAddress : '',
          },
        ],
        label: {
          name: '',
          isGlobal: globalToggle,
        },
      },
    })

  const {
    fields: recipientFields,
    append: addRecipient,
    remove: removeRecipient,
  } = useFieldArray({
    control,
    name: 'recipients',
  })
  const {
    fields: pairOverrideFields,
    append: addPairOverride,
    remove: removePairOverride,
  } = useFieldArray({
    control,
    name: 'pairOverrides',
  })

  const [confirmingCreate, setConfirmingCreate] = useState(false)
  const [createData, setCreateData] = useState<CreateDiversifierFormType>()

  useEffect(() => {
    const routerAddresses = searchParams?.get('addresses')
    const routerAllocations = searchParams?.get('allocations')
    const routerOutputTokens = searchParams?.get('outputTokens')
    const routerOwner = searchParams?.get('owner')
    const routerOracle = searchParams?.get('oracle')

    if (routerOwner) {
      setValue('owner', routerOwner)
    }
    if (routerOracle) {
      setValue('oracle', routerOracle)
    }

    let counter = 0
    const addressArray = routerAddresses?.split(',') ?? []
    const allocationArray = routerAllocations?.split(',') ?? []
    const outputTokensArray = routerOutputTokens?.split(',') ?? []

    // eslint-disable-next-line no-loops/no-loops
    while (
      counter < addressArray.length ||
      counter < allocationArray.length ||
      counter < outputTokensArray.length
    ) {
      if (counter > 1) {
        addRecipient({
          address: counter < addressArray.length ? addressArray[counter] : '',
          ownership:
            counter < allocationArray.length
              ? parseFloat(allocationArray[counter]) / 10000
              : undefined,
          outputToken:
            counter < outputTokensArray.length
              ? outputTokensArray[counter]
              : '',
        })
      } else {
        if (counter < addressArray.length)
          setValue(`recipients.${counter}.address`, addressArray[counter])
        if (counter < allocationArray.length)
          setValue(
            `recipients.${counter}.ownership`,
            parseFloat(allocationArray[counter]) / 10000,
          )
        if (counter < outputTokensArray.length)
          setValue(
            `recipients.${counter}.outputToken`,
            outputTokensArray[counter],
          )
      }

      counter += 1
    }
  }, [searchParams, addRecipient, setValue])

  const owner = watch('owner')

  const runCreateDiversifier = useCallback(
    (data: CreateDiversifierFormType) => {
      const owner = data.owner === '' ? ADDRESS_ZERO : data.owner
      createDiversifier({
        owner,
        oracle: data.oracle,
        defaultScaledOfferFactor: data.defaultScaledOfferFactor,
        pairOverrides: data.pairOverrides.map((pairOverride) => {
          const [base, quote] = pairOverride.pairId.split('-')
          return {
            base,
            quote,
            scaledOfferFactor: pairOverride.scaledOfferFactor,
          }
        }),
        recipients: data.recipients.map((recipient) => {
          if (recipient.ownership === undefined)
            throw new Error('Ownership required')

          if (recipient.outputToken === PASS_THROUGH_TOKEN_ADDRESS) {
            return {
              address: recipient.address,
              ownership: recipient.ownership,
            }
          }

          return {
            swapperParams: {
              beneficiary: recipient.address,
              tokenToBeneficiary: recipient.outputToken,
            },
            ownership: recipient.ownership,
          }
        }),
        label: data.label,
      })
    },
    [createDiversifier],
  )

  const onSubmit = useCallback(
    (data: CreateDiversifierFormType) => {
      if (data.owner === '' || data.owner === ADDRESS_ZERO) {
        setCreateData(data)
        setConfirmingCreate(true)
      } else runCreateDiversifier(data)
    },
    [runCreateDiversifier],
  )

  const recipients = watch('recipients')
  const totalAllocated = sumBy(recipients, (r) => r.ownership || 0)
  const isValidRecipients =
    recipients.reduce((acc, recipient) => {
      if (!recipient.address || !isAddress(recipient.address)) return false

      if (
        !recipient.outputToken ||
        (recipient.outputToken !== PASS_THROUGH_TOKEN_ADDRESS &&
          !isAddress(recipient.outputToken))
      )
        return false

      return acc
    }, true) && round(totalAllocated, SPLIT_RECIPIENT_MAX_DECIMALS) === 100

  const isValidDiversifier = isValidRecipients

  if (chain && !CHAIN_INFO[chain.id].supportsSwapper)
    return (
      <Message>
        <p className="text-sm">
          Sorry, Diversifier is not supported on this network at this time.
        </p>
      </Message>
    )

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-12 rounded-3xl bg-white p-6 dark:bg-black"
      >
        <DiversifierRecipients
          control={control}
          recipientFields={recipientFields}
          setValue={setValue}
          setError={setError}
          addRecipient={addRecipient}
          removeRecipient={removeRecipient}
          addPairOverride={addPairOverride}
        />
        <div className="space-y-2">
          <div className="space-y-0.5">
            <InputRow
              label="Owner"
              className="rounded-t-xl"
              tooltip="This account has full control & can withdraw any unswappable tokens"
              link="https://splits.org/protocol/docs/templates/diversifier#how-it-works"
              input={
                <OwnerSelector
                  control={control}
                  className="rounded-tr-xl"
                  inputName={'owner'}
                  setValue={setValue}
                  setError={setError}
                />
              }
            />
            <OracleSelector
              control={control}
              inputName={'oracle'}
              setValue={setValue}
              setError={setError}
            />
          </div>
          <Collapsible>
            <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>
            <CollapsibleContent>
              <CustomOverrides
                control={control}
                pairOverrideFields={pairOverrideFields}
                setValue={setValue}
                addPairOverride={addPairOverride}
                removePairOverride={removePairOverride}
              />
            </CollapsibleContent>
          </Collapsible>
        </div>
        <LabelInput
          control={control}
          inputName={'label.name'}
          isGlobalInputName={'label.isGlobal'}
          setGlobalValue={(enabled) => setValue('label.isGlobal', enabled)}
        />
        <div className={'space-y-6'}>
          <TransactionButton
            fullWidth
            chainId={chain!.id}
            isDisabled={!isValidDiversifier}
            onClick={() => handleSubmit(onSubmit)}
            type={'submit'}
            eventName={'clickedCreateDiversifier'}
            eventProperties={{
              location: 'createDiversifier',
              owner,
              numRecipients: recipientFields.length,
              numPairOverrides: pairOverrideFields.length,
            }}
            isLoading={isProcessing}
          >
            Create Diversifier
          </TransactionButton>
          {isValidDiversifier && connectedAddress && (
            <CreateContractDisclaimer contractName={'Diversifier'} />
          )}
        </div>
      </form>
      {confirmingCreate && (
        <ConfirmationModal
          onCancel={() => {
            setCreateData(undefined)
            setConfirmingCreate(false)
          }}
          onConfirm={async () => {
            if (!createData) throw new Error('Must have set create data')
            setConfirmingCreate(false)
            await runCreateDiversifier(createData)
          }}
          text={
            <div>
              If an owner-less Diversifier receives funds not handled by its
              oracle, they will be stuck. We highly recommend setting an owner
              for your Diversifier.
            </div>
          }
          confirmButtonText={'Create Diversifier'}
          location={'Create Diversifier'}
        />
      )}
    </>
  )
}

const DiversifierRecipients = ({
  control,
  recipientFields,
  setValue,
  setError,
  addRecipient,
  removeRecipient,
  addPairOverride,
}: {
  control: Control<CreateDiversifierFormType>
  recipientFields: FieldArrayWithId<
    CreateDiversifierFormType,
    'recipients',
    'id'
  >[]
  setValue: UseFormSetValue<CreateDiversifierFormType>
  setError: UseFormSetError<CreateDiversifierFormType>
  addRecipient: UseFieldArrayAppend<CreateDiversifierFormType, 'recipients'>
  removeRecipient: UseFieldArrayRemove
  addPairOverride: UseFieldArrayAppend<
    CreateDiversifierFormType,
    'pairOverrides'
  >
}): JSX.Element => {
  useEffect(() => {
    if (recipientFields.length < 2)
      addRecipient(DIVERSIFIER_EMPTY_RECIPIENT, { shouldFocus: false })
  }, [addRecipient, recipientFields.length])

  return (
    <div className="space-y-8">
      {recipientFields.map((_recipient, index) => {
        return (
          <Group key={`recipient-${index}`}>
            <GroupHeader
              isRemovable={index !== 0}
              buttonProps={{
                onClick: () => removeRecipient(index),
                eventName: 'clearedDiversifierRecipient',
              }}
            >
              <>Destination {index + 1}</>
            </GroupHeader>
            <RecipientOptions
              control={control}
              recipientIndex={index}
              setValue={setValue}
              setError={setError}
              addPairOverride={addPairOverride}
            />
          </Group>
        )
      })}
      <Button
        fullWidth
        variant={'newAppAction'}
        type="button"
        onClick={() => addRecipient(DIVERSIFIER_EMPTY_RECIPIENT)}
      >
        Add Destination
      </Button>
    </div>
  )
}

const RecipientOptions = ({
  control,
  recipientIndex,
  setValue,
  setError,
  addPairOverride,
}: {
  control: Control<CreateDiversifierFormType>
  recipientIndex: number
  setValue: UseFormSetValue<CreateDiversifierFormType>
  setError: UseFormSetError<CreateDiversifierFormType>
  addPairOverride: UseFieldArrayAppend<
    CreateDiversifierFormType,
    'pairOverrides'
  >
}): JSX.Element => {
  const tokenToBeneficiary = useWatch({
    control,
    name: `recipients.${recipientIndex}.outputToken`,
  })
  const pairOverrides = useWatch({
    control,
    name: 'pairOverrides',
  })

  const existingPairOverrides = useMemo(() => {
    return pairOverrides
      .map((pairOverrideField) => {
        const pairId = pairOverrideField.pairId
        if (pairId === 'default') return ''
        return pairId
      })
      .filter((pairId) => pairId !== '')
  }, [pairOverrides])

  // Check to add new override when token to beneficiary changes
  useEffect(() => {
    if (tokenToBeneficiary) {
      if (tokenToBeneficiary === PASS_THROUGH_TOKEN_ADDRESS) return
      if (!isAddress(tokenToBeneficiary)) return
      const pairId = `${tokenToBeneficiary}-${tokenToBeneficiary}`
      if (existingPairOverrides.includes(pairId)) return
      addPairOverride({
        pairId,
        scaledOfferFactor: DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenToBeneficiary])

  return (
    <>
      <InputRow
        label={'Share of income'}
        tooltip="The amount of total earnings that will be swapped into the output token"
        input={
          <NumberInput
            control={control}
            inputName={`recipients.${recipientIndex}.ownership`}
            placeholder={'0.00%'}
            decimalScale={SPLIT_RECIPIENT_MAX_DECIMALS}
            minVal={MIN_SPLIT_OWNERSHIP}
            maxVal={MAX_SPLIT_OWNERSHIP}
            suffix={'%'}
          />
        }
      />
      <InputRow
        label={'Output token'}
        tooltip="This is what will be sent to the destination address"
        input={
          <DiversifierOutputTokenSelector
            control={control}
            inputName={`recipients.${recipientIndex}.outputToken`}
            setValue={setValue}
            setError={setError}
          />
        }
      />
      <InputRow
        label={'Beneficiary'}
        tooltip="This account will receive the output token"
        className="rounded-b-xl"
        input={
          <AddressInput
            control={control}
            inputName={`recipients.${recipientIndex}.address`}
            placeholder={'Enter address or ENS...'}
            setValue={setValue}
            setError={setError}
          />
        }
      />
    </>
  )
}

const CustomOverrides = ({
  control,
  pairOverrideFields,
  setValue,
  addPairOverride,
  removePairOverride,
}: {
  control: Control<CreateDiversifierFormType>
  pairOverrideFields: FieldArrayWithId<
    CreateDiversifierFormType,
    'pairOverrides',
    'id'
  >[]
  setValue: UseFormSetValue<CreateDiversifierFormType>
  addPairOverride: UseFieldArrayAppend<
    CreateDiversifierFormType,
    'pairOverrides'
  >
  removePairOverride: UseFieldArrayRemove
}): JSX.Element => {
  const {
    control: newOverrideTokenControl,
    reset: resetNewOverrideTokens,
    setValue: newOverrideTokenSetValue,
    setError: newOverrideTokenSetError,
  } = useForm<{
    newOverrideInputToken: string
    newOverrideOutputToken: string
  }>({
    mode: 'onChange',
    defaultValues: {
      newOverrideInputToken: '',
      newOverrideOutputToken: '',
    },
  })
  const newOverrideInputToken = useWatch({
    control: newOverrideTokenControl,
    name: 'newOverrideInputToken',
  })
  const newOverrideOutputToken = useWatch({
    control: newOverrideTokenControl,
    name: 'newOverrideOutputToken',
  })

  const [isAddingPairOverride, setIsAddingPairOverride] = useState(false)

  const existingPairOverrides = useMemo(() => {
    return pairOverrideFields
      .map((pairOverrideField) => {
        const pairId = pairOverrideField.pairId
        if (pairId === 'default') return ''
        return pairId
      })
      .filter((pairId) => pairId !== '')
  }, [pairOverrideFields])

  useEffect(() => {
    if (isAddingPairOverride) {
      const validInputToken =
        newOverrideInputToken && isAddress(newOverrideInputToken)
      const validOutputToken =
        newOverrideOutputToken && isAddress(newOverrideOutputToken)
      if (validInputToken && validOutputToken) {
        // Can't have the same pair twice
        const pairId = `${newOverrideInputToken}-${newOverrideOutputToken}`
        if (existingPairOverrides.includes(pairId)) return
        const isSameToken = newOverrideInputToken === newOverrideOutputToken

        addPairOverride({
          pairId,
          scaledOfferFactor: isSameToken
            ? DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN
            : DEFAULT_SCALED_OFFER_FACTOR,
        })
        resetNewOverrideTokens()
        setIsAddingPairOverride(false)
      }
    }
  }, [
    isAddingPairOverride,
    existingPairOverrides,
    addPairOverride,
    newOverrideInputToken,
    newOverrideOutputToken,
    resetNewOverrideTokens,
  ])

  return (
    <div className="w-full space-y-0.5 pl-3">
      <Message variant="warning" className="rounded-b-none rounded-t-xl">
        <>
          <p className="hidden md:block">
            We <b>strongly encourage</b> using the default settings. Changing
            these token-pair overrides can lead to undesirable outcomes.
          </p>
          <p className="block md:hidden">
            Please use desktop to override specific token-pairs.
          </p>
        </>
      </Message>
      <InputRow
        label="Discount incentive"
        tooltip="This allows swaps to happen automatically"
        input={
          <ScaleFactorSelector
            control={control}
            inputName={'defaultScaledOfferFactor'}
            setValue={setValue}
          />
        }
      />
      <div className="hidden space-y-2 md:block">
        {pairOverrideFields.map((pairOverride, index) => {
          return (
            <InputRow
              key={`pair-override-${index}`}
              label={
                pairOverride.pairId === 'default' ? (
                  <>Default</>
                ) : (
                  <PairName
                    key={`pair-override-${index}`}
                    pairName={pairOverride.pairId}
                  />
                )
              }
              input={
                <div className="flex items-center">
                  <OverrideOptions
                    control={control}
                    setValue={setValue}
                    pairOverridesIndex={index}
                  />
                  <div className={'w-8'}>
                    <Button
                      type="button"
                      size="xs"
                      circle
                      variant="gray"
                      onClick={() => removePairOverride(index)}
                      eventName={'clearedPairOverride'}
                    >
                      <XIcon />
                    </Button>
                  </div>
                </div>
              }
            />
          )
        })}
        {isAddingPairOverride ? (
          <div className="flex items-center space-x-2 text-xs">
            <div className="flex-grow">
              <TokenInput
                control={newOverrideTokenControl}
                inputName={'newOverrideInputToken'}
                setValue={newOverrideTokenSetValue}
                setError={newOverrideTokenSetError}
                hiddenTokens={existingPairOverrides}
                emptyText={'Select input'}
              />
            </div>
            <div>/</div>
            <div className="flex-grow">
              <TokenInput
                control={newOverrideTokenControl}
                inputName={'newOverrideOutputToken'}
                setValue={newOverrideTokenSetValue}
                setError={newOverrideTokenSetError}
                hiddenTokens={existingPairOverrides}
                emptyText={'Select output'}
              />
            </div>
            <Button
              type="button"
              circle
              size="xs"
              variant={'gray'}
              onClick={() => setIsAddingPairOverride(false)}
              eventName={'clearedPairOverride'}
            >
              <XIcon />
            </Button>
          </div>
        ) : (
          <Button
            fullWidth
            type="button"
            variant={'newAppAction'}
            onClick={() => setIsAddingPairOverride(true)}
            className="rounded-t-none"
          >
            Add override
          </Button>
        )}
      </div>
    </div>
  )
}

const OverrideOptions = ({
  control,
  pairOverridesIndex,
  setValue,
}: {
  control: Control<CreateDiversifierFormType>
  pairOverridesIndex: number
  setValue: UseFormSetValue<CreateDiversifierFormType>
}): JSX.Element => {
  return (
    <div className="w-full">
      <ScaleFactorSelector
        control={control}
        inputName={`pairOverrides.${pairOverridesIndex}.scaledOfferFactor`}
        setValue={setValue}
      />
    </div>
  )
}
