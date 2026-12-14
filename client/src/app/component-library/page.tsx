'use client'

import React from 'react'

import ComponentPageLayout from '~/app/component-library/ComponentPageLayout'
import ComponentSection from '~/app/component-library/ComponentSection'

const ComponentLibrary = () => {
  return (
    <ComponentPageLayout
      title="Component Library"
      subtitle="Splits design system for building consistent web experiences."
    >
      <>
        <ComponentSection title="Content">
          <>
            <h4 className="font-medium">Guilding principles</h4>
            <ul className="space-y-3 px-3">
              <li>
                Aim for clarity: it&apos;s okay to assume some basic knowledge
                of blockchains, but do not assume users are experts; aim for a
                seventh-grade or below reading level.
              </li>
              <li>
                Maintain consistency: refer to the same actions, items,
                sections, etc the same way across the product.
              </li>
            </ul>
            <h4 className="font-medium">Language and tone</h4>
            <ul className="space-y-3 px-3">
              <li>Write in plain english, don&apos;t sound like a robot.</li>
              <li>Be brief, do not use adjectives or adverbs.</li>
              <li>Use an active voice.</li>
              <li>Avoid gendered language.</li>
              <li>Be careful when introducing humor.</li>
            </ul>
            <h4 className="font-medium">Rules</h4>
            <ul className="space-y-3 px-3">
              <li>
                Use sentence case for forms, labels, and fields. When in doubt,
                don&apos;t capitalize.
              </li>
              <li>
                Contracts are proper nouns, always capitalize their names.
              </li>
              <li>
                Address the user as &quot;you&quot; and items owned by the user
                as &quot;your&quot; or &quot;yours&quot;.
              </li>
              <li>
                Action labels/buttons should start with an imperative verb, and
                can include just an adjective and a noun (e.g., &qout;Create
                contract&quot;)
              </li>
              <li>Mever say &quot;here&quot; or &quot;click here&quot;.</li>
              <li>
                Headings, labels, and buttons should not use punctuation. Do not
                use exclamation points, most things aren&apos; that exciting.
              </li>
              <li>
                When referring to unclickable page names and sections, write
                them as they appear in the interface in quotation marks. When
                referring to button or link text that a user should click, use
                bold text without quotation marks.
              </li>
            </ul>
            <h4 className="font-medium">Error messages</h4>
            <ul className="space-y-3 px-3">
              <li>Be friendly and helpful, do not blame the user.</li>
              <li>Be specific.</li>
              <li>Do not apologize, that won&apos;t fix the situation.</li>
              <li>
                Use the same terms used by the UI element that triggered the
                action.
              </li>
            </ul>
          </>
        </ComponentSection>
        <ComponentSection title="Color">
          <>
            <h4 className="font-medium">Backgrounds</h4>
            <h4 className="font-medium">Text colors</h4>
            <h4 className="font-medium">Primary colors</h4>
            <h4 className="font-medium">Color scales</h4>
          </>
        </ComponentSection>
        <ComponentSection title="Typography">
          <>
            <h4 className="font-medium">Font</h4>
            <h4 className="font-medium">Variations</h4>
            <h4 className="font-medium">Headers</h4>
          </>
        </ComponentSection>
        <ComponentSection title="Icons">
          <p>
            We use{' '}
            <a
              href="https://lucide.dev/"
              target="blank"
              className="text-primary-500 hover:underline"
            >
              Lucide
            </a>{' '}
            icons.
          </p>
        </ComponentSection>
        <ComponentSection title="Breakpoints">
          <></>
        </ComponentSection>
      </>
    </ComponentPageLayout>
  )
}
export default ComponentLibrary
