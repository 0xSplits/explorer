'use client'

import React, { useCallback, useState } from 'react'

import { useForm, FieldValues } from 'react-hook-form'

import CodeBlock from '~/app/component-library/CodeBlock'
import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'
import Group from '~/components/Group'
import SplitsAvatar from '~/components/SplitsAvatar'
import AddressInput from '~/components/inputs/AddressInput'
import AddressSelectInput from '~/components/inputs/AddressSelectInput'
import Input from '~/components/inputs/Input'
import InputRow from '~/components/inputs/InputRow'
import NumberInput from '~/components/inputs/NumberInput'
import SelectInput from '~/components/inputs/SelectInput'
import TextInput from '~/components/inputs/TextInput'

const ComponentDocumentation = () => {
  const { control, handleSubmit, setValue, setError } = useForm<FieldValues>({
    mode: 'onChange',
    defaultValues: {
      someValue: 'some value',
    },
  })
  const [selectedValue, setSelectedValue] = useState<string>('')
  const [selectedColor, setSelectedColor] = useState<string>('')
  const onSubmit = useCallback(() => {}, [])

  return (
    <ComponentPageLayout
      title="Inputs"
      subtitle="Retrieve text and other data input from a user."
    >
      <>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
          <ComponentSection>
            <>
              <h2 className="font-bold">TextInput</h2>

              <TextInput
                control={control}
                inputName="name"
                placeholder="Enter a name"
              />
              <CodeBlock>{`<TextInput
  control={control}
  inputName="name"
  placeholder="Enter a name"
/>`}</CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">TextInput (isLoading)</h2>

              <TextInput
                control={control}
                inputName="name"
                placeholder="Enter a name"
                isLoading
              />
              <CodeBlock>{`<TextInput
  control={control}
  inputName="name"
  placeholder="Enter a name"
/>`}</CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">TextInput (with message)</h2>

              <TextInput
                control={control}
                inputName="someValue"
                placeholder="Enter a name"
                displayMessage="Valid Value"
              />
              <CodeBlock>{`<TextInput
  control={control}
  inputName="name"
  placeholder="Enter a name"
  displayMessage="Valid Value"
/>`}</CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">NumberInput</h2>
              <NumberInput
                control={control}
                inputName="number"
                placeholder="Enter a number"
                unit="ETH"
                decimalScale={18}
                token={'0x0000000000000000000000000000000000000000'}
                chainId={1}
                minVal={0}
                maxVal={10}
                onClearInput={() => {
                  setValue('number', '')
                }}
              />

              <CodeBlock defaultOpen={false}>
                {`<NumberInput
  control={control}
  inputName="number"
  placeholder="Enter a number"
  unit="ETH"
  decimalScale={18}
  token={'0x0000000000000000000000000000000000000000'}
  chainId={1}
  minVal={0}
  maxVal={10}
  onClearInput={() => {
    setValue('number', '')
  }}
/>`}
              </CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">AddressInput</h2>
              <AddressInput
                control={control}
                inputName="address"
                placeholder="Enter your address"
                setValue={setValue}
                setError={setError}
                onClearInput={() => {
                  setValue('address', '')
                }}
              />
              <CodeBlock defaultOpen={false}>
                {`<AddressInput
  control={control}
  inputName="address"
  placeholder="Enter your address"
  setValue={setValue}
  setError={setError}
  onClearInput={() => {
    setValue('address', '')
  }}
/>`}
              </CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">SelectInput</h2>
              <Group>
                <SelectInput
                  selectedOption={selectedValue}
                  options={[
                    {
                      value: 'Option 1',
                      display: () => <div>Option 1</div>,
                    },
                    {
                      value: 'Option 2',
                      display: () => <div>Option 2</div>,
                    },
                  ]}
                  emptyText="Choose an Option"
                  selectValue={(value) => {
                    setSelectedValue(value)
                  }}
                />
              </Group>
              <CodeBlock defaultOpen={false}>
                {`<Group>
  <SelectInput
    selectedOption={selectedValue}
    options={[
      {
        value: 'Option 1',
        display: () => <div>Option 1</div>,
      },
      {
        value: 'Option 2',
        display: () => <div>Option 2</div>,
      },
    ]}
    emptyText="Choose an Option"
    selectValue={(value) => {
      setSelectedValue(value)
    }}
  />
</Group>`}
              </CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">AddressSelectInput</h2>
              <div className="text-gray-500">
                AddressSelectInput is a SelectInput that turns into an
                AddressInput.
              </div>
              <Group>
                <AddressSelectInput
                  control={control}
                  inputName="address-select"
                  emptyText="Choose an address"
                  setValue={setValue}
                  setError={setError}
                  options={[
                    {
                      value: '0x0000000000000000000000000000000000000000',
                      display: () => (
                        <div className="flex w-full items-center gap-2">
                          <SplitsAvatar
                            address="0x0000000000000000000000000000000000000000"
                            size={18}
                            className={'flex-shrink-0'}
                          />
                          Zero Address
                        </div>
                      ),
                    },
                  ]}
                />
              </Group>
              <CodeBlock>
                {`<Group>
  <AddressSelectInput
    control={control}
    inputName="address-select"
    emptyText="Choose an address"
    setValue={setValue}
    setError={setError}
    options={[
      {
        value: '0x0000000000000000000000000000000000000000',
        display: () => (
          <div className="flex w-full items-center gap-2">
            <SplitsAvatar
              address="0x0000000000000000000000000000000000000000"
              size={18}
              className={'flex-shrink-0'}
            />
            Zero Address
          </div>
        ),
      },
    ]}
  />
</Group>`}
              </CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">InputRow</h2>
              <div className="text-gray-500">
                InputRow wraps our Inputs with left-aligned labels, retaining
                the styling.
              </div>

              <div>
                <Group label="Your Information">
                  <InputRow
                    label="Name"
                    input={
                      <TextInput
                        control={control}
                        inputName="firstName"
                        placeholder="Enter a name"
                      />
                    }
                  />
                  <InputRow
                    label="Favorite Color"
                    input={
                      <SelectInput
                        selectedOption={selectedColor}
                        selectValue={(value): void => {
                          setSelectedColor(value)
                        }}
                        emptyText="Choose a Color"
                        options={[
                          { value: 'Red', display: () => <div>Red</div> },
                          { value: 'Blue', display: () => <div>Blue</div> },
                          { value: 'Green', display: () => <div>Green</div> },
                        ]}
                      ></SelectInput>
                    }
                  />
                </Group>
              </div>
              <CodeBlock>
                {`<Group label="Your Information">
  <InputRow
    label="Name"
    input={
      <TextInput
        control={control}
        inputName="firstName"
        placeholder="Enter a name"
      />
    }
  />
  <InputRow
    label="Favorite Color"
    input={
      <SelectInput
       {...}
      />
    }
  />
</Group>`}
              </CodeBlock>
            </>
          </ComponentSection>
          <ComponentSection>
            <>
              <h2 className="font-bold">Base Input</h2>
              <div className="text-gray-500">
                The base input is a low-level controlled input, meaning the
                value is explicitly always set. This is because all of our
                inputs use react-hook-form for the logic of processing inputs
                and setting values. This component should likely only be
                imported into other, higher-level inputs
              </div>
              <Input value="hello" />
              <CodeBlock defaultOpen>{`<Input value="hello"/>`}</CodeBlock>
            </>
          </ComponentSection>
        </form>
      </>
    </ComponentPageLayout>
  )
}

export default ComponentDocumentation
