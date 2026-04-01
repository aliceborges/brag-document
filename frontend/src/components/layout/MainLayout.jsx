import { Outlet } from 'react-router-dom'
import { useAuthSync } from '../../hooks/useAuth'
import Sidebar from './Sidebar'
import MobileNav from './MobileNav'

function MainLayout() {
  useAuthSync() // Sincroniza usuário com backend
  
  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <Sidebar />
      </div>
      
      {/* Main Content */}
      <div className="lg:pl-72">
        <main className="min-h-screen">
          <div className="page-padding container-app">
            <Outlet />
          </div>
        </main>
      </div>
      
      {/* Mobile Navigation */}
      <MobileNav />
    </div>
  )
}

export default MainLayout
