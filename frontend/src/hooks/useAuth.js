import { useUser, useAuth as useClerkAuth } from '@clerk/clerk-react'
import { useEffect } from 'react'
import { useMutation } from 'react-query'
import { authApi } from '../services/api'

export function useAuthSync() {
  const { user, isSignedIn } = useUser()
  const { getToken } = useClerkAuth()
  
  const syncMutation = useMutation({
    mutationFn: () => authApi.syncUser({
      email: user?.primaryEmailAddress?.emailAddress,
    }),
  })
  
  useEffect(() => {
    if (isSignedIn && user) {
      syncMutation.mutate()
    }
  }, [isSignedIn, user])
  
  return { isSyncing: syncMutation.isLoading }
}

export function useAuth() {
  const { user, isSignedIn, isLoaded } = useUser()
  const { getToken } = useClerkAuth()
  
  return {
    user,
    isSignedIn,
    isLoaded,
    getToken,
    email: user?.primaryEmailAddress?.emailAddress,
  }
}
