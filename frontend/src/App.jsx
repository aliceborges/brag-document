import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth, ClerkProvider, useUser } from '@clerk/clerk-react'
import { SignedIn, SignedOut } from '@clerk/clerk-react'
import { createContext, useContext } from 'react'

// Layouts
import MainLayout from './components/layout/MainLayout'
import AuthLayout from './components/layout/AuthLayout'

// Pages
import Dashboard from './pages/Dashboard'
import Periods from './pages/Periods'
import PeriodDetail from './pages/PeriodDetail'
import NewEntry from './pages/NewEntry'
import Timeline from './pages/Timeline'
import Analysis from './pages/Analysis'
import Reports from './pages/Reports'
import Projects from './pages/Projects'
import Login from './pages/Login'

// Contexts
import { PeriodProvider } from './contexts/PeriodContext'

// Verifica se está em modo de bypass de desenvolvimento
const DEV_BYPASS_AUTH = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true'

// Mock do Clerk para desenvolvimento
const mockClerkUser = {
  id: 'dev_user_123',
  fullName: 'Dev User',
  primaryEmailAddress: { emailAddress: 'dev@example.com' },
  imageUrl: null,
}

// Contexto mock para bypass
const MockAuthContext = createContext(null)

function MockAuthProvider({ children }) {
  const value = {
    isSignedIn: true,
    isLoaded: true,
    user: mockClerkUser,
    session: {
      getToken: async () => 'dev_token_' + Date.now(),
    }
  }
  
  // Também seta no window para o api.js usar
  window.Clerk = {
    session: value.session,
    user: mockClerkUser,
  }
  
  return (
    <MockAuthContext.Provider value={value}>
      {children}
    </MockAuthContext.Provider>
  )
}

// Hook que usa o contexto mock ou o Clerk real
function useMockableAuth() {
  if (DEV_BYPASS_AUTH) {
    return useContext(MockAuthContext)
  }
  return useAuth()
}

function useMockableUser() {
  if (DEV_BYPASS_AUTH) {
    const ctx = useContext(MockAuthContext)
    return { user: ctx?.user || mockClerkUser, isLoaded: true }
  }
  return useUser()
}

function ProtectedRoute({ children }) {
  const { isSignedIn, isLoaded } = useMockableAuth()
  
  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }
  
  if (!isSignedIn) {
    return <Navigate to="/login" replace />
  }
  
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={
          DEV_BYPASS_AUTH ? (
            <Navigate to="/" replace />
          ) : (
            <SignedOut>
              <Login />
            </SignedOut>
          )
        } />
      </Route>
      
      {/* Protected Routes */}
      <Route element={
        <ProtectedRoute>
          <PeriodProvider>
            <MainLayout />
          </PeriodProvider>
        </ProtectedRoute>
      }>
        <Route path="/" element={<Dashboard />} />
        <Route path="/periods" element={<Periods />} />
        <Route path="/periods/:id" element={<PeriodDetail />} />
        <Route path="/entry" element={<NewEntry />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/projects" element={<Projects />} />
      </Route>
      
      {/* Redirects */}
      <Route path="/report" element={<Navigate to="/reports" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  
  // Modo de desenvolvimento sem Clerk
  if (DEV_BYPASS_AUTH) {
    return (
      <MockAuthProvider>
        <div className="fixed top-0 left-0 right-0 bg-yellow-500/90 text-black text-center py-1 text-xs font-medium z-50">
          ⚠️ MODO DESENVOLVIMENTO SEM AUTH - Não use em produção
        </div>
        <div className="pt-6">
          <AppRoutes />
        </div>
      </MockAuthProvider>
    )
  }
  
  // Sem chave do Clerk configurada
  if (!clerkPubKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-foreground mb-2">Configuração necessária</h1>
          <p className="text-foreground-secondary mb-4">
            Configure a variável VITE_CLERK_PUBLISHABLE_KEY no arquivo .env
          </p>
          <p className="text-sm text-foreground-tertiary">
            Ou use <code className="bg-background-tertiary px-2 py-1 rounded">VITE_DEV_BYPASS_AUTH=true</code> para desenvolvimento
          </p>
        </div>
      </div>
    )
  }
  
  // Modo normal com Clerk
  return (
    <ClerkProvider publishableKey={clerkPubKey}>
      <AppRoutes />
    </ClerkProvider>
  )
}

// Export hooks para uso em outros componentes
export { useMockableAuth as useAuth, useMockableUser as useUser }

export default App
