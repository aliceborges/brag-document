import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

function StatCard({ title, value, subtitle, trend, trendValue, icon: Icon, color = 'primary' }) {
  const colorClasses = {
    primary: 'bg-primary-muted text-primary',
    accent: 'bg-accent-muted text-accent',
    success: 'bg-green-500/10 text-green-500',
    warning: 'bg-yellow-500/10 text-yellow-500',
    error: 'bg-red-500/10 text-red-500',
  }
  
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus
  const trendColor = trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-foreground-tertiary'
  
  return (
    <div className="card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-foreground-tertiary">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
          {subtitle && (
            <p className="text-xs text-foreground-secondary mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      
      {trend && (
        <div className="flex items-center gap-1 mt-3">
          <TrendIcon className={`w-4 h-4 ${trendColor}`} />
          <span className={`text-xs font-medium ${trendColor}`}>
            {trendValue}
          </span>
          <span className="text-xs text-foreground-tertiary">vs período anterior</span>
        </div>
      )}
    </div>
  )
}

export default StatCard
