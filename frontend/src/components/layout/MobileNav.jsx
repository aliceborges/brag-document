import { NavLink, useLocation } from 'react-router-dom'
import { 
  LayoutDashboard, 
  PlusCircle, 
  Clock, 
  BarChart3, 
  FileText,
  Briefcase
} from 'lucide-react'

const navigation = [
  { name: 'Início', href: '/', icon: LayoutDashboard },
  { name: 'Novo', href: '/entry', icon: PlusCircle },
  { name: 'Timeline', href: '/timeline', icon: Clock },
  { name: 'Projetos', href: '/projects', icon: Briefcase },
  { name: 'Relatórios', href: '/reports', icon: FileText },
]

function MobileNav() {
  const location = useLocation()
  
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background-secondary border-t border-border">
      <nav className="flex justify-around items-center h-16">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.href
          
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={`
                flex flex-col items-center justify-center gap-1 flex-1 h-full
                transition-colors duration-200
                ${isActive 
                  ? 'text-primary' 
                  : 'text-foreground-tertiary'
                }
              `}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.name}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default MobileNav
