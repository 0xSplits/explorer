'use client'

import React from 'react'

import { BuildingLibraryIcon } from '@heroicons/react/24/outline'
import { TagIcon, ShapesIcon, UserSearchIcon } from 'lucide-react'

import Card from '~/components/Card'
import Group from '~/components/Group'
import Link from '~/components/Link'
import PageHeader from '~/components/PageHeader'
import OneColumnLayout from '~/components/page-layouts/OneColumnLayout'
import Button from '~/components/ui/button'
import { useAppSelector } from '~/hooks/redux'
import { selectAuthUser } from '~/store/authSlice'

const AdminHome = (): JSX.Element => {
  const authUser = useAppSelector(selectAuthUser)

  if (!authUser || !authUser.isSplitsAdmin) {
    return (
      <div className="text-center dark:text-white">
        Invalid access to view this page
      </div>
    )
  }

  return (
    <OneColumnLayout>
      <>
        <Card>
          <div className="flex flex-col space-y-4">
            <PageHeader subtitle="View submitted global names, look up users and organizations">
              Admin Dashboard
            </PageHeader>
            <Group>
              <Link path="/admin/labels">
                <Button
                  asChild
                  fullWidth
                  variant={'secondary'}
                  size="lg"
                  alignLeft
                  prefix={<TagIcon />}
                >
                  <div className="p-4">Global labels</div>
                </Button>
              </Link>
              <Link path="/admin/users">
                <Button
                  asChild
                  fullWidth
                  variant={'secondary'}
                  size="lg"
                  alignLeft
                  prefix={<UserSearchIcon />}
                >
                  <div className="p-4">User Lookup</div>
                </Button>
              </Link>
              <Link path="/admin/teams">
                <Button
                  asChild
                  fullWidth
                  variant={'secondary'}
                  size="lg"
                  alignLeft
                  prefix={<BuildingLibraryIcon />}
                >
                  <div className="p-4">Teams Lookup</div>
                </Button>
              </Link>
              <Link path="/component-library">
                <Button
                  asChild
                  fullWidth
                  variant={'secondary'}
                  size="lg"
                  alignLeft
                  prefix={<ShapesIcon />}
                >
                  <div className="p-4">Component library</div>
                </Button>
              </Link>
            </Group>
          </div>
        </Card>
      </>
    </OneColumnLayout>
  )
}

export default AdminHome
