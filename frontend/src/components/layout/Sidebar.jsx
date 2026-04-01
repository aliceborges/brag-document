import { NavLink, useLocation } from 'react-router-dom'
import { 
  LayoutDashboard, 
  PlusCircle, 
  Clock, 
  BarChart3, 
  FileText,
  Trophy,
  Briefcase
} from 'lucide-react'
import { usePeriodContext } from '../../contexts/PeriodContext'
import PeriodSelector from '../PeriodSelector'
import UserMenu from '../UserMenu'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Novo Registro', href: '/entry', icon: PlusCircle },
  { name: 'Timeline', href: '/timeline', icon: Clock },
  { name: 'Projetos', href: '/projects', icon: Briefcase },
  { name: 'Análises', href: '/analysis', icon: BarChart3 },
  { name: 'Relatórios', href: '/reports', icon: FileText },
]

function Sidebar() {
  const location = useLocation()
  const { selectedPeriod, periods, isLoading } = usePeriodContext()
  
  return (
    <div className="flex flex-col h-full bg-background-secondary border-r border-border">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Trophy className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-foreground">Brag Doc</h1>
          <p className="text-xs text-foreground-tertiary">Documente suas conquistas</p>
        </div>
      </div>
      
      {/* Period Selector */}
      <div className="px-4 py-4 border-b border-border">
        <PeriodSelector 
          periods={periods} 
          selectedPeriod={selectedPeriod}
          isLoading={isLoading}
        />
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.href
          
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-colors duration-200
                ${isActive 
                  ? 'bg-primary-muted text-primary' 
                  : 'text-foreground-secondary hover:text-foreground hover:bg-background-tertiary'
                }
              `}
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </NavLink>
          )
        })}
      </nav>
      
      {/* User Menu */}
      <div className="p-4 border-t border-border">
        <UserMenu />
      </div>
    </div>
  )
}

export default Sidebar
