import { useState } from 'react'

// Componente para bypass de auth em desenvolvimento
// Remove quando for para produção
export function DevBypassAuth({ children }) {
  const [isBypassing, setIsBypassing] = useState(false)
  
  // Verifica se está em modo dev bypass
  const bypassMode = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'
  
  if (!bypassMode) {
    return children
  }
  
  // Mock do usuário para desenvolvimento
  const mockUser = {
    id: 'dev_user_123',
    fullName: 'Dev User',
    primaryEmailAddress: { emailAddress: 'dev@example.com' },
    imageUrl: null,
  }
  
  // Mock do contexto do Clerk
  window.Clerk = {
    session: {
      getToken: async () => 'dev_token_' + Date.now(),
    },
    user: mockUser,
  }
  
  // Renderiza children com mock
  return (
    <div>
      <div className="fixed top-0 left-0 right-0 bg-yellow-500/90 text-black text-center py-1 text-xs font-medium z-50">
        ⚠️ MODO DESENVOLVIMENTO SEM AUTH - Não use em produção
      </div>
      <div className="pt-6">
        {children}
      </div>
    </div>
  )
}

export default DevBypassAuth
