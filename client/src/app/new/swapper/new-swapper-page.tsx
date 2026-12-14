'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { InformationCircleIcon } from '@heroicons/react/20/solid'
import { XIcon } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import {
  useForm,
  useFieldArray,
  useWatch,
  Control,
  UseFormSetValue,
  FieldArrayWithId,
  UseFieldArrayRemove,
  UseFieldArrayAppend,
} from 'react-hook-form'
import { isAddress } from 'viem'

import ConfirmationModal from '~/components/ConfirmationModal'
import CreateContractDisclaimer from '~/components/CreateContractDisclaimer'
import Group, { GroupButton } from '~/components/Group'
import Link from '~/components/Link'
import SplitsLink from '~/components/Link'
import Message from '~/components/Message'
import NewContractHeader from '~/components/NewContractHeader'
import {
  OracleSelector,
  PairName,
  ScaleFactorSelector,
} from '~/components/SwapperDisplay'
import TransactionButton from '~/components/auth/TransactionButton'
import AddressInput from '~/components/inputs/AddressInput'
import InputRow from '~/components/inputs/InputRow'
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
import { useAppSelector } from '~/hooks/redux'
import { useCreateSwapper, useLookupOracle } from '~/hooks/useSwapperActions'
import { useMultiTokenMetadata, useTokenMetadata } from '~/hooks/useTokens'
import { useGlobalToggle } from '~/hooks/utils'
import {
  selectWeb3Chain,
  selectWeb3ConnectedAddress,
} from '~/store/splitsSlice'
import { ILabel } from '~/types'
import { getExplorerAddressLink } from '~/utils/addresses'
import {
  DEFAULT_SCALED_OFFER_FACTOR,
  DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN,
  getSupportedOracleInputTokens,
} from '~/utils/swapper'

type CreateSwapperFormType = {
  tokenToBeneficiary: string
  beneficiary: string
  owner: string
  oracle: string
  defaultScaledOfferFactor: number
  pairOverrides: {
    pairId: string
    scaledOfferFactor: number
  }[]
  label: ILabel
}

const FORM_DEFAULT_VALUES = {
  tokenToBeneficiary: '',
  beneficiary: '',
  owner: '',
  oracle: '',
  defaultScaledOfferFactor: DEFAULT_SCALED_OFFER_FACTOR,
  pairOverrides: [],
}

export default function NewSwapper(): JSX.Element {
  return (
    <OneColumnLayout narrow>
      <div className="space-y-12">
        <NewContractHeader
          type="Swapper"
          description={
            <div className="max-w-prose text-sm">
              Swapper is a payable smart contract that swaps all tokens received
              into the output token before forwarding to the beneficiary.{' '}
              <SplitsLink
                path={'https://splits.org/protocol/docs/core/swapper'}
                underline
                newTab
              >
                Learn more
              </SplitsLink>
            </div>
          }
        />
        <CreateSwapperForm />
      </div>
    </OneColumnLayout>
  )
}

const CreateSwapperForm = (): JSX.Element => {
  const searchParams = useSearchParams()
  const connectedAddress = useAppSelector(selectWeb3ConnectedAddress)
  const chain = useAppSelector(selectWeb3Chain)
  const { createSwapper, isProcessing } = useCreateSwapper()
  const { globalToggle } = useGlobalToggle()
  const {
    control,
    watch,
    handleSubmit,
    setError,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<CreateSwapperFormType>({
    mode: 'onChange',
    defaultValues: {
      ...FORM_DEFAULT_VALUES,
      owner: connectedAddress ? connectedAddress : '',
      oracle: chain ? getSplitsUniV3OracleAddress(chain.id) : '',
      beneficiary: connectedAddress ? connectedAddress : '',
      label: {
        name: '',
        isGlobal: globalToggle,
      },
    },
  })

  const [confirmingCreate, setConfirmingCreate] = useState(false)
  const [createData, setCreateData] = useState<CreateSwapperFormType>()

  useEffect(() => {
    const routerTokenToBeneficiary = searchParams?.get('tokenToBeneficiary')
    const routerBeneficiary = searchParams?.get('beneficiary')
    const routerOwner = searchParams?.get('owner')
    const routerOracle = searchParams?.get('oracle')

    if (routerTokenToBeneficiary) {
      setValue('tokenToBeneficiary', routerTokenToBeneficiary)
    }
    if (routerBeneficiary) {
      setValue('beneficiary', routerBeneficiary)
    }
    if (routerOwner) {
      setValue('owner', routerOwner)
    }
    if (routerOracle) {
      setValue('oracle', routerOracle)
    }
  }, [searchParams, setValue])

  const tokenToBeneficiary = watch('tokenToBeneficiary')
  const beneficiary = watch('beneficiary')
  const owner = watch('owner')
  const oracle = watch('oracle')

  const {
    fields: pairOverrideFields,
    append: addPairOverride,
    remove: removePairOverride,
    replace: replacePairOverrides,
  } = useFieldArray({
    name: 'pairOverrides',
    control,
  })

  const isValidBeneficiary = isAddress(beneficiary)
  const isValidOracle = isAddress(oracle)
  const tokenToBeneficiaryMetadata = useTokenMetadata(tokenToBeneficiary)
  const isValidTokenToBeneficiary = tokenToBeneficiaryMetadata?.validToken
  const tokenError = errors?.tokenToBeneficiary
  useEffect(() => {
    if (tokenError && isValidTokenToBeneficiary) {
      trigger('tokenToBeneficiary')
    }
  }, [isValidTokenToBeneficiary, tokenToBeneficiary, tokenError, trigger])

  useEffect(() => {
    if (tokenToBeneficiary) {
      replacePairOverrides([
        {
          pairId: `${tokenToBeneficiary}-${tokenToBeneficiary}`,
          scaledOfferFactor: DEFAULT_SCALED_OFFER_FACTOR_SAME_TOKEN,
        },
      ])
    }
  }, [tokenToBeneficiary, replacePairOverrides])

  const runCreateSwapper = useCallback(
    (data: CreateSwapperFormType) => {
      const owner = data.owner === '' ? ADDRESS_ZERO : data.owner
      createSwapper(
        data.tokenToBeneficiary,
        data.beneficiary,
        owner,
        data.oracle,
        data.defaultScaledOfferFactor,
        data.pairOverrides.map((pairOverride) => {
          const [base, quote] = pairOverride.pairId.split('-')
          return {
            base,
            quote,
            scaledOfferFactor: pairOverride.scaledOfferFactor,
          }
        }),
        data.label,
      )
    },
    [createSwapper],
  )

  const onSubmit = useCallback(
    (data: CreateSwapperFormType) => {
      if (data.owner === '' || data.owner === ADDRESS_ZERO) {
        setCreateData(data)
        setConfirmingCreate(true)
      } else runCreateSwapper(data)
    },
    [runCreateSwapper],
  )

  const isValidSwapper =
    isValidTokenToBeneficiary && isValidBeneficiary && isValidOracle

  if (chain && !CHAIN_INFO[chain.id].supportsSwapper)
    return (
      <Message variant="warning">
        <p className="text-sm">
          Sorry, Swapper is not supported on this network at this time.
        </p>
      </Message>
    )

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-12 rounded-3xl bg-white p-6 dark:bg-black"
      >
        <div className="space-y-2">
          <Group>
            <InputRow
              label="Output token"
              tooltip="Funds received will be swapped into this token"
              input={
                <TokenInput
                  control={control}
                  inputName={'tokenToBeneficiary'}
                  setValue={setValue}
                  setError={setError}
                />
              }
            />
            <InputRow
              label="Beneficiary"
              tooltip="Swapped tokens will be sent to this address"
              input={
                <AddressInput
                  control={control}
                  inputName={'beneficiary'}
                  setValue={setValue}
                  setError={setError}
                  placeholder={'Enter address'}
                />
              }
            />
            <InputRow
              label="Owner"
              tooltip="This account has full control & can withdraw any unswappable tokens"
              link="https://splits.org/protocol/docs/core/swapper#how-it-works"
              input={
                <OwnerSelector
                  control={control}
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
          </Group>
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
        <SupportedTokens control={control} isValidSwapper={isValidSwapper} />
        <div className={'space-y-6'}>
          <TransactionButton
            fullWidth
            chainId={chain!.id}
            isDisabled={!isValidSwapper}
            onClick={() => handleSubmit(onSubmit)}
            type={'submit'}
            eventName={'clickedCreateSwapper'}
            eventProperties={{
              location: 'createSwapper',
              tokenToBeneficiary,
              beneficiary,
              owner,
              numPairOverrides: pairOverrideFields.length,
            }}
            isLoading={isProcessing}
          >
            Create Swapper
          </TransactionButton>
          {isValidSwapper && connectedAddress && (
            <CreateContractDisclaimer contractName={'Swapper'} />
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
            await runCreateSwapper(createData)
          }}
          text={
            <div>
              If an owner-less Swapper receives funds not handled by its oracle,
              they will be stuck. We highly recommend setting an owner for your
              Swapper.
            </div>
          }
          confirmButtonText={'Create Swapper'}
          location={'Create Swapper'}
        />
      )}
    </>
  )
}

const SupportedTokens = ({
  control,
  isValidSwapper,
}: {
  control: Control<CreateSwapperFormType>
  isValidSwapper?: boolean
}): JSX.Element => {
  const chain = useAppSelector(selectWeb3Chain)
  const tokenToBeneficiary = useWatch({
    control,
    name: 'tokenToBeneficiary',
  })

  // add extra state to delay oracle lookup before gql init
  // TODO: how to properly handle that?
  const oracleAddress = useWatch({
    control,
    name: 'oracle',
  })
  const [lookupAddress, setLookupAddress] = useState<string>('')
  useEffect(() => {
    setLookupAddress(oracleAddress)
  }, [oracleAddress])

  const { oracle, isLoading } = useLookupOracle(lookupAddress, chain?.id)

  const supportedInputTokens =
    oracle && chain
      ? getSupportedOracleInputTokens(oracle, tokenToBeneficiary, chain.id)
      : []
  const tokensData = useMultiTokenMetadata(supportedInputTokens, chain?.id)
  const tokenToBeneficiaryMetadata = useTokenMetadata(tokenToBeneficiary)

  const oracleExplorerLink =
    isValidSwapper && chain
      ? (getExplorerAddressLink(oracleAddress, chain) ?? '')
      : ''

  if (!isValidSwapper || isLoading) return <></>

  if (!oracle || oracle.type === 'unknown')
    return (
      <Message variant="info">
        <p>
          We do not recognize this oracle, proceed with caution.{' '}
          <Link path={oracleExplorerLink} newTab className="underline">
            View Oracle
          </Link>
        </p>
      </Message>
    )

  if (supportedInputTokens.length === 0)
    return (
      <Message variant="info">
        <div className="space-y-2">
          <div className="flex items-center justify-center space-x-2 text-sm">
            Sorry, this output token has no liquidity pools with this oracle.
          </div>
          <div className="flex items-center justify-center text-sm">
            The Swapper owner can still initiate trades as long as a valid
            Uniswap pool exists for the input and output tokens.
          </div>
        </div>
      </Message>
    )

  return (
    <Message variant="info">
      <div className="font-medium">
        {tokensData.map((tokenData, index) => (
          <span key={`token-data-${index}`}>
            <span>{tokenData?.symbol}</span>
            <span>
              {index === tokensData.length - 2
                ? ' and '
                : index === tokensData.length - 1
                  ? ' '
                  : ', '}
            </span>
          </span>
        ))}
        <span>will be swapped to {tokenToBeneficiaryMetadata?.symbol}</span>
      </div>
    </Message>
  )
}

const CustomOverrides = ({
  control,
  pairOverrideFields,
  setValue,
  addPairOverride,
  removePairOverride,
}: {
  control: Control<CreateSwapperFormType>
  pairOverrideFields: FieldArrayWithId<
    CreateSwapperFormType,
    'pairOverrides',
    'id'
  >[]
  setValue: UseFormSetValue<CreateSwapperFormType>
  addPairOverride: UseFieldArrayAppend<CreateSwapperFormType, 'pairOverrides'>
  removePairOverride: UseFieldArrayRemove
}): JSX.Element => {
  const {
    control: newOverrideTokenControl,
    setValue: newOverrideTokenSetValue,
    setError: newOverrideTokenSetError,
  } = useForm<{
    newOverrideToken: string
  }>({
    mode: 'onChange',
    defaultValues: {
      newOverrideToken: '',
    },
  })
  const newOverrideToken = useWatch({
    control: newOverrideTokenControl,
    name: 'newOverrideToken',
  })

  const [isAddingPairOverride, setIsAddingPairOverride] = useState(false)
  const tokenToBeneficiary = useWatch({
    control,
    name: 'tokenToBeneficiary',
  })

  const existingPairOverrides = useMemo(() => {
    return pairOverrideFields
      .map((pairOverrideField) => {
        const pairId = pairOverrideField.pairId
        if (pairId === 'default') return ''
        return pairId.split('-')[0]
      })
      .filter((token) => token !== '')
  }, [pairOverrideFields])

  useEffect(() => {
    if (isAddingPairOverride) {
      if (newOverrideToken && isAddress(newOverrideToken)) {
        // Can't have the same pair twice
        if (existingPairOverrides.includes(newOverrideToken)) return

        const pairId = `${newOverrideToken}-${tokenToBeneficiary}`
        addPairOverride({
          pairId,
          scaledOfferFactor: DEFAULT_SCALED_OFFER_FACTOR,
        })
        newOverrideTokenSetValue('newOverrideToken', '')
        setIsAddingPairOverride(false)
      }
    }
  }, [
    isAddingPairOverride,
    newOverrideToken,
    existingPairOverrides,
    tokenToBeneficiary,
    addPairOverride,
    newOverrideTokenSetValue,
  ])

  return (
    <div className="w-full pl-3">
      <Group>
        <Message
          variant="warning"
          className="rounded-b-none rounded-t-xl"
          icon={<InformationCircleIcon className="w-4" />}
        >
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
        <div className="hidden space-y-0.5 md:block">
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
                  <div className="mr-3 flex items-center">
                    <OverrideOptions
                      control={control}
                      setValue={setValue}
                      pairOverridesIndex={index}
                    />
                    <Button
                      type="button"
                      circle
                      size="xs"
                      variant="gray"
                      onClick={() => removePairOverride(index)}
                      eventName={'clearedPairOverride'}
                    >
                      <XIcon />
                    </Button>
                  </div>
                }
              />
            )
          })}

          {isAddingPairOverride ? (
            <InputRow
              label="Token to override"
              input={
                <div className="mr-3 flex items-center">
                  <div className="flex-grow">
                    <TokenInput
                      control={newOverrideTokenControl}
                      inputName={'newOverrideToken'}
                      setValue={newOverrideTokenSetValue}
                      setError={newOverrideTokenSetError}
                      hiddenTokens={existingPairOverrides}
                    />
                  </div>
                  <Button
                    type="button"
                    circle
                    size="xs"
                    variant="gray"
                    onClick={() => setIsAddingPairOverride(false)}
                    eventName={'clearedPairOverride'}
                  >
                    <XIcon />
                  </Button>
                </div>
              }
            />
          ) : (
            <GroupButton
              isDisabled={!tokenToBeneficiary}
              onClick={() => setIsAddingPairOverride(true)}
            >
              Add override
            </GroupButton>
          )}
        </div>
      </Group>
    </div>
  )
}

const OverrideOptions = ({
  control,
  pairOverridesIndex,
  setValue,
}: {
  control: Control<CreateSwapperFormType>
  pairOverridesIndex: number
  setValue: UseFormSetValue<CreateSwapperFormType>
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
