import React, { useEffect, useState } from 'react'

import { useParams } from 'next/navigation'

import Card from '~/components/Card'
import Link from '~/components/Link'
import { cn } from '~/utils/tailwind-utils'

export const SettingsSection = ({
  id,
  title,
  description,
  children,
  disabled,
}: {
  id: string
  title: string
  description?: string | JSX.Element
  children: React.ReactNode | React.ReactNode[]
  className?: string
  disabled?: boolean
}) => {
  return (
    <section
      id={id}
      className={cn('py-4', {
        'pointer-events-none opacity-50': disabled,
      })}
    >
      <Card>
        <>
          <div className="text-lg font-medium">{title}</div>
          {description && <p className="text-sm">{description}</p>}
          {children}
        </>
      </Card>
    </section>
  )
}

type NavItem = {
  id: string
  title: string
}

export const AccountSettingsNavbar = ({
  sections,
}: {
  sections: {
    icon?: JSX.Element
    title?: string
    pathPrefix?: string
    items: NavItem[]
  }[]
}) => {
  const params = useParams()
  const [hashSection, setHashSection] = useState('')

  useEffect(() => {
    if (window.location.hash) {
      setHashSection(window.location.hash.replace('#', ''))
    }
  }, [params])

  return (
    <div className="sticky top-0 hidden h-full w-48 flex-shrink-0 space-y-8 pt-4 lg:block">
      {sections.map((section, index) => (
        <div className="flex flex-col space-y-1" key={index}>
          {(section.icon || section.title) && (
            <div className="-ml-7 flex items-center space-x-2 px-3.5 pb-1 text-gray-500">
              {section.icon}
              {section.title && <div className="text-sm">{section.title}</div>}
            </div>
          )}
          {section.items.map((item, index) => (
            <Link
              path={`${section.pathPrefix ?? '/settings'}#${item.id}`}
              key={index}
              className={cn(
                'rounded-lg px-3 py-2 text-sm transition hover:bg-black/5 dark:hover:bg-white/5',
                {
                  'bg-black/5 dark:bg-white/5': hashSection === item.id,
                },
              )}
            >
              {item.title}
            </Link>
          ))}
        </div>
      ))}
    </div>
  )
}
