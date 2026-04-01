import { useEffect, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { useUser } from '../App'

const DEV_BYPASS_AUTH = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'

// Hook para sincronizar usuário com backend
export function useAuthSync() {
  const { user, isLoaded } = useUser()
  const queryClient = useQueryClient()
  
  const syncMutation = useMutation({
    mutationFn: async (userData) => {
      const response = await api.post('/auth/sync', {
        clerk_id: userData.id,
        email: userData.primaryEmailAddress?.emailAddress,
        name: userData.fullName,
      })
      return response.data
    },
    onSuccess: (data) => {
      // Atualiza o cache do usuário
      queryClient.setQueryData(['currentUser'], data)
    },
    onError: (error) => {
      console.error('Erro ao sincronizar usuário:', error)
    }
  })
  
  useEffect(() => {
    if (isLoaded && user) {
      syncMutation.mutate(user)
    }
  }, [isLoaded, user])
  
  return {
    isSyncing: syncMutation.isPending,
    error: syncMutation.error,
  }
}

// Hook para obter token de autenticação
export function useAuthToken() {
  const getToken = useCallback(async () => {
    if (DEV_BYPASS_AUTH) {
      return 'dev_token_' + Date.now()
    }
    
    // Em modo normal, pega do Clerk via window
    if (window.Clerk?.session) {
      return await window.Clerk.session.getToken()
    }
    
    return null
  }, [])
  
  return { getToken }
}

// Hook para verificar se usuário está autenticado
export function useIsAuthenticated() {
  const { user, isLoaded } = useUser()
  return {
    isAuthenticated: !!user,
    isLoaded,
    user,
  }
}

// Re-export useUser from App for convenience
export { useUser }
