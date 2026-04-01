import { useState } from 'react'
import { LogOut, User, ChevronUp } from 'lucide-react'
import { useClerk } from '@clerk/clerk-react'
import { useUser } from '../hooks/useAuth'

const DEV_BYPASS_AUTH = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'

function UserMenu() {
  const { user } = useUser()
  const { signOut } = useClerk()
  const [isOpen, setIsOpen] = useState(false)
  
  const handleSignOut = async () => {
    if (DEV_BYPASS_AUTH) {
      // Em modo bypass, apenas recarrega a página
      window.location.reload()
      return
    }
    
    // Em modo normal, usa o signOut do Clerk
    try {
      await signOut()
      // O Clerk vai redirecionar automaticamente ou podemos forçar
      window.location.href = '/login'
    } catch (error) {
      console.error('Erro ao fazer logout:', error)
    }
  }
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2 
                   hover:bg-background-tertiary rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          {user?.imageUrl ? (
            <img 
              src={user.imageUrl} 
              alt={user.fullName || 'User'}
              className="w-8 h-8 rounded-full bg-background-tertiary"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary-muted flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
          )}
          <div className="min-w-0 text-left">
            <p className="text-sm font-medium text-foreground truncate">
              {user?.fullName || user?.primaryEmailAddress?.emailAddress}
            </p>
            <p className="text-xs text-foreground-tertiary truncate">
              {user?.primaryEmailAddress?.emailAddress}
            </p>
          </div>
        </div>
        <ChevronUp className={`w-4 h-4 text-foreground-tertiary transition-transform ${isOpen ? '' : 'rotate-180'}`} />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute bottom-full left-0 right-0 mb-2 py-2 
                          bg-background-secondary border border-border 
                          rounded-lg shadow-xl z-50">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 
                         text-sm text-foreground-secondary 
                         hover:bg-background-tertiary hover:text-error transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default UserMenu
