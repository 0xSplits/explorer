import { useState } from 'react'

import {
  useQuery,
  UseQueryOptions,
  UseQueryResult,
} from '@tanstack/react-query'
import { isAxiosError } from 'axios'

const MAX_RETRIES = 2

export type UseQueryWrapperOptions = Pick<
  UseQueryOptions,
  'queryKey' | 'queryFn' | 'refetchInterval' | 'enabled' | 'initialData'
>

export function useQueryWrapper<T>(options: UseQueryWrapperOptions) {
  const { queryKey, queryFn, refetchInterval, enabled, initialData } = options
  const [disabledOverride, setDisabledOverride] = useState(false)

  return useQuery({
    queryKey,
    queryFn,
    refetchInterval,
    enabled: enabled && !disabledOverride,
    retryOnMount: false,
    retry: (failureCount, error) => {
      if (isAxiosError(error)) {
        const statusCode = error?.response?.status
        if (statusCode && statusCode >= 400 && statusCode < 500) {
          // Never retry a 4xx error
          setDisabledOverride(true)
          return false
        }
      }

      return failureCount <= MAX_RETRIES
    },
    initialData,
  }) as UseQueryResult<T>
}
